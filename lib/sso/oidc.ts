import { createHash, randomBytes } from 'crypto';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { SsoConfig } from './config';

type Discovery = {
    issuer: string;
    authorization_endpoint: string;
    token_endpoint: string;
    jwks_uri: string;
    token_endpoint_auth_methods_supported?: string[];
};

const b64url = (buf: Buffer) => buf.toString('base64url');
const stripSlash = (s: string) => s.replace(/\/+$/, '');

export async function discover(issuer: string): Promise<Discovery> {
    const res = await fetch(`${stripSlash(issuer)}/.well-known/openid-configuration`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Discovery failed (HTTP ${res.status})`);
    const doc = (await res.json()) as Discovery;
    if (stripSlash(doc.issuer || '') !== stripSlash(issuer)) {
        throw new Error('The discovery document is for a different issuer');
    }
    if (!doc.authorization_endpoint || !doc.token_endpoint || !doc.jwks_uri) {
        throw new Error('The discovery document is incomplete');
    }
    return doc;
}

/** Builds the IdP authorization URL plus the values to keep (in an encrypted cookie) for the callback. */
export async function buildAuthorizationUrl(config: SsoConfig, redirectUri: string, opts: { selectAccount?: boolean } = {}) {
    const doc = await discover(config.oidcIssuer!);
    const state = b64url(randomBytes(24));
    const nonce = b64url(randomBytes(24));
    const codeVerifier = b64url(randomBytes(32));
    const codeChallenge = b64url(createHash('sha256').update(codeVerifier).digest());

    const url = new URL(doc.authorization_endpoint);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('client_id', config.oidcClientId!);
    url.searchParams.set('redirect_uri', redirectUri);
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', state);
    url.searchParams.set('nonce', nonce);
    url.searchParams.set('code_challenge', codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    // Accepting an invite: let the person pick the invited account instead of reusing an existing session
    if (opts.selectAccount) url.searchParams.set('prompt', 'select_account');

    return { url: url.toString(), state, nonce, codeVerifier };
}

/** Exchanges the code, verifies the ID token and returns the user's email. */
export async function completeAuthorization(
    config: SsoConfig,
    redirectUri: string,
    code: string,
    expected: { nonce: string; codeVerifier: string },
): Promise<string> {
    const doc = await discover(config.oidcIssuer!);
    const clientId = config.oidcClientId!;
    const clientSecret = config.oidcClientSecret || '';

    const body = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        code_verifier: expected.codeVerifier,
    });
    const headers: Record<string, string> = { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' };

    // client_secret_basic is the OIDC default; use client_secret_post only if basic isn't offered
    const methods = doc.token_endpoint_auth_methods_supported;
    if (methods && !methods.includes('client_secret_basic') && methods.includes('client_secret_post')) {
        body.set('client_id', clientId);
        body.set('client_secret', clientSecret);
    } else {
        headers.Authorization = 'Basic ' + Buffer.from(
            `${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`,
        ).toString('base64');
    }

    const res = await fetch(doc.token_endpoint, { method: 'POST', headers, body, cache: 'no-store' });
    if (!res.ok) throw new Error(`Token request failed (HTTP ${res.status})`);
    const tokens = await res.json();
    if (!tokens.id_token) throw new Error('No ID token returned');

    const { payload } = await jwtVerify(tokens.id_token, createRemoteJWKSet(new URL(doc.jwks_uri)), {
        issuer: doc.issuer,
        audience: clientId,
    });
    if (payload.nonce !== expected.nonce) throw new Error('Nonce mismatch');
    if (payload.email_verified === false) throw new Error('Email not verified at the identity provider');

    // Entra ID often has no "email" claim; its preferred_username / upn is the sign-in address
    const candidates = [payload.email, payload.preferred_username, payload.upn];
    const email = candidates.find((c): c is string => typeof c === 'string' && c.includes('@'));
    if (!email) throw new Error('The ID token has no email address');
    return email.trim().toLowerCase();
}
