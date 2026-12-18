import { NextRequest } from 'next/server';
import { getAppBaseUrl, getSsoConfig, getSsoUrls, INVITE_COOKIE, INVITE_COOKIE_OPTIONS, OIDC_COOKIE, openPayload } from '@/lib/sso/config';
import { completeAuthorization } from '@/lib/sso/oidc';
import { finishSsoLogin, ssoErrorRedirect } from '@/lib/sso/complete';
import { logLoginActivity } from '@/lib/actions/login-activity';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    const baseUrl = getAppBaseUrl(req.headers);
    const config = await getSsoConfig();
    if (!config?.enabled || config.protocol !== 'OIDC') return ssoErrorRedirect(baseUrl, 'disabled');

    const flow = openPayload<{ state: string; nonce: string; codeVerifier: string }>(req.cookies.get(OIDC_COOKIE)?.value);
    const params = req.nextUrl.searchParams;
    const code = params.get('code');

    let response;
    if (params.get('error')) {
        response = ssoErrorRedirect(baseUrl, 'idp_denied');
    } else if (!flow || !code || params.get('state') !== flow.state) {
        response = ssoErrorRedirect(baseUrl, 'expired_request');
    } else {
        try {
            const email = await completeAuthorization(config, getSsoUrls(baseUrl).oidcRedirectUri, code, flow);
            response = await finishSsoLogin(email, 'OIDC', baseUrl, req.cookies.get(INVITE_COOKIE)?.value);
        } catch (e: any) {
            console.error('[SSO] OIDC sign-in failed:', e?.message);
            await logLoginActivity({
                email: 'unknown', outcome: 'FAILURE', category: 'AUTHENTICATION', authMethod: 'SSO_OIDC',
                reasonCode: 'AUTH_SSO_INVALID_RESPONSE', reasonMessage: `OIDC sign-in failed: ${e?.message || 'error'}`,
            });
            response = ssoErrorRedirect(baseUrl, 'invalid_response');
        }
    }
    response.cookies.delete({ name: OIDC_COOKIE, path: '/api/sso' });
    response.cookies.set(INVITE_COOKIE, '', { ...INVITE_COOKIE_OPTIONS, maxAge: 0 });
    return response;
}
