import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signIn } from '@/lib/auth';
import { logLoginActivity } from '@/lib/actions/login-activity';
import { recordSuccess } from '@/lib/security';
import { getClientIp } from '@/lib/utils/ip';
import { isSsoLoginAllowed, openPayload, sealPayload } from './config';
import { acceptInvite, inviteUsesSso, validateInvite } from '@/lib/iam/invites';

export const SSO_TICKET_TTL_SECONDS = 60;

/** Sends the browser back to the login page with a short error code (shown by the login form). */
export function ssoErrorRedirect(baseUrl: string, code: string) {
    return NextResponse.redirect(`${baseUrl}/login?sso_error=${encodeURIComponent(code)}`, 303);
}

function inviteErrorRedirect(baseUrl: string, token: string, code: string) {
    return NextResponse.redirect(`${baseUrl}/invite/${encodeURIComponent(token)}?sso_error=${encodeURIComponent(code)}`, 303);
}

/**
 * Called once the identity provider has vouched for `email`. Signs in the matching CredSecure user.
 * If the browser carries a pending SSO invite (set on the invite page), the account is created first,
 * but only when the identity provider returned the invited email address. Otherwise no account is
 * created: the person must already exist.
 */
export async function finishSsoLogin(email: string, protocol: 'OIDC' | 'SAML', baseUrl: string, pendingInviteCookie?: string) {
    const authMethod = `SSO_${protocol}`;

    const pendingInvite = openPayload<{ token: string; name: string }>(pendingInviteCookie);
    if (pendingInvite?.token) {
        const invite = await validateInvite(pendingInvite.token);
        if (!invite || !(await inviteUsesSso(invite))) {
            return ssoErrorRedirect(baseUrl, 'invite_invalid');
        }
        if (invite.email.trim().toLowerCase() !== email) {
            await logLoginActivity({
                email, outcome: 'BLOCKED', category: 'AUTHENTICATION', authMethod,
                reasonCode: 'AUTH_SSO_INVITE_EMAIL_MISMATCH',
                reasonMessage: `SSO invite refused: the identity provider returned a different account than the invited ${invite.email}.`,
            });
            return inviteErrorRedirect(baseUrl, pendingInvite.token, 'invite_mismatch');
        }
        try {
            await acceptInvite(pendingInvite.token, pendingInvite.name, null);
        } catch (e: any) {
            console.error('[SSO] Could not accept invite:', e?.message);
            return inviteErrorRedirect(baseUrl, pendingInvite.token, 'invite_failed');
        }
    }

    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
        await logLoginActivity({
            email, outcome: 'FAILURE', category: 'AUTHENTICATION', authMethod,
            reasonCode: 'AUTH_SSO_USER_NOT_FOUND',
            reasonMessage: 'SSO sign-in refused: no CredSecure user with this email.',
        });
        return ssoErrorRedirect(baseUrl, 'not_invited');
    }

    if (user.status !== 'ACTIVE') {
        await logLoginActivity({
            email, outcome: 'BLOCKED', category: 'ACCOUNT_STATUS', authMethod,
            reasonCode: 'AUTH_USER_INACTIVE',
            reasonMessage: 'Access denied: User account is inactive.',
        });
        return ssoErrorRedirect(baseUrl, 'inactive');
    }

    if (user.isExternal && user.accessExpiresAt && user.accessExpiresAt < new Date()) {
        await logLoginActivity({
            email, outcome: 'BLOCKED', category: 'ACCOUNT_STATUS', authMethod,
            reasonCode: 'AUTH_EXTERNAL_ACCESS_EXPIRED',
            reasonMessage: 'Access denied: External access has expired.',
        });
        return ssoErrorRedirect(baseUrl, 'expired');
    }

    if (!isSsoLoginAllowed(user)) {
        await logLoginActivity({
            email, outcome: 'BLOCKED', category: 'AUTHENTICATION', authMethod,
            reasonCode: 'AUTH_PASSWORD_METHOD_USER',
            reasonMessage: 'SSO sign-in refused: this user signs in with a password.',
        });
        return ssoErrorRedirect(baseUrl, 'password_user');
    }

    // The ticket is sealed with MASTER_KEY and handed to the "sso" provider server-side only;
    // it never reaches the browser, so /api/auth/callback/sso cannot be called with a forged one.
    const ticket = sealPayload({ uid: user.id, protocol }, SSO_TICKET_TTL_SECONDS);
    await signIn('sso', { ticket, redirect: false });

    await recordSuccess(email, await getClientIp());
    await logLoginActivity({
        email, outcome: 'SUCCESS', category: 'AUTHENTICATION', authMethod,
        reasonCode: 'AUTH_SUCCESS', reasonMessage: 'Login successful (single sign-on).',
    });

    // 303 so the browser follows with a GET (the SAML response arrives as a POST)
    return NextResponse.redirect(`${baseUrl}${user.isExternal ? '/credentials' : '/dashboard'}`, 303);
}
