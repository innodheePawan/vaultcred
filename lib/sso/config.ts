import { prisma } from '@/lib/prisma';
import { decrypt, encrypt } from '@/lib/crypto';
import { logError } from '@/lib/utils/logger';

export type SsoProtocol = 'OIDC' | 'SAML';

export type SsoConfig = {
    enabled: boolean;
    protocol: SsoProtocol;
    displayName: string;
    oidcIssuer: string | null;
    oidcClientId: string | null;
    oidcClientSecret: string | null; // decrypted
    samlEntryPoint: string | null;
    samlIdpIssuer: string | null;
    samlIdpCert: string | null;
};

/** Full SSO configuration, secret decrypted. Server-side only: never send it to the browser. */
export async function getSsoConfig(): Promise<SsoConfig | null> {
    if (!process.env.DATABASE_URL) return null;
    try {
        const row = await prisma.ssoConfiguration.findUnique({ where: { id: 1 } });
        if (!row) return null;
        return {
            enabled: row.enabled,
            protocol: row.protocol === 'SAML' ? 'SAML' : 'OIDC',
            displayName: row.displayName,
            oidcIssuer: row.oidcIssuer,
            oidcClientId: row.oidcClientId,
            oidcClientSecret: row.oidcClientSecret ? decrypt(row.oidcClientSecret) : null,
            samlEntryPoint: row.samlEntryPoint,
            samlIdpIssuer: row.samlIdpIssuer,
            samlIdpCert: row.samlIdpCert,
        };
    } catch (error) {
        logError('getSsoConfig', error);
        return null;
    }
}

/** What pages outside Settings need to know. */
export async function getPublicSsoStatus(): Promise<{ enabled: boolean; displayName: string }> {
    const config = await getSsoConfig();
    return toPublicStatus(config);
}

function toPublicStatus(config: SsoConfig | null) {
    return { enabled: !!config?.enabled, displayName: config?.displayName || 'Single Sign-On' };
}

// The login page is public, so it remembers the status for a minute instead of reading the database
// on every visit. "No configuration" can also mean a failed read, so that is only kept for a few
// seconds. Signing in always checks the database.
const LOGIN_SSO_TTL_MS = 60 * 1000;
const LOGIN_SSO_RETRY_MS = 5 * 1000;
const globalForSso = globalThis as unknown as {
    loginSso?: { status: Promise<{ enabled: boolean; displayName: string }>; expiresAt: number };
};

export async function getLoginSsoStatus() {
    const cached = globalForSso.loginSso;
    if (cached && cached.expiresAt > Date.now()) return cached.status;

    const status = getSsoConfig().then(config => {
        if (config) entry.expiresAt = Date.now() + LOGIN_SSO_TTL_MS;
        return toPublicStatus(config);
    });
    const entry = { status, expiresAt: Date.now() + LOGIN_SSO_RETRY_MS };
    globalForSso.loginSso = entry;
    return status;
}

/** Used after the settings are saved, so the login page shows them at once. */
export function clearLoginSsoStatus() {
    globalForSso.loginSso = undefined;
}

export type LoginMethod = 'PASSWORD' | 'SSO';
type LoginSubject = { role?: string | null; loginMethod?: string | null; isExternal?: boolean | null };

export function normalizeLoginMethod(value: unknown): LoginMethod {
    return value === 'SSO' ? 'SSO' : 'PASSWORD';
}

/**
 * While SSO is enabled, each user's login method decides how they sign in. SUPER_ADMIN
 * accounts may always use their password, so they can fix the configuration if the
 * identity provider breaks. With SSO disabled everyone uses their password.
 */
export async function isPasswordLoginAllowed(user: LoginSubject): Promise<boolean> {
    if (user.isExternal || user.role === 'SUPER_ADMIN' || normalizeLoginMethod(user.loginMethod) === 'PASSWORD') return true;
    const config = await getSsoConfig();
    return !config?.enabled;
}

/** SSO sign-in is for users whose login method is SSO (and for SUPER_ADMIN accounts). */
export function isSsoLoginAllowed(user: LoginSubject): boolean {
    if (user.isExternal) return false; // external vendors always use email and password
    return user.role === 'SUPER_ADMIN' || normalizeLoginMethod(user.loginMethod) === 'SSO';
}

/**
 * The app's public origin, for the redirect URI / ACS URL the identity provider is set up with.
 * AUTH_URL / NEXTAUTH_URL win when set; otherwise it comes from the request headers.
 */
export function getAppBaseUrl(h: { get(name: string): string | null }): string {
    const configured = process.env.AUTH_URL || process.env.NEXTAUTH_URL;
    if (configured) {
        try {
            return new URL(configured).origin;
        } catch { /* fall through */ }
    }
    const host = (h.get('x-forwarded-host') || h.get('host') || 'localhost:3000').split(',')[0].trim();
    const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
    const proto = isLocal ? 'http' : (h.get('x-forwarded-proto') || 'https').split(',')[0].trim();
    return `${proto}://${host}`;
}

export function getSsoUrls(baseUrl: string) {
    return {
        oidcRedirectUri: `${baseUrl}/api/sso/oidc/callback`,
        samlAcsUrl: `${baseUrl}/api/sso/saml/acs`,
        samlEntityId: `${baseUrl}/api/sso/saml/metadata`,
        samlMetadataUrl: `${baseUrl}/api/sso/saml/metadata`,
    };
}

/** Small authenticated, encrypted payload (AES-256-GCM with MASTER_KEY) with an expiry. */
export function sealPayload(data: Record<string, unknown>, ttlSeconds: number): string {
    return encrypt(JSON.stringify({ ...data, exp: Date.now() + ttlSeconds * 1000 }));
}

export function openPayload<T extends Record<string, unknown>>(sealed: string | undefined | null): T | null {
    if (!sealed) return null;
    try {
        const data = JSON.parse(decrypt(sealed));
        if (typeof data.exp !== 'number' || data.exp < Date.now()) return null;
        return data as T;
    } catch {
        return null;
    }
}

// Encrypted cookies that carry the in-progress sign-in (state, nonce, PKCE / SAML request ID)
export const OIDC_COOKIE = 'cs_sso_oidc';
export const SAML_COOKIE = 'cs_sso_saml';
// Pending SSO invite (invite token + name): the account is created only after the IdP confirms the email.
// SameSite=None so it also comes back with the cross-site SAML POST.
export const INVITE_COOKIE = 'cs_sso_invite';
export const INVITE_COOKIE_TTL_SECONDS = 15 * 60;
export const INVITE_COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: 'none' as const, path: '/api/sso' };
