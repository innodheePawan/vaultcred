import { NextRequest, NextResponse } from 'next/server';
import { getLicenseState, invalidateLicenseCache } from '@/lib/license-enforcement';
import { logError } from '@/lib/utils/logger';
import { auth } from '@/lib/auth';
import { getSafeUserContext, canAccess } from '@/lib/iam/permissions';

// Force Node.js runtime so we can access the global cache
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
    try {
        // Shows the licensed user count and can force a full licence check, so not for the public
        const session = await auth();
        if (!session?.user?.id || !canAccess(await getSafeUserContext(session.user.id), 'FEATURE:SETTINGS', 'VIEW')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const forceRefresh = req.nextUrl.searchParams.get('refresh') === 'true';
        if (forceRefresh) {
            invalidateLicenseCache();
        }
        const info = await getLicenseState(forceRefresh);
        return NextResponse.json({
            state: info.state,
            activeUsers: info.activeUsers,
        });
    } catch (e) {
        logError('licenseState', e);
        // If the engine fails completely, default to UNACTIVATED
        return NextResponse.json({ state: 'UNACTIVATED' });
    }
}
