'use server';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { encrypt, decrypt, safeDecrypt } from '@/lib/crypto';
import { logAudit } from '@/lib/actions/audit';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { writeFile, mkdir, readFile } from 'fs/promises';
import { join } from 'path';
import { sanitizeCredentialData, computeDiff } from '@/lib/audit-utils';
import { validateAndExtractKeyCert } from '@/lib/crypto-validation';
import { after } from 'next/server';
import { triggerCredentialSync } from '@/lib/sync-engine';
import { logError } from '@/lib/utils/logger';

// ----------------------------------------------------------------------
// Zod Schemas
// ----------------------------------------------------------------------

const BaseSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    category: z.enum(['Application', 'Infra', 'Integration']).optional(),
    environment: z.enum(['Dev', 'QA', 'Prod']).optional(),
    description: z.string().optional(),
    folder: z.string().optional(),
    tags: z.string().optional(),
    isPersonal: z.preprocess((val) => val === true || val === 'true' || val === 'on', z.boolean()).optional(),
    expiryDate: z.string().optional(), // ISO format date string
});

const PasswordSchema = BaseSchema.extend({
    type: z.literal('PASSWORD'),
    username: z.string().min(1, 'Username is required'),
    password: z.string().min(1, 'Password is required'),
    host: z.string().optional(),
    port: z.coerce.number().optional(),
});

const ApiKeySchema = BaseSchema.extend({
    type: z.literal('API_OAUTH'),
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
    apiKey: z.string().optional(),
    tokenEndpoint: z.string().url().optional().or(z.literal('')),
    authEndpoint: z.string().url().optional().or(z.literal('')),
    scope: z.string().optional(),
    scopes: z.string().optional(),
    grantTypeTransmission: z.enum(['body', 'url']).optional().default('body'),
    clientAuthentication: z.enum(['header', 'body']).optional().default('header'),
    contentType: z.enum(['application_x_www_form_urlencoded', 'application_json']).optional().default('application_x_www_form_urlencoded'),
    resource: z.string().optional(),
    audience: z.string().optional(),
    customParameters: z.string().optional(),
});

const KeyCertSchema = BaseSchema.extend({
    type: z.literal('KEY_CERT'),
    keyType: z.enum(['SSL', 'SSH', 'PGP', 'TLS', 'SIGNING']),
    keyFormat: z.enum(['PEM', 'DER', 'PFX']).optional(),
    publicKey: z.string().optional(),
    publicKeyFileName: z.string().optional(),
    privateKey: z.string().optional(),
    privateKeyFileName: z.string().optional(),
    passphrase: z.string().optional(),
    expiryDate: z.string().optional(),
});

const TokenSchema = BaseSchema.extend({
    type: z.literal('TOKEN'),
    token: z.string().min(1, "Token is required"),
    tokenType: z.enum(['Bearer', 'JWT']).optional(),
    issuer: z.string().optional(),
    expiryDate: z.string().optional(),
});

const NoteSchema = BaseSchema.extend({
    type: z.literal('SECURE_NOTE'),
    note: z.string().min(1, "Note content is required"),
});

const FileSchema = BaseSchema.extend({
    type: z.literal('FILE'),
    fileName: z.string().min(1, "File name is required"),
    fileContent: z.string().min(1, "File content is required"), // Base64 string from frontend
    fileType: z.string().optional(),
});

// Union Schema for Validating Form Data
const CredentialSchema = z.discriminatedUnion('type', [
    PasswordSchema,
    ApiKeySchema,
    KeyCertSchema,
    TokenSchema,
    NoteSchema,
    FileSchema,
]).superRefine((data, ctx) => {
    if (data.type === 'API_OAUTH') {
        if (!data.apiKey && (!data.clientId || !data.clientSecret)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Either API Key or Client ID/Secret must be provided",
                path: ["apiKey"]
            });
        }
    }
});

// Helper to safely convert string to Buffer
const toBuffer = (str: string | null | undefined, encoding: 'utf-8' | 'base64' = 'utf-8'): Buffer | null => {
    if (!str) return null;
    return Buffer.from(str, encoding);
};

// Helper to safely convert Buffer to string
const toString = (buf: Buffer | null | undefined, encoding: 'utf-8' | 'base64' = 'utf-8'): string | undefined => {
    if (!buf) return undefined;
    if (Buffer.isBuffer(buf)) return buf.toString(encoding);
    return buf as unknown as string; // Fallback if Prisma returns string unexpectedly
};

// ----------------------------------------------------------------------
// Actions
// ----------------------------------------------------------------------

export async function createCredential(prevState: any, formData: FormData) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return { success: false, error: { code: 'UNAUTHORIZED', message: 'Your session has expired. Please sign in again.' } };

    const rawData = Object.fromEntries(formData.entries());
    const validation = CredentialSchema.safeParse(rawData);

    if (!validation.success) {

        return { error: 'Validation Failed', details: validation.error.flatten().fieldErrors };
    }

    const data = validation.data;

    // RBAC: Enforce Creation Scopes
    const { getUserAccessContext, canAccess } = await import('@/lib/iam/permissions');
    const accessContext = await getUserAccessContext(session.user.id, session.user);

    // STRICT: Backend Safeguard for External View-Only
    const isExternal = (session.user as any).isExternal;
    const externalAccessType = (session.user as any).externalAccessType;

    if (isExternal && externalAccessType === 'VIEW') {
        return { error: 'Unauthorized: External vendors with VIEW access cannot create credentials.' };
    }

    if (!data.isPersonal) {
        // Shared Credential Validation
        if (data.category) {
            if (!accessContext.allowedCategories.includes('*') && !accessContext.allowedCategories.includes(data.category)) {
                return { error: `Unauthorized: Invalid Category '${data.category}' for your role.` };
            }
        }
        if (data.environment) {
            if (!accessContext.allowedEnvironments.includes('*') && !accessContext.allowedEnvironments.includes(data.environment)) {
                return { error: `Unauthorized: Invalid Environment '${data.environment}' for your role.` };
            }
        }

        if (accessContext.role !== 'ADMIN' && accessContext.role !== 'SUPER_ADMIN' && !canAccess(accessContext, 'CREDENTIALS', 'CREATE')) {
            return { error: 'Unauthorized: You do not have permission to create credentials here.' };
        }
    }

    try {
        const master = await prisma.$transaction(async (tx) => {
            const master = await tx.credentialMaster.create({
                data: {
                    name: data.name,
                    type: data.type,
                    // If Personal, force Category/Environment to NULL
                    category: data.isPersonal ? null : (data.category || null),
                    environment: data.isPersonal ? null : (data.environment || null),
                    description: data.description || null,
                    isPersonal: data.isPersonal || false,
                    expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
                    createdById: session.user.id!,
                    lastModifiedById: session.user.id!,
                }
            });

            if (data.type === 'PASSWORD') {
                await tx.credPassword.create({
                    data: {
                        credentialId: master.id,
                        username: data.username,
                        passwordEncrypted: encrypt(data.password), // Returns String
                        host: data.host || null,
                        port: data.port || null,
                    }
                });
            } else if (data.type === 'API_OAUTH') {
                let encryptedCustomParams: string | null = null;
                if (data.customParameters) {
                    try {
                        const parsed = typeof data.customParameters === 'string' ? JSON.parse(data.customParameters) : data.customParameters;
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            encryptedCustomParams = encrypt(JSON.stringify(parsed));
                        }
                    } catch (e) {
                        console.error('Failed to encrypt customParameters:', e);
                    }
                }

                await tx.credApiOAuth.create({
                    data: {
                        credentialId: master.id,
                        clientId: data.clientId || null,
                        clientSecretEnc: data.clientSecret ? encrypt(data.clientSecret) : null,
                        apiKeyEncrypted: data.apiKey ? encrypt(data.apiKey) : null,
                        tokenEndpoint: data.tokenEndpoint || null,
                        authEndpoint: data.authEndpoint || null,
                        scope: data.scope || data.scopes || null,
                        grantType: 'client_credentials',
                        grantTypeTransmission: (data.grantTypeTransmission as any) || 'body',
                        clientAuthentication: (data.clientAuthentication as any) || 'header',
                        contentType: (data.contentType as any) || 'application_x_www_form_urlencoded',
                        resource: data.resource || null,
                        audience: data.audience || null,
                        customParameters: encryptedCustomParams,
                    }
                });
            } else if (data.type === 'KEY_CERT') {
                const keyCertVal = validateAndExtractKeyCert({
                    keyType: data.keyType,
                    keyFormat: data.keyFormat,
                    publicKey: data.publicKey,
                    privateKey: data.privateKey,
                    passphrase: data.passphrase,
                });

                if (!keyCertVal.valid) {
                    throw new Error(keyCertVal.error || 'Key/Certificate validation failed');
                }

                const meta = keyCertVal.extractedMetadata || {};

                await tx.credKeyCert.create({
                    data: {
                        credentialId: master.id,
                        keyType: data.keyType,
                        keyFormat: data.keyFormat || null,
                        publicKey: data.publicKey || null,
                        publicKeyFileName: data.publicKeyFileName || null,
                        privateKeyEnc: data.privateKey ? encrypt(data.privateKey) : null,
                        privateKeyFileName: data.privateKeyFileName || null,
                        passphraseEnc: data.passphrase ? encrypt(data.passphrase) : null,
                        validFrom: meta.validFrom || null,
                        validTo: meta.validTo || (data.expiryDate ? new Date(data.expiryDate) : null),
                        issuer: meta.issuer || null,
                        subject: meta.subject || null,
                        algorithm: meta.algorithm || null,
                        keySize: meta.keySize || null,
                        fingerprint: meta.fingerprint || null,
                    }
                });
            } else if (data.type === 'TOKEN') {
                await tx.credToken.create({
                    data: {
                        credentialId: master.id,
                        tokenEncrypted: encrypt(data.token),
                        tokenType: data.tokenType || null,
                        issuer: data.issuer || null,
                        expiresAt: data.expiryDate ? new Date(data.expiryDate) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                    }
                });
            } else if (data.type === 'SECURE_NOTE') {
                await tx.credSecureNote.create({
                    data: {
                        credentialId: master.id,
                        noteEncrypted: encrypt(data.note)
                    }
                });
            } else if (data.type === 'FILE') {
                // Determine file path for legacy/metadata support, but store content in DB
                const uploadDir = join(process.cwd(), 'secure_uploads');
                // Ensure dir exists even if we don't write content to disk (optional)
                await mkdir(uploadDir, { recursive: true });
                const filePath = join(uploadDir, `${master.id}_${data.fileName}`);

                await tx.credFile.create({
                    data: {
                        credentialId: master.id,
                        fileName: data.fileName,
                        filePath: filePath, // Retain path for metadata
                        fileType: data.fileType || 'unknown',
                        fileContent: data.fileContent ? encrypt(data.fileContent) : null, // Encrypt before storage
                    }
                });
            }
            return master;
        });

        const safeDetails = sanitizeCredentialData(master.type, data);

        await logAudit({
            action: 'CREATE_CREDENTIAL',
            credentialId: master.id,
            details: `Created credential '${master.name}' of type ${master.type}`,
            newValue: JSON.stringify(safeDetails),
            userId: session.user.id,
            isPersonal: master.isPersonal
        });

        if (master.type === 'SECURE_NOTE' || master.type === 'PASSWORD' || master.type === 'API_OAUTH') {
            try {
                await triggerCredentialSync(master.id, session.user.id!);
            } catch (err) {
                console.error('Failed to trigger synchronization on creation:', err);
            }
        }

        revalidatePath('/credentials');
        return { success: true, message: 'Credential created successfully!' };

    } catch (error) {
        logError('createCredential', error);

        return { error: 'Failed to create credential. ' + (error as Error).message };
    }
}

import { getUserAccessContext, canAccess } from '@/lib/iam/permissions';
import { canActOnCredential, isAdminRole, isInCredentialScope } from '@/lib/iam/credential-access';

const MASKED_VALUE = '••••••••';
const MASKED_DETAIL_FIELDS = ['password', 'clientSecret', 'apiKey', 'privateKey', 'passphrase', 'token', 'note', 'fileContent', 'customParameters'];

function maskCredentialDetails(details: Record<string, any>): Record<string, any> {
    const masked: Record<string, any> = { ...details };
    for (const field of MASKED_DETAIL_FIELDS) {
        if (masked[field] === undefined || masked[field] === null || masked[field] === '') continue;
        masked[field] = field === 'customParameters' ? [] : MASKED_VALUE;
    }
    return masked;
}

// Sent to the browser instead of a secret. The real value is fetched with revealCredentialSecret.
const WITHHELD_VALUE = '__withheld__';

function withholdSecrets(details: Record<string, any>): Record<string, any> {
    const withheld: Record<string, any> = { ...details };
    for (const field of MASKED_DETAIL_FIELDS) {
        if (!withheld[field]) continue;
        withheld[field] = field === 'customParameters'
            ? withheld[field].map((p: any) => ({ name: p.name, location: p.location, value: WITHHELD_VALUE }))
            : WITHHELD_VALUE;
    }
    return withheld;
}

export async function getCredentials(params?: {
    query?: string;
    type?: string;
    category?: string;
    environment?: string;
    expiry?: string;
    scope?: string;
    sort?: string;
    order?: 'asc' | 'desc';
    page?: number;
    limit?: number;
}) {
    const session = await auth();
    if (!session?.user) return { data: [], total: 0, page: 1, totalPages: 0 };

    const { query, type: typeFilter, category, environment, expiry, scope, sort, order, page = 1, limit = 10 } = params || {};

    // 1. Get User IAM Context
    const accessContext = await getUserAccessContext(session.user.id, session.user);


    // 2. Build Permission Filters
    // Rule: Personal credentials are STRICTLY visible only to the creator.
    // Rule: Shared credentials are visible to Admins OR via RBAC.

    const where: any = {
        OR: [
            { createdById: session.user.id } // Always see own items (Personal or Shared)
        ]
    };

    // Add Direct Allowed Credential IDs (Granular Sharing)
    if (accessContext.allowedCredentialIds.length > 0) {
        where.OR.push({ id: { in: accessContext.allowedCredentialIds } });
    }

    if (accessContext.role === 'ADMIN' || accessContext.role === 'SUPER_ADMIN') {
        // Admin sees all SHARED items
        where.OR.push({ isPersonal: false });
    } else if (accessContext.isExternal) {
        // EXTERNAL USER: STRICT VISIBILITY
        // They ONLY see:
        // 1. Their own created items (covered above)
        // 2. Items explicitly shared with them (covered above via allowedCredentialIds)
        // They DO NOT see items based on "Scoping Permissions" (Category/Env).
        // That scope is effectively "Write-Only" or "Blind Create" permission in this context.
    } else {
        // INTERNAL USER: Check RBAC for SHARED items using new feature-based scope
        const permission = accessContext.featurePermissions?.['CREDENTIALS'];
        const isGlobal = permission === 'ALL';
        const isScoped = permission === 'ALL_SCOPED';
        const hasAnyAccess = permission && permission !== 'NO_ACCESS';

        if (isGlobal) {
            // Full global access — see all shared
            where.OR.push({ isPersonal: false });
        } else if (hasAnyAccess) {
            // Scoped, View, View_Masked, Edit — filter by allowed categories/environments intersecting
            const cats = accessContext.allowedCategories || [];
            const envs = accessContext.allowedEnvironments || [];

            const scopeCondition: any = { isPersonal: false };
            if (!cats.includes('*')) scopeCondition.category = { in: cats };
            if (!envs.includes('*')) scopeCondition.environment = { in: envs };

            where.OR.push(scopeCondition);
        }
    } // end of else (internal user)

    // 3. Apply Filters
    const finalWhere: any = {
        AND: [
            where
        ]
    };

    // Explicit Scope Filter (Personal vs Shared) overrides default visibility if specific
    if (scope === 'personal') {
        finalWhere.AND.push({ isPersonal: true });
    } else if (scope === 'shared') {
        finalWhere.AND.push({ isPersonal: false });
    }

    if (query) {
        finalWhere.AND.push({
            OR: [
                { name: { contains: query } },
                { description: { contains: query } },
                { detailsPassword: { username: { contains: query } } },
                { detailsKeyCert: { publicKeyFileName: { contains: query } } },
                { detailsFile: { fileName: { contains: query } } }
            ]
        });
    }

    if (typeFilter) finalWhere.AND.push({ type: typeFilter });
    if (category) finalWhere.AND.push({ category });
    if (environment) finalWhere.AND.push({ environment });

    if (expiry) {
        const now = new Date();
        if (expiry === 'expired') {
            finalWhere.AND.push({
                expiryDate: { lt: now }
            });
        } else if (expiry === 'near_expiry') {
            const nearFuture = new Date();
            nearFuture.setDate(now.getDate() + 60);
            finalWhere.AND.push({
                expiryDate: {
                    gte: now,
                    lte: nearFuture
                }
            });
        }
    }

    const orderBy: any = {};
    if (sort) {
        orderBy[sort] = order || 'asc';
    } else {
        orderBy.lastModifiedOn = 'desc';
    }

    try {
        const skip = (page - 1) * limit;
        const [credentials, total] = await Promise.all([
            prisma.credentialMaster.findMany({
                where: finalWhere,
                orderBy,
                skip,
                take: limit,
                include: {
                    createdBy: { select: { name: true, email: true } }
                }
            }),
            prisma.credentialMaster.count({ where: finalWhere })
        ]);

        return {
            data: credentials,
            total,
            page,
            totalPages: Math.ceil(total / limit)
        };
    } catch (error) {
        logError('getCredentials', error);
        return { data: [], total: 0, page: 1, totalPages: 0 };
    }
}


// Loads and decrypts a credential the signed-in user may view. Not exported: callers decide what to log and return.
async function loadCredential(id: string) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return null;

    const credential = await prisma.credentialMaster.findUnique({
        where: { id },
        include: {
            createdBy: { select: { id: true, name: true, email: true } },
            detailsPassword: true,
            detailsApi: true,
            detailsKeyCert: true,
            detailsToken: true,
            detailsFile: true,
            detailsNote: true,
        }
    });

    if (!credential) return null;

    // IAM Access Check
    const accessContext = await getUserAccessContext(session.user.id, session.user);
    const isOwner = credential.createdById === session.user.id;

    // STRICT: personal → owner only; shared → admin, explicit share, or RBAC scope.
    if (!canActOnCredential(accessContext, session.user.id, credential, 'VIEW')) return null;

    // VIEW_MASKED users may see metadata but never secret values.
    const mustMask = !isOwner
        && !isAdminRole(accessContext)
        && accessContext.featurePermissions?.['CREDENTIALS'] === 'VIEW_MASKED';

    let details: any = {};

    // Decrypt and pass Strings directly (Schema is @Text)
    if (credential.type === 'PASSWORD' && credential.detailsPassword) {
        const d = credential.detailsPassword;
        details = {
            username: d.username,
            password: safeDecrypt(d.passwordEncrypted),
            host: d.host,
            port: d.port
        };
    } else if (credential.type === 'API_OAUTH' && credential.detailsApi) {
        const d = credential.detailsApi;
        let decryptedParams: any[] = [];
        if (d.customParameters) {
            try {
                const jsonStr = safeDecrypt(d.customParameters);
                decryptedParams = JSON.parse(jsonStr);
            } catch (e) {
                console.error('Failed to decrypt customParameters:', e);
            }
        }

        details = {
            clientId: d.clientId || '',
            clientSecret: d.clientSecretEnc ? safeDecrypt(d.clientSecretEnc) : undefined,
            apiKey: d.apiKeyEncrypted ? safeDecrypt(d.apiKeyEncrypted) : undefined,
            tokenEndpoint: d.tokenEndpoint || '',
            authEndpoint: d.authEndpoint || undefined,
            scope: d.scope || (d as any).scopes || '',
            scopes: d.scope || (d as any).scopes || '',
            grantType: d.grantType || 'client_credentials',
            grantTypeTransmission: d.grantTypeTransmission || 'body',
            clientAuthentication: d.clientAuthentication || 'header',
            contentType: d.contentType || 'application_x_www_form_urlencoded',
            resource: d.resource || '',
            audience: d.audience || '',
            customParameters: decryptedParams,
        };
    } else if (credential.type === 'KEY_CERT' && credential.detailsKeyCert) {
        const d = credential.detailsKeyCert;
        details = {
            keyType: d.keyType,
            keyFormat: d.keyFormat,
            publicKey: d.publicKey, // PEM String
            publicKeyFileName: d.publicKeyFileName,
            privateKey: d.privateKeyEnc ? safeDecrypt(d.privateKeyEnc) : undefined,
            privateKeyFileName: d.privateKeyFileName,
            passphrase: d.passphraseEnc ? safeDecrypt(d.passphraseEnc) : undefined,
            expiryDate: d.validTo
        };
    } else if (credential.type === 'TOKEN' && credential.detailsToken) {
        const d = credential.detailsToken;
        details = {
            token: d.tokenEncrypted ? safeDecrypt(d.tokenEncrypted) : '',
            tokenType: d.tokenType,
            issuer: d.issuer,
            expiryDate: d.expiresAt
        };
    } else if (credential.type === 'SECURE_NOTE' && credential.detailsNote) {
        const d = credential.detailsNote;
        details = {
            note: d.noteEncrypted ? safeDecrypt(d.noteEncrypted) : ''
        };
    } else if (credential.type === 'FILE' && credential.detailsFile) {
        const d = credential.detailsFile;
        // If content is in DB as Base64 String
        let content = '';
        if (d.fileContent) {
            content = safeDecrypt(d.fileContent); // Decrypt from DB
        } else {
            // Fallback to disk read (migration support?)
            try {
                const fs = await import('fs/promises');
                content = await fs.readFile(d.filePath, 'utf-8'); // Assuming legacy was textual/base64
            } catch (e) {
                content = '';
            }
        }

        details = {
            fileName: d.fileName,
            filePath: d.filePath,
            fileType: d.fileType,
            fileContent: content
        };
    }

    return { credential, details, mustMask, userId: session.user.id };
}

async function logCredentialView(credential: { id: string; name: string; isPersonal: boolean }, userId: string) {
    await logAudit({
        action: 'VIEW_CREDENTIAL',
        credentialId: credential.id,
        details: `Viewed credential '${credential.name}'`,
        userId,
        isPersonal: credential.isPersonal
    });
}

/** Includes the real secret values: for the edit form only. */
export async function getCredentialById(id: string) {
    const loaded = await loadCredential(id);
    if (!loaded) return null;
    const { credential, details, mustMask, userId } = loaded;

    await logCredentialView(credential, userId);
    return { ...credential, details: mustMask ? maskCredentialDetails(details) : details };
}

/** For the details page: secrets are left out until the user asks to show, copy or download one. */
export async function getCredentialForDisplay(id: string) {
    const loaded = await loadCredential(id);
    if (!loaded) return null;
    const { credential, details, mustMask, userId } = loaded;

    await logCredentialView(credential, userId);
    return { ...credential, details: mustMask ? maskCredentialDetails(details) : withholdSecrets(details) };
}

const SECRET_ACTIONS = {
    SHOW: { action: 'SHOW_SECRET', verb: 'Showed' },
    COPY: { action: 'COPY_SECRET', verb: 'Copied' },
    DOWNLOAD: { action: 'DOWNLOAD_SECRET', verb: 'Downloaded' },
} as const;

/** Returns one secret value, after checking the session and access again, and records it in the activity log. */
export async function revealCredentialSecret(
    id: string,
    field: string,
    purpose: keyof typeof SECRET_ACTIONS,
    paramIndex?: number
): Promise<{ value?: string; error?: string }> {
    const secretAction = Object.hasOwn(SECRET_ACTIONS, purpose) ? SECRET_ACTIONS[purpose] : null;
    if (!secretAction || !MASKED_DETAIL_FIELDS.includes(field)) return { error: 'Invalid request.' };

    const loaded = await loadCredential(id);
    if (!loaded || loaded.mustMask) return { error: 'You no longer have access to this secret.' };
    const { credential, details, userId } = loaded;

    const param = field === 'customParameters' ? details.customParameters?.[paramIndex ?? -1] : null;
    const value = field === 'customParameters' ? param?.value : details[field];
    if (!value) return { error: 'This secret has changed. Refresh the page and try again.' };

    await logAudit({
        action: secretAction.action,
        credentialId: credential.id,
        details: `${secretAction.verb} ${param ? `custom parameter '${param.name}'` : field} of credential '${credential.name}'`,
        userId,
        isPersonal: credential.isPersonal
    });

    return { value: String(value) };
}

export async function deleteCredential(id: string) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return { success: false, error: { code: 'UNAUTHORIZED', message: 'Your session has expired. Please sign in again.' } };

    const credential = await prisma.credentialMaster.findUnique({ where: { id } });
    if (!credential) return { error: 'This credential no longer exists. It may already have been deleted.' };

    // Check permission logic
    const accessContext = await getUserAccessContext(session.user.id, session.user);
    if (!canActOnCredential(accessContext, session.user.id, credential, 'DELETE')) {
        return { success: false, error: { code: 'FORBIDDEN', message: "You don't have permission to delete this credential. Contact your administrator if you need access." } };
    }

    const master = await prisma.$transaction(async (tx) => {
        // Delete the credential master record
        const deletedCredential = await tx.credentialMaster.delete({ where: { id } });
        return deletedCredential;
    });

    await logAudit({
        action: 'DELETE_CREDENTIAL',
        // No credentialId: the record is gone, so the foreign key would reject the log entry.
        details: `Deleted credential '${credential.name}' (ID: ${id})`,
        userId: session.user.id,
        isPersonal: credential.isPersonal
    });

    revalidatePath('/credentials');
    return { success: true };
}



export async function updateCredential(id: string, prevState: any, formData: FormData) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return { success: false, error: { code: 'UNAUTHORIZED', message: 'Your session has expired. Please sign in again.' } };

    const rawData = Object.fromEntries(formData.entries());

    // FETCH EXISTING
    const credential = await prisma.credentialMaster.findUnique({
        where: { id },
        include: {
            detailsPassword: true,
            detailsApi: true,
            detailsKeyCert: true,
            detailsToken: true,
            detailsFile: true,
            detailsNote: true,
        }
    });

    if (!credential) return { error: 'This credential no longer exists. It may already have been deleted.' };

    // PERMISSIONS
    const { getUserAccessContext, canAccess } = await import('@/lib/iam/permissions');
    const accessContext = await getUserAccessContext(session.user.id, session.user);
    const isOwner = credential.createdById === session.user.id;

    if (!canActOnCredential(accessContext, session.user.id, credential, 'EDIT')) {
        return { success: false, error: { code: 'FORBIDDEN', message: "You don't have permission to edit this credential. Contact your administrator if you need access." } };
    }

    // 1. BACKEND ENFORCEMENT OF IMMUTABLE FIELDS
    // Rely exclusively on existing DB values for name, type, grantType
    const type = credential.type;

    // 2. PUBLIC/PERSONAL TOGGLE & VALIDATION
    const hasIsPersonalInForm = rawData.isPersonal !== undefined;
    const newIsPersonal = hasIsPersonalInForm
        ? (String(rawData.isPersonal) === 'true' || String(rawData.isPersonal) === 'on')
        : credential.isPersonal;

    let finalCategory: string | null = null;
    let finalEnvironment: string | null = null;

    if (newIsPersonal) {
        finalCategory = null;
        finalEnvironment = null;
    } else {
        const cat = rawData.category as string | undefined;
        const env = rawData.environment as string | undefined;
        const targetCat = cat || credential.category;
        const targetEnv = env || credential.environment;
        if (!targetCat || !targetEnv) {
            return { error: 'Category and Environment are required for Shared credentials.' };
        }
        // Scoped editors cannot move a credential outside their own scope.
        if (!isOwner && !isAdminRole(accessContext)
            && accessContext.featurePermissions?.['CREDENTIALS'] !== 'ALL'
            && !isInCredentialScope(accessContext, targetCat, targetEnv)) {
            return { success: false, error: { code: 'FORBIDDEN', message: `You can only save credentials in a category and environment you have access to. '${targetCat} / ${targetEnv}' is outside your access.` } };
        }
        finalCategory = targetCat;
        finalEnvironment = targetEnv;
    }

    // CONSTRUCT OLD DATA (Decrypted for Diffing & Validation)
    const oldUnsanitized: any = {
        name: credential.name,
        type: credential.type,
        category: credential.category,
        environment: credential.environment,
        description: credential.description,
        isPersonal: credential.isPersonal,
        expiryDate: credential.expiryDate,
    };

    if (type === 'PASSWORD' && credential.detailsPassword) {
        const d = credential.detailsPassword;
        oldUnsanitized.username = d.username;
        oldUnsanitized.host = d.host;
        oldUnsanitized.port = d.port;
        oldUnsanitized.password = d.passwordEncrypted ? decrypt(d.passwordEncrypted) : null;
    } else if (type === 'API_OAUTH' && credential.detailsApi) {
        const d = credential.detailsApi;
        oldUnsanitized.clientId = d.clientId;
        oldUnsanitized.clientSecret = d.clientSecretEnc ? decrypt(d.clientSecretEnc) : null;
        oldUnsanitized.apiKey = d.apiKeyEncrypted ? decrypt(d.apiKeyEncrypted) : null;
        oldUnsanitized.tokenEndpoint = d.tokenEndpoint;
        oldUnsanitized.authEndpoint = d.authEndpoint;
        oldUnsanitized.scope = d.scope;
        oldUnsanitized.scopes = d.scope;
        oldUnsanitized.grantTypeTransmission = d.grantTypeTransmission;
        oldUnsanitized.clientAuthentication = d.clientAuthentication;
        oldUnsanitized.contentType = d.contentType;
        oldUnsanitized.resource = d.resource;
        oldUnsanitized.audience = d.audience;
    } else if (type === 'KEY_CERT' && credential.detailsKeyCert) {
        const d = credential.detailsKeyCert;
        oldUnsanitized.keyType = d.keyType;
        oldUnsanitized.keyFormat = d.keyFormat;
        oldUnsanitized.publicKey = d.publicKey;
        oldUnsanitized.publicKeyFileName = d.publicKeyFileName;
        oldUnsanitized.privateKey = d.privateKeyEnc ? decrypt(d.privateKeyEnc) : null;
        oldUnsanitized.privateKeyFileName = d.privateKeyFileName;
        oldUnsanitized.passphrase = d.passphraseEnc ? decrypt(d.passphraseEnc) : null;
    } else if (type === 'TOKEN' && credential.detailsToken) {
        const d = credential.detailsToken;
        oldUnsanitized.token = d.tokenEncrypted ? decrypt(d.tokenEncrypted) : null;
        oldUnsanitized.tokenType = d.tokenType;
        oldUnsanitized.issuer = d.issuer;
    } else if (type === 'SECURE_NOTE' && credential.detailsNote) {
        const d = credential.detailsNote;
        oldUnsanitized.note = d.noteEncrypted ? decrypt(d.noteEncrypted) : null;
    } else if (type === 'FILE' && credential.detailsFile) {
        const d = credential.detailsFile;
        oldUnsanitized.fileName = d.fileName;
        oldUnsanitized.fileType = d.fileType;
        oldUnsanitized.filePath = d.filePath;
        oldUnsanitized.fileContent = d.fileContent ? decrypt(d.fileContent) : null;
    }

    // 3. DETECT SECRET CHANGES (For conditional version increment)
    let secretsChanged = false;

    if (type === 'PASSWORD') {
        const p = rawData.password as string | undefined;
        if (p && p.trim().length > 0 && p !== oldUnsanitized.password) {
            secretsChanged = true;
        }
    } else if (type === 'API_OAUTH') {
        const cs = rawData.clientSecret as string | undefined;
        const ak = rawData.apiKey as string | undefined;
        if ((cs && cs.trim().length > 0 && cs !== oldUnsanitized.clientSecret) ||
            (ak && ak.trim().length > 0 && ak !== oldUnsanitized.apiKey)) {
            secretsChanged = true;
        }
    } else if (type === 'KEY_CERT') {
        const pk = rawData.privateKey as string | undefined;
        const pub = rawData.publicKey as string | undefined;
        const pass = rawData.passphrase as string | undefined;
        if ((pk && pk.trim().length > 0 && pk !== oldUnsanitized.privateKey) ||
            (pub && pub.trim() !== (oldUnsanitized.publicKey || '').trim()) ||
            (pass !== undefined && pass !== '' && pass !== oldUnsanitized.passphrase)) {
            secretsChanged = true;
        }
    } else if (type === 'TOKEN') {
        const tok = rawData.token as string | undefined;
        if (tok && tok.trim().length > 0 && tok !== oldUnsanitized.token) {
            secretsChanged = true;
        }
    } else if (type === 'SECURE_NOTE') {
        const n = rawData.note as string | undefined;
        if (n && n.trim().length > 0 && n !== oldUnsanitized.note) {
            secretsChanged = true;
        }
    } else if (type === 'FILE') {
        const fc = rawData.fileContent as string | undefined;
        if (fc && fc.trim().length > 0 && fc !== oldUnsanitized.fileContent) {
            secretsChanged = true;
        }
    }

    // UPDATE LOGIC
    try {
        await prisma.$transaction(async (tx) => {
            // Master Update
            await tx.credentialMaster.update({
                where: { id },
                data: {
                    description: (rawData.description as string) || null,
                    isPersonal: newIsPersonal,
                    category: finalCategory,
                    environment: finalEnvironment,
                    expiryDate: rawData.expiryDate ? new Date(rawData.expiryDate as string) : null,
                    lastModifiedById: session.user.id,
                    ...(secretsChanged && { version: { increment: 1 } })
                }
            });

            // If expiry date changed, reset existing expiry notifications for this credential
            const newExpiryMs = rawData.expiryDate ? new Date(rawData.expiryDate as string).getTime() : null;
            const oldExpiryMs = oldUnsanitized.expiryDate ? new Date(oldUnsanitized.expiryDate).getTime() : null;
            if (newExpiryMs !== oldExpiryMs) {
                await tx.expiryNotification.deleteMany({
                    where: { credentialId: id },
                });
            }

            // Type Specific Updates
            if (type === 'PASSWORD') {
                const updateData: any = {
                    username: (rawData.username as string) || oldUnsanitized.username,
                    host: rawData.host !== undefined ? (rawData.host as string) : oldUnsanitized.host,
                    port: rawData.port ? parseInt(rawData.port as string) : null,
                };
                if (rawData.password && (rawData.password as string).trim().length > 0) {
                    updateData.passwordEncrypted = encrypt(rawData.password as string);
                }
                await tx.credPassword.update({ where: { credentialId: id }, data: updateData });

            } else if (type === 'API_OAUTH') {
                const updateData: any = {
                    clientId: (rawData.clientId as string) || oldUnsanitized.clientId,
                    tokenEndpoint: (rawData.tokenEndpoint as string) || oldUnsanitized.tokenEndpoint,
                    authEndpoint: (rawData.authEndpoint as string) || undefined,
                    scope: (rawData.scope as string) || (rawData.scopes as string) || oldUnsanitized.scope || null,
                    grantTypeTransmission: (rawData.grantTypeTransmission as any) || oldUnsanitized.grantTypeTransmission || 'body',
                    clientAuthentication: (rawData.clientAuthentication as any) || oldUnsanitized.clientAuthentication || 'header',
                    contentType: (rawData.contentType as any) || oldUnsanitized.contentType || 'application_x_www_form_urlencoded',
                    resource: (rawData.resource as string) || null,
                    audience: (rawData.audience as string) || null,
                };
                if (rawData.clientSecret && (rawData.clientSecret as string).trim().length > 0) {
                    updateData.clientSecretEnc = encrypt(rawData.clientSecret as string);
                }
                if (rawData.apiKey && (rawData.apiKey as string).trim().length > 0) {
                    updateData.apiKeyEncrypted = encrypt(rawData.apiKey as string);
                }
                if (rawData.customParameters !== undefined) {
                    try {
                        const parsed = typeof rawData.customParameters === 'string' ? JSON.parse(rawData.customParameters as string) : rawData.customParameters;
                        if (Array.isArray(parsed) && parsed.length > 0) {
                            updateData.customParameters = encrypt(JSON.stringify(parsed));
                        } else {
                            updateData.customParameters = null;
                        }
                    } catch (e) {
                        console.error('Failed to encrypt customParameters on update:', e);
                    }
                }
                await tx.credApiOAuth.update({ where: { credentialId: id }, data: updateData });

            } else if (type === 'KEY_CERT') {
                const oldKeyCert = credential.detailsKeyCert;
                const newPublicKey = rawData.publicKey !== undefined ? (rawData.publicKey as string) : (oldKeyCert?.publicKey || null);
                const newPrivateKey = (rawData.privateKey as string) && (rawData.privateKey as string).trim().length > 0
                    ? (rawData.privateKey as string)
                    : (oldKeyCert?.privateKeyEnc ? decrypt(oldKeyCert.privateKeyEnc) : null);
                const newPassphrase = rawData.passphrase !== undefined && (rawData.passphrase as string) !== ''
                    ? (rawData.passphrase as string)
                    : (oldKeyCert?.passphraseEnc ? decrypt(oldKeyCert.passphraseEnc) : null);
                const newKeyType = (rawData.keyType as string) || oldKeyCert?.keyType || 'SSL';

                const valRes = validateAndExtractKeyCert({
                    keyType: newKeyType,
                    keyFormat: (rawData.keyFormat as string) || oldKeyCert?.keyFormat || undefined,
                    publicKey: newPublicKey,
                    privateKey: newPrivateKey,
                    passphrase: newPassphrase,
                });

                if (!valRes.valid) {
                    throw new Error(valRes.error || 'Cryptographic validation failed for Key/Certificate.');
                }

                const meta = valRes.extractedMetadata || {};
                await tx.credKeyCert.update({
                    where: { credentialId: id },
                    data: {
                        keyType: newKeyType,
                        keyFormat: (rawData.keyFormat as string) || oldKeyCert?.keyFormat || null,
                        publicKey: newPublicKey,
                        publicKeyFileName: (rawData.publicKeyFileName as string) || oldKeyCert?.publicKeyFileName || null,
                        privateKeyFileName: (rawData.privateKeyFileName as string) || oldKeyCert?.privateKeyFileName || null,
                        privateKeyEnc: rawData.privateKey && (rawData.privateKey as string).trim().length > 0 ? encrypt(rawData.privateKey as string) : oldKeyCert?.privateKeyEnc,
                        passphraseEnc: rawData.passphrase && (rawData.passphrase as string).trim().length > 0 ? encrypt(rawData.passphrase as string) : oldKeyCert?.passphraseEnc,
                        validFrom: meta.validFrom || oldKeyCert?.validFrom || null,
                        validTo: meta.validTo || (rawData.expiryDate ? new Date(rawData.expiryDate as string) : oldKeyCert?.validTo) || null,
                        issuer: meta.issuer || oldKeyCert?.issuer || null,
                        subject: meta.subject || oldKeyCert?.subject || null,
                        algorithm: meta.algorithm || oldKeyCert?.algorithm || null,
                        keySize: meta.keySize || oldKeyCert?.keySize || null,
                        fingerprint: meta.fingerprint || oldKeyCert?.fingerprint || null,
                    }
                });

            } else if (type === 'TOKEN') {
                const oldToken = credential.detailsToken;
                const newTokenType = (rawData.tokenType as string) || oldToken?.tokenType || 'Bearer';
                let newExpiresAt: Date = rawData.expiryDate
                    ? new Date(rawData.expiryDate as string)
                    : (oldToken?.expiresAt || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
                let tokenIssuer: string | null = (rawData.issuer as string) || oldToken?.issuer || null;

                const tokenStr = rawData.token && (rawData.token as string).trim().length > 0
                    ? (rawData.token as string)
                    : (oldToken?.tokenEncrypted ? decrypt(oldToken.tokenEncrypted) : '');

                if (tokenStr && (newTokenType === 'JWT' || tokenStr.split('.').length === 3)) {
                    try {
                        const parts = tokenStr.split('.');
                        if (parts.length === 3) {
                            const payloadJson = Buffer.from(parts[1], 'base64url').toString('utf-8');
                            const parsedPayload = JSON.parse(payloadJson);
                            if (parsedPayload.exp) {
                                newExpiresAt = new Date(parsedPayload.exp * 1000);
                            }
                            if (parsedPayload.iss) {
                                tokenIssuer = parsedPayload.iss;
                            }
                        }
                    } catch (jwtErr) {
                        // Ignore parsing failure
                    }
                }

                const tokenUpdateData: any = {
                    tokenType: newTokenType,
                    issuer: tokenIssuer,
                    expiresAt: newExpiresAt,
                };
                if (rawData.token && (rawData.token as string).trim().length > 0) {
                    tokenUpdateData.tokenEncrypted = encrypt(rawData.token as string);
                }
                await tx.credToken.update({ where: { credentialId: id }, data: tokenUpdateData });

            } else if (type === 'SECURE_NOTE') {
                if (rawData.note && (rawData.note as string).trim().length > 0) {
                    await tx.credSecureNote.update({
                        where: { credentialId: id },
                        data: { noteEncrypted: encrypt(rawData.note as string) }
                    });
                }

            } else if (type === 'FILE') {
                const oldFile = credential.detailsFile;
                const newFileName = (rawData.fileName as string) || oldFile?.fileName || 'file';
                const newFileType = (rawData.fileType as string) || oldFile?.fileType || 'unknown';
                const uploadDir = join(process.cwd(), 'secure_uploads');
                const filePath = join(uploadDir, `${id}_${newFileName}`);

                const fileUpdateData: any = {
                    fileName: newFileName,
                    fileType: newFileType,
                    filePath: filePath,
                };
                if (rawData.fileContent && (rawData.fileContent as string).trim().length > 0) {
                    fileUpdateData.fileContent = encrypt(rawData.fileContent as string);
                }
                await tx.credFile.update({ where: { credentialId: id }, data: fileUpdateData });
            }
        });

        // CONSTRUCT NEW DATA for Diff
        const newUnsanitized = {
            ...oldUnsanitized,
            ...rawData,
            name: credential.name,
            type: credential.type,
            isPersonal: newIsPersonal,
            category: finalCategory,
            environment: finalEnvironment,
        };

        if (type === 'PASSWORD' && (!rawData.password || (rawData.password as string).trim().length === 0)) {
            newUnsanitized.password = oldUnsanitized.password;
        }
        if (type === 'API_OAUTH') {
            if (!rawData.clientSecret || (rawData.clientSecret as string).trim().length === 0) newUnsanitized.clientSecret = oldUnsanitized.clientSecret;
            if (!rawData.apiKey || (rawData.apiKey as string).trim().length === 0) newUnsanitized.apiKey = oldUnsanitized.apiKey;
        }
        if (type === 'KEY_CERT') {
            if (!rawData.privateKey || (rawData.privateKey as string).trim().length === 0) newUnsanitized.privateKey = oldUnsanitized.privateKey;
            if (!rawData.passphrase || (rawData.passphrase as string).trim().length === 0) newUnsanitized.passphrase = oldUnsanitized.passphrase;
        }
        if (type === 'TOKEN' && (!rawData.token || (rawData.token as string).trim().length === 0)) newUnsanitized.token = oldUnsanitized.token;
        if (type === 'SECURE_NOTE' && (!rawData.note || (rawData.note as string).trim().length === 0)) newUnsanitized.note = oldUnsanitized.note;
        if (type === 'FILE' && (!rawData.fileContent || (rawData.fileContent as string).trim().length === 0)) newUnsanitized.fileContent = oldUnsanitized.fileContent;

        // COMPUTE DIFF
        const oldSafe = sanitizeCredentialData(type, oldUnsanitized);
        const newSafe = sanitizeCredentialData(type, newUnsanitized);
        const diff = computeDiff(oldSafe, newSafe);

        if (Object.keys(diff).length > 0) {
            await logAudit({
                action: 'UPDATE_CREDENTIAL',
                credentialId: id,
                details: `Updated credential '${credential.name}'${secretsChanged ? ' (Secrets Rotated)' : ''}`,
                newValue: JSON.stringify(diff),
                userId: session.user.id,
                isPersonal: newIsPersonal
            });
        }

        // Trigger Synchronization Framework (only for shared credentials)
        if (!newIsPersonal && (type === 'SECURE_NOTE' || type === 'PASSWORD' || type === 'API_OAUTH')) {
            try {
                await triggerCredentialSync(id, session.user.id!);
            } catch (err) {
                console.error('Failed to trigger synchronization on update:', err);
            }
        }

        revalidatePath('/credentials');
        return { success: true, message: 'Credential updated successfully!' };

    } catch (error: any) {
        logError('updateCredential', error);
        return { error: error.message };
    }
}
