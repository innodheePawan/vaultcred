import { headers } from 'next/headers';

let warnedMissingAuthUrl = false;

/**
 * Get the base URL used for links in emails, share URLs and redirects.
 *
 * Security: NEXTAUTH_URL always wins. The request's Host header is
 * attacker-controlled, so trusting it would let anyone trigger a
 * password-reset/invite email whose link points at their own domain
 * (host-header poisoning) and harvest the token.
 *
 * The Host header is only used as a fallback when NEXTAUTH_URL is not set
 * (e.g. local development). In production that fallback is logged, because
 * it leaves email links exposed to host-header poisoning.
 */
export async function getBaseUrl(): Promise<string> {
    const configured = process.env.NEXTAUTH_URL?.trim();
    if (configured) {
        return configured.endsWith('/') ? configured.slice(0, -1) : configured;
    }

    if (process.env.NODE_ENV === 'production' && !warnedMissingAuthUrl) {
        warnedMissingAuthUrl = true;
        console.warn('[SECURITY] NEXTAUTH_URL is not set. Email and share links fall back to the request Host header, which is vulnerable to host-header poisoning. Set NEXTAUTH_URL to this environment\'s public URL.');
    }

    try {
        const headersList = await headers();
        const host = headersList.get('host');
        const proto = headersList.get('x-forwarded-proto') || 'https';
        if (host) {
            const protocol = host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : proto;
            return `${protocol}://${host}`;
        }
    } catch (e) {
        // headers() not available outside a request scope
    }

    return 'http://localhost:3000';
}
