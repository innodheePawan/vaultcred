import { SAML, ValidateInResponseTo, type CacheProvider } from '@node-saml/node-saml';
import type { SsoConfig } from './config';

type SsoUrls = { samlAcsUrl: string; samlEntityId: string };

/**
 * node-saml keeps the IDs of the requests it sent so it can refuse unsolicited or replayed
 * responses. Its default store is in memory, which does not survive between serverless
 * invocations, so this one holds at most the single request of this browser's sign-in
 * (carried in an encrypted cookie between /api/sso/start and the ACS).
 */
class SingleRequestCache implements CacheProvider {
    // `issuedAt` is the value node-saml saved with the ID (the request's timestamp); it checks its age
    constructor(public requestId: string | null = null, public issuedAt: string | null = null) { }
    async saveAsync(key: string, value: string) {
        this.requestId = key;
        this.issuedAt = value;
        return { value, createdAt: Date.now() };
    }
    async getAsync(key: string) {
        return key === this.requestId ? this.issuedAt : null;
    }
    async consumeAsync(key: string) {
        return this.removeAsync(key);
    }
    async removeAsync(key: string | null) {
        if (key && key === this.requestId) {
            const value = this.issuedAt;
            this.requestId = null;
            this.issuedAt = null;
            return value;
        }
        return null;
    }
}

function createSaml(config: SsoConfig, urls: SsoUrls, cache: SingleRequestCache) {
    return new SAML({
        entryPoint: config.samlEntryPoint!,
        idpCert: config.samlIdpCert!,
        idpIssuer: config.samlIdpIssuer || undefined,
        issuer: urls.samlEntityId,
        audience: urls.samlEntityId,
        callbackUrl: urls.samlAcsUrl,
        // Leave the NameID format and authentication method to the IdP (Entra, Okta and Google differ)
        identifierFormat: null,
        disableRequestedAuthnContext: true,
        // Either the whole response or the assertion must carry a valid signature
        wantAssertionsSigned: false,
        wantAuthnResponseSigned: false,
        validateInResponseTo: ValidateInResponseTo.always,
        requestIdExpirationPeriodMs: 10 * 60 * 1000,
        acceptedClockSkewMs: 2 * 60 * 1000,
        cacheProvider: cache,
    });
}

export async function buildSamlLoginUrl(config: SsoConfig, urls: SsoUrls) {
    const cache = new SingleRequestCache();
    const url = await createSaml(config, urls, cache).getAuthorizeUrlAsync('', {});
    if (!cache.requestId || !cache.issuedAt) throw new Error('No SAML request ID was generated');
    return { url, requestId: cache.requestId, issuedAt: cache.issuedAt };
}

const EMAIL_ATTRIBUTES = [
    'email',
    'mail',
    'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
    'urn:oid:0.9.2342.19200300.100.1.3',
];

/** Validates the IdP's POSTed SAMLResponse and returns the user's email. */
export async function validateSamlResponse(
    config: SsoConfig,
    urls: SsoUrls,
    samlResponse: string,
    request: { requestId: string; issuedAt: string },
): Promise<string> {
    const saml = createSaml(config, urls, new SingleRequestCache(request.requestId, request.issuedAt));
    const { profile } = await saml.validatePostResponseAsync({ SAMLResponse: samlResponse });
    if (!profile) throw new Error('The SAML response has no profile');

    const candidates: unknown[] = EMAIL_ATTRIBUTES.map((a) => (profile as any)[a]);
    candidates.push(profile.email, profile.nameID);
    const email = candidates
        .map((c) => (Array.isArray(c) ? c[0] : c))
        .find((c): c is string => typeof c === 'string' && c.includes('@'));
    if (!email) throw new Error('The SAML response has no email address');
    return email.trim().toLowerCase();
}

export function samlMetadata(config: SsoConfig | null, urls: SsoUrls) {
    const saml = new SAML({
        entryPoint: config?.samlEntryPoint || 'https://idp.invalid/',
        idpCert: config?.samlIdpCert || 'unused',
        issuer: urls.samlEntityId,
        callbackUrl: urls.samlAcsUrl,
        identifierFormat: null,
    });
    return saml.generateServiceProviderMetadata(null, null);
}
