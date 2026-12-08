"use server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import crypto from "crypto";
import { encrypt } from "@/lib/crypto";
import { revalidatePath } from "next/cache";
import { getUserAccessContext, canAccess, UserAccessContext } from "@/lib/iam/permissions";
import { isAdminRole } from "@/lib/iam/credential-access";

// An API client can read every credential in its scopes, so nobody may create or manage
// one that reaches further than they do. Returns a message for the user, or null if fine.
function findClientScopeError(ctx: UserAccessContext, scopes: any): string | null {
    if (isAdminRole(ctx) || ctx.featurePermissions['ADMIN_API_CLIENTS'] === 'ALL') return null;

    const check = (label: string, requested: unknown, allowed: string[]) => {
        if (allowed.includes('*')) return null;
        // An empty list means "everything" to the API, just like '*'
        if (!Array.isArray(requested) || requested.length === 0 || requested.includes('*')) {
            return `This client needs specific ${label}. You can use: ${allowed.join(', ') || 'none'}.`;
        }
        const outside = requested.filter((v) => !allowed.includes(v));
        return outside.length > 0 ? `You do not have access to these ${label}: ${outside.join(', ')}.` : null;
    };
    return check('applications', scopes?.applications, ctx.allowedCategories)
        || check('environments', scopes?.environments, ctx.allowedEnvironments);
}

async function findManageError(ctx: UserAccessContext, id: string): Promise<string | null> {
    const client = await prisma.apiClient.findUnique({ where: { id }, select: { scopes: true } });
    if (!client) return 'This API client no longer exists. Please refresh the page.';
    const scopes = typeof client.scopes === 'string' ? JSON.parse(client.scopes) : client.scopes;
    return findClientScopeError(ctx, scopes)
        ? 'This API client covers applications or environments outside your access, so only a full administrator can change it.'
        : null;
}

export async function getApiClients(page = 1, limit = 10) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return { data: [], total: 0, page: 1, totalPages: 0, error: { code: 'UNAUTHORIZED' } };
    const ctx = await getUserAccessContext(session.user.id, session.user);
    if (!canAccess(ctx, 'ADMIN_API_CLIENTS', 'VIEW')) return { data: [], total: 0, page: 1, totalPages: 0, error: { code: 'FORBIDDEN' } };

    const skip = (page - 1) * limit;
    const [clients, total] = await Promise.all([
        prisma.apiClient.findMany({
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
            include: { createdBy: { select: { name: true, email: true } } }
        }),
        prisma.apiClient.count()
    ]);

    return {
        data: clients.map(({ clientSecretHash, ...client }) => client),
        total,
        page,
        totalPages: Math.ceil(total / limit)
    };
}

export async function getDistinctScopes() {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) throw new Error("Unauthorized");
    const ctx = await getUserAccessContext(session.user.id, session.user);
    if (!canAccess(ctx, 'ADMIN_API_CLIENTS', 'VIEW')) throw new Error("Unauthorized");
    
    const [categories, environments] = await Promise.all([
        prisma.credentialMaster.findMany({
            where: { category: { not: null } },
            distinct: ['category'],
            select: { category: true }
        }),
        prisma.credentialMaster.findMany({
            where: { environment: { not: null } },
            distinct: ['environment'],
            select: { environment: true }
        })
    ]);

    const defaultCategories = ['Application', 'Infra', 'Integration'];
    const defaultEnvironments = ['Dev', 'QA', 'Prod'];

    const isUnlimited = isAdminRole(ctx) || ctx.featurePermissions['ADMIN_API_CLIENTS'] === 'ALL';
    const allCategories = isUnlimited || ctx.allowedCategories.includes('*');
    const allEnvironments = isUnlimited || ctx.allowedEnvironments.includes('*');

    return {
        categories: Array.from(new Set([...defaultCategories, ...categories.map(c => c.category).filter(Boolean) as string[]]))
            .filter(c => allCategories || ctx.allowedCategories.includes(c)),
        environments: Array.from(new Set([...defaultEnvironments, ...environments.map(e => e.environment).filter(Boolean) as string[]]))
            .filter(e => allEnvironments || ctx.allowedEnvironments.includes(e)),
        allCategories,
        allEnvironments
    };
}

export async function createApiClient(data: { name: string; scopes: any; tokenValiditySeconds: number; certificateThumbprint?: string | null; securityMode: 'BASIC' | 'SECURE' | 'ENTERPRISE'; allowFileDownload?: boolean; }) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return { success: false, error: { code: 'UNAUTHORIZED', message: 'Session invalid' } };
    const ctx = await getUserAccessContext(session.user.id, session.user);
    if (!canAccess(ctx, 'ADMIN_API_CLIENTS', 'EDIT')) return { success: false, error: { code: 'FORBIDDEN', message: 'Access denied' } };

    // Blank scopes are never valid, for anyone: the list API would treat them as "everything"
    const isBlank = (v: unknown) => !Array.isArray(v) || !v.some((s) => typeof s === 'string' && s.trim());
    if (isBlank(data.scopes?.applications) || isBlank(data.scopes?.environments)) {
        return { success: false, error: { code: 'VALIDATION', message: 'Please choose at least one application and one environment for this client.' } };
    }

    const scopeError = findClientScopeError(ctx, data.scopes);
    if (scopeError) return { success: false, error: { code: 'FORBIDDEN', message: scopeError } };

    const clientId = crypto.randomUUID();
    
    // OAuth 2.0 universally demands a Client Id / Secret mechanism under Client Credentials flow
    const rawSecret = crypto.randomBytes(32).toString('hex');
    const encSecret = encrypt(rawSecret);

    const client = await prisma.apiClient.create({
        data: {
            name: data.name,
            clientId,
            clientSecretHash: encSecret,
            certificateThumbprint: data.certificateThumbprint || null,
            securityMode: data.securityMode,
            allowFileDownload: data.allowFileDownload || false,
            scopes: JSON.stringify(data.scopes),
            tokenValiditySeconds: data.tokenValiditySeconds,
            createdById: session.user.id
        }
    });

    await prisma.auditLog.create({
        data: {
            action: "CREATE_API_CLIENT",
            newValue: JSON.stringify({ name: client.name, clientId: client.clientId }),
            performedById: session.user.id,
            ipAddress: "System"
        }
    });

    revalidatePath("/admin/api-clients");

    const { clientSecretHash, ...safeClient } = client;
    return { client: safeClient, rawSecret }; // rawSecret is only returned once
}

export async function toggleApiClientStatus(id: string, isActive: boolean) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return { success: false, error: { code: 'UNAUTHORIZED', message: 'Session invalid' } };
    const ctx = await getUserAccessContext(session.user.id, session.user);
    if (!canAccess(ctx, 'ADMIN_API_CLIENTS', 'EDIT')) return { success: false, error: { code: 'FORBIDDEN', message: 'Access denied' } };

    const manageError = await findManageError(ctx, id);
    if (manageError) return { success: false, error: { code: 'FORBIDDEN', message: manageError } };

    await prisma.apiClient.update({
        where: { id },
        data: { isActive }
    });
    revalidatePath("/admin/api-clients");
}

export async function deleteApiClient(id: string) {
    const session = await auth();
    if (!session?.user || session.user.isActive === false) return { success: false, error: { code: 'UNAUTHORIZED', message: 'Session invalid' } };
    const ctx = await getUserAccessContext(session.user.id, session.user);
    if (!canAccess(ctx, 'ADMIN_API_CLIENTS', 'EDIT')) return { success: false, error: { code: 'FORBIDDEN', message: 'Access denied' } };

    const manageError = await findManageError(ctx, id);
    if (manageError) return { success: false, error: { code: 'FORBIDDEN', message: manageError } };

    const client = await prisma.apiClient.findUnique({ where: { id } });
    
    await prisma.apiClient.delete({ where: { id } });

    if (client) {
        await prisma.auditLog.create({
            data: {
                action: "DELETE_API_CLIENT",
                oldValue: JSON.stringify({ name: client.name, clientId: client.clientId }),
                performedById: session.user.id,
                ipAddress: "System"
            }
        });
    }

    revalidatePath("/admin/api-clients");
}
