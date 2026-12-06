'use server';

import {
    sendContactUsEmails as deliverContactUsEmails,
    sendDemoRequestEmails as deliverDemoRequestEmails,
} from '@/lib/email';
import { rateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/utils/ip';

// The Contact Us and Request Demo forms need no sign-in and email the address
// the visitor types, so without limits anyone could use them to send mail to
// strangers from this server.
const PER_IP_LIMIT = 5;                 // submissions per visitor (IP) per hour, both forms together
const PER_IP_WINDOW_MS = 60 * 60 * 1000;
const PER_RECIPIENT_LIMIT = 3;          // confirmation emails to one address per day
const PER_RECIPIENT_WINDOW_MS = 24 * 60 * 60 * 1000;

const TOO_MANY_MESSAGE = 'We have already received several requests from you. Please try again later, or email us directly.';

async function checkLimits(email: string): Promise<string | null> {
    const address = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) || address.length > 254) {
        return 'Please enter a valid email address.';
    }

    const ip = await getClientIp();
    if (!rateLimit(`public-form-ip:${ip}`, PER_IP_LIMIT, PER_IP_WINDOW_MS).allowed) {
        return TOO_MANY_MESSAGE;
    }
    if (!rateLimit(`public-form-to:${address}`, PER_RECIPIENT_LIMIT, PER_RECIPIENT_WINDOW_MS).allowed) {
        return TOO_MANY_MESSAGE;
    }
    return null;
}

export async function sendContactUsEmails(data: Parameters<typeof deliverContactUsEmails>[0]) {
    const limited = await checkLimits(data?.email);
    if (limited) return { success: false, error: limited };
    return deliverContactUsEmails(data);
}

export async function sendDemoRequestEmails(data: Parameters<typeof deliverDemoRequestEmails>[0]) {
    const limited = await checkLimits(data?.email);
    if (limited) return { success: false, error: limited };
    return deliverDemoRequestEmails(data);
}
