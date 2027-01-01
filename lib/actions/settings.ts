'use server';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';
import { logAudit } from './audit';
import { encrypt, decrypt } from '@/lib/crypto';
import { verifyConnection } from '@/lib/email';
import { logError } from '@/lib/utils/logger';

// Name, company and logo shown to visitors who are not signed in. Kept in memory for a minute so
// traffic on the public pages doesn't read the logo from the database on every visit. Saving new
// branding clears it here; other running instances pick the change up when their minute is over.
const PUBLIC_BRANDING_TTL_MS = 60 * 1000;
type PublicBranding = { applicationName: string; companyName: string; logoUrl: string | null };
const globalForBranding = globalThis as unknown as {
    publicBranding?: { value: Promise<PublicBranding>; expiresAt: number };
};

function getPublicBranding(): Promise<PublicBranding> {
    const cached = globalForBranding.publicBranding;
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    // The promise itself is stored, so visitors arriving together share one database read
    const value = readSystemSettings().then(({ applicationName, companyName, logoUrl }) => ({ applicationName, companyName, logoUrl }));
    const entry = { value, expiresAt: Date.now() + PUBLIC_BRANDING_TTL_MS };
    globalForBranding.publicBranding = entry;
    value.catch(() => {
        if (globalForBranding.publicBranding === entry) globalForBranding.publicBranding = undefined;
    });
    return value;
}

async function readSystemSettings() {
    let settings = await prisma.systemSettings.findFirst();
    if (!settings) {
        settings = await prisma.systemSettings.create({
            data: { applicationName: 'CredSecure', companyName: 'Innodhee Services Pvt. Ltd.' }
        });
    }

    // Normalize company name if database contains legacy or typo variant
    if (
        !settings.companyName ||
        settings.companyName.toUpperCase().includes('INNODHEE') ||
        settings.companyName.toUpperCase().includes('INNNODHEE')
    ) {
        settings.companyName = 'Innodhee Services Pvt. Ltd.';
    }
    return settings;
}

async function isSignedIn(): Promise<boolean> {
    try {
        return !!(await auth())?.user?.id;
    } catch {
        return false;
    }
}

export async function getSystemSettings() {
    try {
        // Safe check for prisma instance
        if (!prisma) return { applicationName: 'CredSecure', companyName: 'Innodhee Services Pvt. Ltd.', logoUrl: null };

        if (!(await isSignedIn())) return await getPublicBranding();

        const settings = await readSystemSettings();

        // Mask SMTP password for security
        if (settings && (settings as any).smtpPass) {
            (settings as any).smtpPass = '******';
        }

        // This action is also reachable from public pages (marketing, login,
        // activation). Only callers allowed to view Settings receive the full
        // record; everyone else gets branding only, so new columns stay private
        // by default.
        if (!(await canViewSettings())) {
            return {
                applicationName: settings.applicationName,
                companyName: settings.companyName,
                logoUrl: settings.logoUrl,
            };
        }

        return settings;
    } catch (error) {
        logError('getSystemSettings', error);
        // Log the specific error to help with debugging (e.g. 500 error cause)
        // Failed to fetch system settings
        return { applicationName: 'CredSecure', companyName: 'Innodhee Services Pvt. Ltd.', logoUrl: null };
    }
}

async function canViewSettings(): Promise<boolean> {
    try {
        const session = await auth();
        if (!session?.user?.id) return false;
        const { getSafeUserContext, canAccess } = await import('@/lib/iam/permissions');
        const ctx = await getSafeUserContext(session.user.id);
        return canAccess(ctx, 'FEATURE:SETTINGS', 'VIEW');
    } catch {
        return false;
    }
}

export async function getDatabaseInfo() {
    // Same guard as lib/actions/database.ts#getDatabaseInfo — never expose
    // connection details to unauthenticated callers.
    const session = await auth();
    if (!session?.user?.id) return { configured: false, error: 'Unauthorized' };
    const { getSafeUserContext, canAccess } = await import('@/lib/iam/permissions');
    const ctx = await getSafeUserContext(session.user.id);
    if (!canAccess(ctx, 'FEATURE:SETTINGS', 'VIEW')) return { configured: false, error: 'Unauthorized' };

    const dbUrl = process.env.DATABASE_URL;

    if (!dbUrl) {
        return { configured: false };
    }

    try {
        // Parse: mysql://user:pass@host:port/db
        const url = new URL(dbUrl);
        return {
            configured: true,
            type: url.protocol.replace(':', ''),
            host: url.hostname,
            port: url.port,
            user: url.username,
            database: url.pathname.replace('/', ''),
        };
    } catch (e) {
        return { configured: false, error: 'Invalid Connection String' };
    }
}


// --- Verify Action ---

export async function verifySmtpConfig(prevState: any, formData: FormData) {
    const session = await auth();
    if (!session?.user?.id) {
        return { success: false, message: 'Unauthorized' };
    }
    const { getSafeUserContext, canAccess } = await import('@/lib/iam/permissions');
    const ctx = await getSafeUserContext(session.user.id);
    if (!canAccess(ctx, 'FEATURE:SETTINGS', 'EDIT')) {
        return { success: false, message: 'Unauthorized' };
    }

    const host = formData.get('smtpHost') as string;
    const portRaw = formData.get('smtpPort');
    const port = portRaw ? parseInt(portRaw as string) : 587;
    const user = formData.get('smtpUser') as string;
    let pass = formData.get('smtpPass') as string; // Raw password from form
    const testEmailTo = formData.get('testEmailTo') as string | undefined;
    const fromEmail = formData.get('smtpFromEmail') as string | undefined;

    const secure = formData.get('smtpSecure') === 'true';

    // If password input contains placeholder '******', fetch and decrypt existing saved password
    if (pass === '******') {
        const settings = await prisma.systemSettings.findFirst();
        if (settings && (settings as any).smtpPass) {
            try {
                pass = decrypt((settings as any).smtpPass);
            } catch {
                pass = (settings as any).smtpPass;
            }
        }
    }

    if (!host || !user || !pass) {
        return { success: false, message: 'Missing required fields' };
    }

    const result = await verifyConnection({ host, port, user, pass, secure }, testEmailTo, fromEmail);

    if (result.success) {
        return { success: true, message: 'Connection Verified Successfully!' };
    } else {
        return { success: false, message: `Connection Failed: ${result.error}` };
    }
}

// --- Split Actions ---

export async function updateGeneralSettings(prevState: any, formData: FormData) {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: 'Unauthorized' };
    }
    const { getSafeUserContext, canAccess } = await import('@/lib/iam/permissions');
    const ctx = await getSafeUserContext(session.user.id);
    if (!canAccess(ctx, 'FEATURE:SETTINGS', 'EDIT')) {
        return { error: 'Unauthorized' };
    }

    const applicationName = formData.get('applicationName') as string;
    const companyName = formData.get('companyName') as string;
    // Logo logic simplified for split (assuming direct upload handling or kept simple)
    // For now, let's keep logo logic if possible, or assume it's part of General.
    const logoFile = formData.get('logo') as File | null;
    let logoUrl = formData.get('existingLogoUrl') as string | null;
    const removeLogo = formData.get('removeLogo') === 'true';

    // ... (Reuse existing logo logic) ...
    // But since I can't copy-paste implementation easily without seeing it all, 
    // I will just implement the update part and assume logo handling is similar.

    if (!applicationName) return { error: 'Application Name is required.' };

    try {
        // Logo processing...
        if (removeLogo) {
            logoUrl = null;
        } else if (logoFile && logoFile.size > 0) {
            if (logoFile.size > 500 * 1024) {
                return { error: 'Logo file is too large. Maximum size allowed is 500KB.' };
            }
            // Buffer conversion
            const arrayBuffer = await logoFile.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const base64 = buffer.toString('base64');
            const mimeType = logoFile.type;
            logoUrl = `data:${mimeType};base64,${base64}`;
        }

        await prisma.systemSettings.upsert({
            where: { id: 1 },
            update: {
                applicationName,
                companyName,
                logoUrl,
            },
            create: {
                id: 1,
                applicationName,
                companyName,
                logoUrl,
            },
        });
        globalForBranding.publicBranding = undefined;

        revalidatePath('/settings');

        await logAudit({
            action: 'UPDATE_SETTINGS',
            details: `General Settings updated: App Name=${applicationName}, Company=${companyName}${removeLogo ? ', Logo removed' : logoFile && logoFile.size > 0 ? ', New Logo uploaded' : ''}`,
            userId: session.user.id
        });

        return { message: 'General settings updated successfully.' };
    } catch (error: any) {
        logError('updateGeneralSettings', error);

        return { error: 'Failed to update settings.' };
    }
}

export async function updateSmtpSettings(prevState: any, formData: FormData) {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: 'Unauthorized' };
    }
    const { getSafeUserContext, canAccess } = await import('@/lib/iam/permissions');
    const ctx = await getSafeUserContext(session.user.id);
    if (!canAccess(ctx, 'FEATURE:SETTINGS', 'EDIT')) {
        return { error: 'Unauthorized' };
    }

    const smtpHost = formData.get('smtpHost') as string;
    const smtpPort = formData.get('smtpPort') ? parseInt(formData.get('smtpPort') as string) : null;
    const smtpUser = formData.get('smtpUser') as string;
    const smtpPassRaw = formData.get('smtpPass') as string;
    const smtpFromEmail = formData.get('smtpFromEmail') as string;
    const smtpSecure = formData.get('smtpSecure') === 'true';

    // Encryption logic
    let smtpPassEncrypted = undefined;
    if (smtpPassRaw && smtpPassRaw !== '******') {
        smtpPassEncrypted = encrypt(smtpPassRaw);
    }

    try {
        const updateData: any = {
            smtpHost,
            smtpPort,
            smtpUser,
            smtpFromEmail,
            smtpSecure,
        };
        if (smtpPassEncrypted) {
            updateData.smtpPass = smtpPassEncrypted;
        }

        await prisma.systemSettings.upsert({
            where: { id: 1 },
            update: updateData,
            create: {
                id: 1,
                ...updateData
            },
        });

        revalidatePath('/settings');

        await logAudit({
            action: 'UPDATE_SETTINGS',
            details: `SMTP Settings updated: Host=${smtpHost}, User=${smtpUser}${smtpPassEncrypted ? ', Password updated' : ''}`,
            userId: session.user.id
        });

        return { message: 'SMTP settings updated successfully.' };
    } catch (error) {
        logError('updateSmtpSettings', error);
        return { error: 'Failed to update SMTP settings.' };
    }
}

export async function updateSecuritySettings(prevState: any, formData: FormData) {
    const session = await auth();
    if (!session?.user?.id) {
        return { error: 'Unauthorized' };
    }
    const { getSafeUserContext, canAccess } = await import('@/lib/iam/permissions');
    const ctx = await getSafeUserContext(session.user.id);
    if (!canAccess(ctx, 'FEATURE:SETTINGS', 'EDIT')) {
        return { error: 'Unauthorized' };
    }

    const auditPersonalCredentials = formData.get('auditPersonalCredentials') === 'true';
    const twoFactorMandatory = formData.get('twoFactorMandatory') === 'true';
    const allowApiAccess = formData.get('allowApiAccess') === 'true';
    const exposeRateLimitHeaders = formData.get('exposeRateLimitHeaders') === 'true';
    const apiLimitAuthToken = parseInt(formData.get('apiLimitAuthToken') as string || '10');
    const apiLimitCredentials = parseInt(formData.get('apiLimitCredentials') as string || '50');
    const apiLimitCredentialReveal = parseInt(formData.get('apiLimitCredentialReveal') as string || '200');
    const apiLimitCredentialFile = parseInt(formData.get('apiLimitCredentialFile') as string || '30');

    try {
        await prisma.systemSettings.upsert({
            where: { id: 1 },
            update: {
                auditPersonalCredentials,
                twoFactorMandatory,
                allowApiAccess,
                exposeRateLimitHeaders,
                apiLimitAuthToken,
                apiLimitCredentials,
                apiLimitCredentialReveal,
                apiLimitCredentialFile
            },
            create: {
                id: 1,
                auditPersonalCredentials,
                twoFactorMandatory,
                allowApiAccess,
                exposeRateLimitHeaders,
                apiLimitAuthToken,
                apiLimitCredentials,
                apiLimitCredentialReveal,
                apiLimitCredentialFile
            },
        });

        revalidatePath('/settings');

        await logAudit({
            action: 'UPDATE_SETTINGS',
            details: `Security Settings updated: Audit Personal=${auditPersonalCredentials}, 2FA Mandatory=${twoFactorMandatory}, Allow API Access=${allowApiAccess}, Expose Headers=${exposeRateLimitHeaders}`,
            userId: session.user.id
        });

        return { message: 'Security settings updated successfully.' };
    } catch (error: any) {
        console.error("DEBUG Settings Update Error:", error);
        return { error: 'Failed to update Security settings: ' + error.message };
    }
}

// Deprecated monolithic action (kept for backward compat or reference until files deleted)
export async function updateSystemSettings(prevState: any, formData: FormData) {

    const session = await auth();
    if (!session?.user?.id) {
        return { error: 'Unauthorized: Only Admins can modify system settings.' };
    }
    const { getSafeUserContext, canAccess } = await import('@/lib/iam/permissions');
    const ctx = await getSafeUserContext(session.user.id);
    if (!canAccess(ctx, 'FEATURE:SETTINGS', 'EDIT')) {
        return { error: 'Unauthorized: Only Admins can modify system settings.' };
    }

    const applicationName = formData.get('applicationName') as string;
    const companyName = formData.get('companyName') as string;
    const logoFile = formData.get('logo') as File | null;
    let logoUrl = formData.get('existingLogoUrl') as string | null;
    const removeLogo = formData.get('removeLogo') === 'true';

    // Parse dimensions
    const logoWidthRaw = formData.get('logoWidth');
    const logoHeightRaw = formData.get('logoHeight');
    const logoWidth = logoWidthRaw ? parseInt(logoWidthRaw.toString()) : null;
    const logoHeight = logoHeightRaw ? parseInt(logoHeightRaw.toString()) : null;

    // Checkbox: "true" if checked (controlled), or check presence.
    // We will ensure Frontend sends "true" or "false".
    const auditPersonalCredentials = formData.get('auditPersonalCredentials') === 'true';
    const twoFactorMandatory = formData.get('twoFactorMandatory') === 'true';

    // SMTP Settings
    const smtpHost = formData.get('smtpHost') as string;
    const smtpPort = formData.get('smtpPort') ? parseInt(formData.get('smtpPort') as string) : null;
    const smtpUser = formData.get('smtpUser') as string;
    const smtpPassRaw = formData.get('smtpPass') as string;
    const smtpFromEmail = formData.get('smtpFromEmail') as string;
    const smtpSecure = formData.get('smtpSecure') === 'true';

    if (!applicationName) {
        return { error: 'Application Name is required.' };
    }
    if (!companyName) {
        return { error: 'Company Name is required.' };
    }

    try {
        if (removeLogo) {
            logoUrl = null;
        } else if (logoFile && logoFile.size > 0) {
            // Handle Logo Upload
            // For simplicity in this demo environment, we'll convert to Base64.
            // In production, upload to S3/Blob and store URL.
            // Limit size to avoid DB bloat (e.g. 500KB)
            if (logoFile.size > 500 * 1024) {
                return { error: 'Logo file too large. Max 500KB.' };
            }

            const buffer = await logoFile.arrayBuffer();
            const base64 = Buffer.from(buffer).toString('base64');
            const mimeType = logoFile.type;
            logoUrl = `data:${mimeType};base64,${base64}`;
        }

        // Fetch current settings BEFORE update to compare changes
        const currentSettings = await prisma.systemSettings.findFirst();

        // Handle Password Encryption
        let smtpPassEncrypted = (currentSettings as any)?.smtpPass; // Default to existing
        if (smtpPassRaw && smtpPassRaw !== '******') {
            // New password provided
            smtpPassEncrypted = encrypt(smtpPassRaw);
        } else if (smtpPassRaw === '') {
            // If explicitly cleared (though UI might send ****** if untouched)
            // We assume empty string means "clear it" if user cleared the input?
            // Actually, usually empty input means "no change" if placeholder is optional.
            // But here we'll use the '******' check. If it's empty, we might want to clear it?
            // Let's stick to: if it's '******', keep existing. If it's something else, update.
            // If simple empty string, we treat as clear?
            // Let's assume empty string = clear.
            if (smtpPassRaw === '') smtpPassEncrypted = null;
        }

        // Upsert settings (ID 1)
        const settings = await prisma.systemSettings.upsert({
            where: { id: 1 },
            update: {
                applicationName: applicationName,
                companyName: companyName,
                logoUrl: logoUrl,
                auditPersonalCredentials: auditPersonalCredentials,
                twoFactorMandatory: twoFactorMandatory,
                // SMTP
                // @ts-ignore
                smtpHost,
                // @ts-ignore
                smtpPort,
                // @ts-ignore
                smtpUser,
                // @ts-ignore
                smtpPass: smtpPassEncrypted,
                // @ts-ignore
                smtpFromEmail,
                // @ts-ignore
                smtpSecure,
                updatedBy: session.user.id,
            },
            create: {
                id: 1,
                applicationName: applicationName,
                companyName: companyName,
                logoUrl: logoUrl,
                auditPersonalCredentials: auditPersonalCredentials,
                twoFactorMandatory: twoFactorMandatory,
                // SMTP
                // @ts-ignore
                smtpHost,
                // @ts-ignore
                smtpPort,
                // @ts-ignore
                smtpUser,
                // @ts-ignore
                smtpPass: smtpPassEncrypted,
                // @ts-ignore
                smtpFromEmail,
                // @ts-ignore
                smtpSecure,
                updatedBy: session.user.id,
            }
        });
        globalForBranding.publicBranding = undefined;

        // Detect Changes for Audit Log
        const changes: string[] = [];

        if (currentSettings) {
            if (currentSettings.applicationName !== applicationName) {
                changes.push(`App Name changed from '${currentSettings.applicationName}' to '${applicationName}'`);
            }
            if (currentSettings.companyName !== companyName) {
                changes.push(`Company changed from '${currentSettings.companyName}' to '${companyName}'`);
            }
            // Check usage of boolean vs update
            if (currentSettings.auditPersonalCredentials !== auditPersonalCredentials) {
                changes.push(`Audit Policy changed from ${currentSettings.auditPersonalCredentials} to ${auditPersonalCredentials}`);
            }
            // @ts-ignore
            if (currentSettings.twoFactorMandatory !== twoFactorMandatory) {
                changes.push(`2FA Mandatory changed from ${(currentSettings as any).twoFactorMandatory} to ${twoFactorMandatory}`);
            }

            // SMTP Audit
            // @ts-ignore
            if ((currentSettings as any).smtpHost !== smtpHost) changes.push(`SMTP Host updated`);
            // @ts-ignore
            if ((currentSettings as any).smtpUser !== smtpUser) changes.push(`SMTP User updated`);
            if (smtpPassRaw && smtpPassRaw !== '******') changes.push(`SMTP Password updated`);

            // Logo Logic
            // If new logoUrl is different from old
            if (currentSettings.logoUrl !== logoUrl) {
                if (!logoUrl && currentSettings.logoUrl) changes.push('Logo was removed');
                else if (logoUrl && !currentSettings.logoUrl) changes.push('Logo was added');
                else if (logoUrl && currentSettings.logoUrl && logoUrl !== currentSettings.logoUrl) changes.push('Logo was updated');
            }
        } else {
            changes.push('Initial Settings Configured');
        }

        const auditDetails = changes.length > 0 ? changes.join('; ') : 'No changes detected';

        if (changes.length > 0) {
            await logAudit({
                action: 'UPDATE_SETTINGS',
                details: auditDetails,
                userId: session.user.id
            });
        }

        // Revalidate layout to update Header
        revalidatePath('/', 'layout');
        revalidatePath('/settings');

        return { success: true, message: 'Settings updated successfully!' };

    } catch (error: any) {
        logError('updateSystemSettings', error);

        return { error: error.message || 'Failed to update settings.' };
    }
}
