import { headers } from 'next/headers';
import { isIP } from 'net';

/**
 * Validates whether a given string is a valid IPv4 or IPv6 address.
 */
function isValidIp(ip: string): boolean {
    if (!ip) return false;
    const cleanIp = ip.trim();
    return isIP(cleanIp) !== 0;
}

// How many proxies in front of the app add an address to x-forwarded-for.
// 1 = CloudFront / Amplify, or a single reverse proxy. Set TRUSTED_PROXY_HOPS if there are more.
const TRUSTED_PROXY_HOPS = Math.max(1, Math.floor(Number(process.env.TRUSTED_PROXY_HOPS)) || 1);

/**
 * Resolves the real client IP address from request headers or Request object.
 * Each proxy adds the address it saw to the END of x-forwarded-for, and everything before
 * that is whatever the visitor sent. So only the entry added by our own proxy is used, and
 * headers a visitor can set freely (x-real-ip, cf-connecting-ip) are ignored.
 */
export function extractClientIp(reqOrHeaders?: Request | Headers | { get(name: string): string | null } | null): string {
    if (!reqOrHeaders) return 'unknown';

    const getHeader = (name: string): string | null => {
        if ('headers' in reqOrHeaders && reqOrHeaders.headers && typeof (reqOrHeaders.headers as any).get === 'function') {
            return (reqOrHeaders.headers as any).get(name);
        }
        if (typeof (reqOrHeaders as any).get === 'function') {
            return (reqOrHeaders as any).get(name);
        }
        return null;
    };

    const ips = (getHeader('x-forwarded-for') || '').split(',').map(s => s.trim());
    const ip = ips[Math.max(0, ips.length - TRUSTED_PROXY_HOPS)];
    return isValidIp(ip) ? ip : 'unknown';
}

/**
 * Server component / Server Action helper to resolve the client IP from next/headers.
 */
export async function getClientIp(): Promise<string> {
    try {
        const headersList = await headers();
        return extractClientIp(headersList);
    } catch {
        return 'unknown';
    }
}

