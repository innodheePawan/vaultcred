export async function register() {
    // Only run this during the Node.js server startup, not Edge Runtime or Build steps
    if (process.env.NEXT_RUNTIME === 'nodejs' && process.env.DATABASE_URL) {
        // Bootstrap sequence started
        const { logError } = await import('@/lib/utils/logger');

        try {
            // Only report a schema mismatch. The schema is changed by reviewed migrations
            // during the build, never at server start (see DATABASE_MIGRATIONS.md).
            const { internalCheckDatabaseDrift } = await import('@/lib/actions/database');
            const driftResult = await internalCheckDatabaseDrift();

            if (driftResult.error) {

                return;
            }

            const missing = [...(driftResult.missingTables ?? []), ...(driftResult.missingColumns ?? [])];
            if (missing.length > 0) {
                console.error(`[Database] Schema is missing: ${missing.join(', ')}. Run "npx prisma migrate deploy".`);
            }

            // --- License State Evaluation (Boot-Time) ---
            try {
                const { getLicenseState } = await import('@/lib/license-enforcement');

                // Force a refresh to read the DB, decrypt, and re-verify the signature
                const licenseInfo = await getLicenseState(true);

            } catch (licenseError) {
                logError('startup.license', licenseError);

            }

        } catch (error) {
            logError('startup', error);

        }
    }
}
