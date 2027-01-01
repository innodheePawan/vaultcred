'use server';

import { X509Certificate } from 'crypto';
import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { encrypt } from '@/lib/crypto';
import { logAudit } from '@/lib/actions/audit';
import { clearLoginSsoStatus, getAppBaseUrl, getSsoUrls } from '@/lib/sso/config';
import { discover } from '@/lib/sso/oidc';
import { logError } from '@/lib/utils/logger';

const SECRET_MASK = '******';

/** Role is read from the database, not the session token, so a demoted user loses access at once. */
async function requireSuperAdmin(): Promise<string | null> {
    const session = await auth();
    if (!session?.user?.id) return null;
    const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true, status: true },
    });
    return user?.role === 'SUPER_ADMIN' && user.status === 'ACTIVE' ? session.user.id : null;
}

export async function getSsoSettingsForAdmin() {
    if (!(await requireSuperAdmin())) return null;
    const row = await prisma.ssoConfiguration.findUnique({ where: { id: 1 } });
    return {
        enabled: row?.enabled ?? false,
        protocol: (row?.protocol === 'SAML' ? 'SAML' : 'OIDC') as 'OIDC' | 'SAML',
        displayName: row?.displayName ?? 'Single Sign-On',
        oidcIssuer: row?.oidcIssuer ?? '',
        oidcClientId: row?.oidcClientId ?? '',
        oidcClientSecret: row?.oidcClientSecret ? SECRET_MASK : '', // never sent to the browser
        samlEntryPoint: row?.samlEntryPoint ?? '',
        samlIdpIssuer: row?.samlIdpIssuer ?? '',
        samlIdpCert: row?.samlIdpCert ?? '',
        urls: getSsoUrls(getAppBaseUrl(await headers())),
    };
}

function isHttpUrl(value: string) {
    try {
        const u = new URL(value);
        return u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname));
    } catch {
        return false;
    }
}

/** Accepts a PEM certificate or its bare base64 body; returns PEM, or null if it isn't a certificate. */
function normalizeCertificate(raw: string): string | null {
    const body = raw.replace(/-----(BEGIN|END) CERTIFICATE-----/g, '').replace(/\s+/g, '');
    if (!body) return null;
    const pem = `-----BEGIN CERTIFICATE-----\n${body.match(/.{1,64}/g)!.join('\n')}\n-----END CERTIFICATE-----`;
    try {
        new X509Certificate(pem);
        return pem;
    } catch {
        return null;
    }
}

export async function updateSsoSettings(_prevState: any, formData: FormData) {
    const userId = await requireSuperAdmin();
    if (!userId) return { error: 'Only a Super Admin can change single sign-on settings.' };

    const field = (name: string) => ((formData.get(name) as string | null) ?? '').trim();
    const enabled = formData.get('enabled') === 'true';
    const protocol = field('protocol') === 'SAML' ? 'SAML' : 'OIDC';
    const displayName = field('displayName') || 'Single Sign-On';
    const oidcIssuer = field('oidcIssuer').replace(/\/+$/, '');
    const oidcClientId = field('oidcClientId');
    const oidcClientSecretRaw = field('oidcClientSecret');
    const samlEntryPoint = field('samlEntryPoint');
    const samlIdpIssuer = field('samlIdpIssuer');
    const samlIdpCertRaw = field('samlIdpCert');

    if (displayName.length > 60) return { error: 'The button label can be at most 60 characters.' };

    const existing = await prisma.ssoConfiguration.findUnique({ where: { id: 1 } });

    // Keep the stored secret unless a new one was typed
    let oidcClientSecret = existing?.oidcClientSecret ?? null;
    if (oidcClientSecretRaw && oidcClientSecretRaw !== SECRET_MASK) {
        oidcClientSecret = encrypt(oidcClientSecretRaw);
    }

    let samlIdpCert: string | null = null;
    if (samlIdpCertRaw) {
        samlIdpCert = normalizeCertificate(samlIdpCertRaw);
        if (!samlIdpCert) return { error: 'The IdP signing certificate is not a valid X.509 certificate.' };
    }

    // Check the settings work before switching sign-in over to them
    if (enabled && protocol === 'OIDC') {
        if (!isHttpUrl(oidcIssuer)) return { error: 'Enter the issuer URL (https://…).' };
        if (!oidcClientId) return { error: 'Enter the client ID.' };
        if (!oidcClientSecret) return { error: 'Enter the client secret.' };
        try {
            await discover(oidcIssuer);
        } catch (e: any) {
            return { error: `Could not read the OpenID configuration from the issuer: ${e?.message || 'error'}.` };
        }
    }
    if (enabled && protocol === 'SAML') {
        if (!isHttpUrl(samlEntryPoint)) return { error: 'Enter the IdP single sign-on URL (https://…).' };
        if (!samlIdpCert) return { error: 'Paste the IdP signing certificate.' };
    }

    const data = {
        enabled, protocol, displayName,
        oidcIssuer: oidcIssuer || null,
        oidcClientId: oidcClientId || null,
        oidcClientSecret,
        samlEntryPoint: samlEntryPoint || null,
        samlIdpIssuer: samlIdpIssuer || null,
        samlIdpCert,
        updatedBy: userId,
    };

    try {
        await prisma.ssoConfiguration.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
        clearLoginSsoStatus();
    } catch (error) {
        logError('updateSsoSettings', error);
        return { error: 'Failed to save single sign-on settings.' };
    }

    const secretChanged = !!oidcClientSecretRaw && oidcClientSecretRaw !== SECRET_MASK;
    await logAudit({
        action: 'UPDATE_SSO_SETTINGS',
        details: `Single sign-on ${enabled ? 'enabled' : 'disabled'}: Protocol=${protocol}` +
            (protocol === 'OIDC' ? `, Issuer=${oidcIssuer}, Client ID=${oidcClientId}${secretChanged ? ', Client secret updated' : ''}` : `, IdP SSO URL=${samlEntryPoint}`),
        userId,
    });

    revalidatePath('/settings/sso');
    revalidatePath('/login');
    return {
        message: enabled
            ? 'Single sign-on is on. Users with the SSO login method now sign in through your identity provider.'
            : 'Single sign-on settings saved. Single sign-on is off, so everyone signs in with their password.',
    };
}
