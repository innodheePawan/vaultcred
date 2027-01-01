import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logError } from '@/lib/utils/logger';

export const dynamic = 'force-dynamic';

const DB_TIMEOUT_MS = 5000;

// The result is reused for a few seconds, so flooding this public address can't flood the database
const RESULT_TTL_MS = 10 * 1000;
let lastCheck: { error: Promise<any>; expiresAt: number } | undefined;

/** Resolves to null when the database answers, otherwise to the error. */
async function checkDatabase(): Promise<any> {
    let timer: NodeJS.Timeout | undefined;
    try {
        await Promise.race([
            prisma.$queryRaw`SELECT 1`,
            new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error('Database did not answer in time')), DB_TIMEOUT_MS);
            }),
        ]);
        return null;
    } catch (error) {
        logError('health.database', error);
        return error;
    } finally {
        clearTimeout(timer);
    }
}

export async function GET() {
    // Only expose detailed status in development
    const isDev = process.env.NODE_ENV === 'development';

    const status: Record<string, any> = {
        status: 'ok',
        timestamp: new Date().toISOString(),
    };

    if (isDev) {
        status.nodeEnv = process.env.NODE_ENV;
        status.dbUrlDefined = !!process.env.DATABASE_URL;
        status.nextAuthUrlDefined = !!process.env.NEXTAUTH_URL;
        status.nextPublicAppUrlDefined = !!process.env.NEXT_PUBLIC_APP_URL;
        status.dbConnection = 'SUCCESS';
    }

    if (!lastCheck || lastCheck.expiresAt <= Date.now()) {
        lastCheck = { error: checkDatabase(), expiresAt: Date.now() + RESULT_TTL_MS };
    }
    const error = await lastCheck.error;
    if (error) {
        status.status = 'error';
        if (isDev) status.dbConnection = `FAILED: ${error.message}`;
    }

    return NextResponse.json(status, { status: status.status === 'ok' ? 200 : 503 });
}
