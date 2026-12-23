import { NextRequest } from 'next/server';
import { getAppBaseUrl, getSsoConfig, getSsoUrls, INVITE_COOKIE, INVITE_COOKIE_OPTIONS, openPayload, SAML_COOKIE } from '@/lib/sso/config';
import { validateSamlResponse } from '@/lib/sso/saml';
import { finishSsoLogin, ssoErrorRedirect } from '@/lib/sso/complete';
import { logLoginActivity } from '@/lib/actions/login-activity';

export const dynamic = 'force-dynamic';

/** SAML assertion consumer service: the IdP POSTs the signed SAMLResponse here. */
export async function POST(req: NextRequest) {
    const baseUrl = getAppBaseUrl(req.headers);
    const config = await getSsoConfig();
    if (!config?.enabled || config.protocol !== 'SAML') return ssoErrorRedirect(baseUrl, 'disabled');

    // Only responses to a request this browser started are accepted (no IdP-initiated sign-in)
    const flow = openPayload<{ requestId: string; issuedAt: string }>(req.cookies.get(SAML_COOKIE)?.value);
    const form = await req.formData().catch(() => null);
    const samlResponse = form?.get('SAMLResponse');

    let response;
    if (!flow?.requestId || !flow.issuedAt || typeof samlResponse !== 'string') {
        response = ssoErrorRedirect(baseUrl, 'expired_request');
    } else {
        try {
            const email = await validateSamlResponse(config, getSsoUrls(baseUrl), samlResponse, flow);
            response = await finishSsoLogin(email, 'SAML', baseUrl, req.cookies.get(INVITE_COOKIE)?.value);
        } catch (e: any) {
            console.error('[SSO] SAML sign-in failed:', e?.message);
            await logLoginActivity({
                email: 'unknown', outcome: 'FAILURE', category: 'AUTHENTICATION', authMethod: 'SSO_SAML',
                reasonCode: 'AUTH_SSO_INVALID_RESPONSE', reasonMessage: `SAML sign-in failed: ${e?.message || 'error'}`,
            });
            response = ssoErrorRedirect(baseUrl, 'invalid_response');
        }
    }
    response.cookies.set(SAML_COOKIE, '', { httpOnly: true, secure: true, sameSite: 'none', path: '/api/sso', maxAge: 0 });
    response.cookies.set(INVITE_COOKIE, '', { ...INVITE_COOKIE_OPTIONS, maxAge: 0 });
    return response;
}
