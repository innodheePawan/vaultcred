import { NextRequest, NextResponse } from 'next/server';
import { getAppBaseUrl, getSsoConfig, getSsoUrls, INVITE_COOKIE, OIDC_COOKIE, SAML_COOKIE, sealPayload } from '@/lib/sso/config';
import { buildAuthorizationUrl } from '@/lib/sso/oidc';
import { buildSamlLoginUrl } from '@/lib/sso/saml';
import { ssoErrorRedirect } from '@/lib/sso/complete';

export const dynamic = 'force-dynamic';

const FLOW_TTL_SECONDS = 10 * 60;

/** "Sign in with SSO": sends the browser to the configured identity provider. */
export async function GET(req: NextRequest) {
    const baseUrl = getAppBaseUrl(req.headers);
    const config = await getSsoConfig();
    if (!config?.enabled) return ssoErrorRedirect(baseUrl, 'disabled');

    const urls = getSsoUrls(baseUrl);
    const secure = baseUrl.startsWith('https://') || baseUrl.startsWith('http://localhost');

    try {
        if (config.protocol === 'OIDC') {
            const { url, state, nonce, codeVerifier } = await buildAuthorizationUrl(config, urls.oidcRedirectUri, {
                selectAccount: !!req.cookies.get(INVITE_COOKIE)?.value,
            });
            const res = NextResponse.redirect(url, 303);
            res.cookies.set(OIDC_COOKIE, sealPayload({ state, nonce, codeVerifier }, FLOW_TTL_SECONDS), {
                httpOnly: true, secure, sameSite: 'lax', path: '/api/sso', maxAge: FLOW_TTL_SECONDS,
            });
            return res;
        }

        const { url, requestId, issuedAt } = await buildSamlLoginUrl(config, urls);
        const res = NextResponse.redirect(url, 303);
        // The IdP answers with a cross-site POST, so this cookie must be SameSite=None (which needs Secure)
        res.cookies.set(SAML_COOKIE, sealPayload({ requestId, issuedAt }, FLOW_TTL_SECONDS), {
            httpOnly: true, secure: true, sameSite: 'none', path: '/api/sso', maxAge: FLOW_TTL_SECONDS,
        });
        return res;
    } catch (e: any) {
        console.error('[SSO] Could not start sign-in:', e?.message);
        return ssoErrorRedirect(baseUrl, 'idp_unreachable');
    }
}
