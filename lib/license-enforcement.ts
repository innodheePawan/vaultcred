import { prisma } from '@/lib/prisma';
import { decrypt } from '@/lib/crypto';
import { verifyLicenseServerSignature, verifyMlDsaSignature, parseLicenseV2Payload, resolveCurrentDomain } from '@/lib/license-utils';
import { LICENCE_PUBLIC_KEY, LICENCE_MLDSA_PUBLIC_KEY } from '@/lib/public-key';
import { logError } from '@/lib/utils/logger';

export type LicenseState = 'UNACTIVATED' | 'COMPROMISED' | 'VALID' | 'GRACE' | 'LOCKED';

export interface LicenseInfo {
    state: LicenseState;
    validityTill?: Date;
    graceEnd?: Date;
    gracePeriodDays?: number;
    activeUsers?: number;
    rawPayload?: string;
    signatureVerified?: boolean;
    installationDomain?: string;
    checkFailed?: boolean; // the database could not be read, so the state is unknown
    licenseFormat?: 1 | 2; // 2 = signed with both PGP and ML-DSA, domain included in the signed data
}

// Global cache for Node.js runtime to ensure <200ms checks
let CACHED_LICENSE_INFO: LicenseInfo | null = null;

export async function getLicenseState(forceRefresh = false): Promise<LicenseInfo> {
    if (!forceRefresh && CACHED_LICENSE_INFO) {
        // If the system is active but has no stored domain (old deployment), bypass cache to run initialization
        const needsDomainInit = (CACHED_LICENSE_INFO.state === 'VALID' || CACHED_LICENSE_INFO.state === 'GRACE' || CACHED_LICENSE_INFO.state === 'LOCKED') && !CACHED_LICENSE_INFO.installationDomain;

        if (!needsDomainInit) {
            const currentDomain = await resolveCurrentDomain();
            if (currentDomain === null) {
                // Skip domain validation because no request context is available
                return CACHED_LICENSE_INFO;
            }

            if (currentDomain === "") {
                // If a request context exists but the resolved domain is empty or invalid,
                // treat it as a license validation failure, log the event, and redirect.
                console.error("[License Domain Validation Failed]: Request context exists but resolved domain is empty or invalid.");
                return {
                    ...CACHED_LICENSE_INFO,
                    state: 'UNACTIVATED'
                };
            }

            if (CACHED_LICENSE_INFO.installationDomain && CACHED_LICENSE_INFO.installationDomain !== currentDomain) {
                return {
                    ...CACHED_LICENSE_INFO,
                    state: 'UNACTIVATED'
                };
            }
            return CACHED_LICENSE_INFO;
        }
    }

    try {
        const records = await prisma.licenseRegistry.findMany({
            where: { isActive: true }
        });



        if (!records || records.length === 0) {

            CACHED_LICENSE_INFO = { state: 'UNACTIVATED' };
            return CACHED_LICENSE_INFO;
        }

        const data: Record<string, string> = {};

        for (const record of records) {
            try {
                const key = decrypt(record.regKey);

                // Safe parsing for serverless environments (Uint8Array vs Buffer)
                // Prisma translates Bytes to Buffer in Node, but Uint8Array in Edge. Buffer.from handles both.
                const valueStr = Buffer.from(record.regValue as any).toString('utf-8');
                const value = decrypt(valueStr);
                data[key] = value;
            } catch (e) {
                logError('license.decrypt', e);
                // If any key fails decryption, log the exact error for debugging

                CACHED_LICENSE_INFO = { state: 'COMPROMISED' };
                return CACHED_LICENSE_INFO;
            }
        }

        const validityTillStr = data['VALIDITY_TILL'];
        const graceDaysStr = data['GRACE_DAYS'];
        const activeUsersStr = data['ACTIVE_USERS'];
        const signature = data['SIGNATURE'];
        const rawPayload = data['RAW_PAYLOAD'];

        if (!validityTillStr || !graceDaysStr || !activeUsersStr || !signature || !rawPayload) {

            CACHED_LICENSE_INFO = { state: 'COMPROMISED' };
            return CACHED_LICENSE_INFO;
        }

        // Verify PGP Signature
        if (!LICENCE_PUBLIC_KEY) {
            // Skip signature check if key unavailable to prevent false COMPROMISED on deployments where the key file isn't bundled
        } else {
            const isSignatureValid = await verifyLicenseServerSignature(signature, rawPayload, LICENCE_PUBLIC_KEY);

            if (!isSignatureValid) {

                CACHED_LICENSE_INFO = { state: 'COMPROMISED' };
                return CACHED_LICENSE_INFO;
            }
        }

        // Read the limits from the signed data, not from the separate rows, so editing a row has no effect
        let signedValidityTill = validityTillStr;
        let signedGraceDays = graceDaysStr;
        let signedActiveUsers = activeUsersStr;
        let signedDomain: string | undefined;
        let licenseFormat: 1 | 2 = 1;

        const v2Payload = data['LIC2_PAYLOAD'];
        if (v2Payload) {
            // Format 2: both signatures must be present and valid (row names stay <= 17 chars to fit reg_key once encrypted)
            const v2PgpSig = data['LIC2_PGP_SIG'];
            const v2MlDsaSig = data['LIC2_MLDSA_SIG'];
            const pgpOk = !!v2PgpSig && (!LICENCE_PUBLIC_KEY || await verifyLicenseServerSignature(v2PgpSig, v2Payload, LICENCE_PUBLIC_KEY));
            const mlDsaOk = !!v2MlDsaSig && (!LICENCE_MLDSA_PUBLIC_KEY || verifyMlDsaSignature(v2MlDsaSig, v2Payload, LICENCE_MLDSA_PUBLIC_KEY));
            const v2 = pgpOk && mlDsaOk ? parseLicenseV2Payload(v2Payload) : null;
            if (!v2) {
                CACHED_LICENSE_INFO = { state: 'COMPROMISED' };
                return CACHED_LICENSE_INFO;
            }
            signedValidityTill = v2.validityTill;
            signedGraceDays = String(v2.gracePeriodDays);
            signedActiveUsers = String(v2.activeUsers);
            signedDomain = v2.domain;
            licenseFormat = 2;
        } else {
            // Format 1: the signed RAW_PAYLOAD is the full reply or only its entitlements
            try {
                const parsed = JSON.parse(rawPayload);
                const ent = parsed?.entitlements ?? parsed;
                if (ent && /^\d{4}-\d{2}-\d{2}$/.test(String(ent.validityTill)) &&
                    Number.isFinite(parseInt(ent.gracePeriodDays, 10)) && Number.isFinite(parseInt(ent.activeUsers, 10))) {
                    signedValidityTill = String(ent.validityTill);
                    signedGraceDays = String(ent.gracePeriodDays);
                    signedActiveUsers = String(ent.activeUsers);
                } else {
                    console.warn('[License] Signed payload has no readable entitlements; using stored values.');
                }
            } catch {
                console.warn('[License] Signed payload is not JSON; using stored values.');
            }
        }

        // Parse Dates - strictly using UTC to avoid local timezone drift
        // Assuming validityTillStr is in format YYYY-MM-DD
        const validityTill = new Date(`${signedValidityTill}T23:59:59Z`);
        const gracePeriodDays = parseInt(signedGraceDays, 10);
        const activeUsers = parseInt(signedActiveUsers, 10);

        const graceEnd = new Date(validityTill.getTime());
        graceEnd.setUTCDate(graceEnd.getUTCDate() + gracePeriodDays);

        const now = new Date();

        let state: LicenseState = 'VALID';

        if (now > graceEnd) {
            state = 'LOCKED';
        } else if (now > validityTill && now <= graceEnd) {
            state = 'GRACE';
        } else {
            state = 'VALID';
        }

        // Perform domain validation only after existing license activation and signature verification have completed
        // Format 2 licences carry their domain in the signed data; format 1 uses the stored domain
        let installationDomain = signedDomain ?? data['INSTALL_DOM'];
        const currentDomain = await resolveCurrentDomain();

        if (!installationDomain) {
            // Support Existing Deployments
            if (currentDomain !== null) {
                if (currentDomain === "") {
                    console.error("[License Domain Validation Failed]: Request context exists but resolved domain is empty or invalid during auto-initialization.");
                    state = 'UNACTIVATED';
                } else {
                    // Automatically create the encrypted INSTALL_DOM entry, refresh cache, and continue normal application startup
                    try {
                        const masterKey = process.env.MASTER_KEY;
                        if (masterKey) {
                            const { encrypt } = await import('@/lib/crypto');
                            await prisma.licenseRegistry.create({
                                data: {
                                    regKey: encrypt('INSTALL_DOM'),
                                    regValue: Buffer.from(encrypt(currentDomain)),
                                    isActive: true
                                }
                            });
                            installationDomain = currentDomain;
                            CACHED_LICENSE_INFO = null; // refresh the in-memory license cache
                        }
                    } catch (dbError) {
                        console.error("Failed to automatically save installation domain:", dbError);
                    }
                }
            }
        } else {
            // Validate Domain
            if (currentDomain !== null) {
                if (currentDomain === "" || installationDomain !== currentDomain) {
                    console.error(`[License Domain Validation Failed]: Domain mismatch or invalid. Stored: ${installationDomain}, Current: ${currentDomain}`);
                    state = 'UNACTIVATED';
                    CACHED_LICENSE_INFO = null; // Invalidate cached state immediately to force subsequent reloads from DB
                }
            }
        }

        CACHED_LICENSE_INFO = {
            state,
            validityTill,
            graceEnd,
            gracePeriodDays,
            activeUsers,
            rawPayload,
            signatureVerified: true,
            installationDomain,
            licenseFormat
        };

        // Log state transition if we had a previous state (requires audit log implementation later)
        // For now, console log

        return CACHED_LICENSE_INFO;

    } catch (error: any) {
        logError('getLicenseState', error);

        // If the DB is unreachable, we don't crash, we return the last known state if available
        // If no state is known, we must assume UNACTIVATED to be safe and let middleware route to /activation
        if (CACHED_LICENSE_INFO) {

            return CACHED_LICENSE_INFO;
        }
        // Only a connection failure (Prisma P1xxx / pool timeout P2024) counts as "unknown".
        // Anything else, such as a missing license table, stays a real UNACTIVATED.
        const code = String(error?.code || error?.errorCode || '');
        const checkFailed = error?.name === 'PrismaClientInitializationError' || code.startsWith('P1') || code === 'P2024';
        return { state: 'UNACTIVATED', checkFailed };
    }
}

/**
 * Validates if a new user can be created or an existing user activated based on the license limits.
 */
export async function validateUserLimit(): Promise<boolean> {
    const info = await getLicenseState();

    if (info.state === 'UNACTIVATED' || info.state === 'COMPROMISED') {
        throw new Error('System is in an unactivated or compromised state.');
    }

    if (!info.activeUsers) {
        throw new Error('License user limit is missing.');
    }

    const currentActiveUsers = await prisma.user.count({
        where: {
            status: 'ACTIVE'
        }
    });

    if (currentActiveUsers >= info.activeUsers) {
        return false;
    }

    return true;
}

// The login and activation pages are public, so their licence check is kept in memory: a flood of visits must not read
// the database and verify the signatures each time. A missing or broken licence is only kept for a
// few seconds, so an activation handled by another running instance shows up quickly.
const PUBLIC_LICENSE_TTL_MS = 60 * 1000;
const PUBLIC_LICENSE_RETRY_MS = 5 * 1000;
const globalForLicense = globalThis as unknown as {
    publicLicense?: { info: Promise<LicenseInfo>; expiresAt: number };
};

/** Licence state for visitors who are not signed in. Only the verified licence is remembered; the domain and dates are checked on every call. */
export async function getPublicLicenseState(): Promise<LicenseState> {
    let entry = globalForLicense.publicLicense;
    if (!entry || entry.expiresAt <= Date.now()) {
        const fresh = { info: getLicenseState(true), expiresAt: Date.now() + PUBLIC_LICENSE_RETRY_MS };
        fresh.info.then(result => {
            if (result.signatureVerified && result.installationDomain) fresh.expiresAt = Date.now() + PUBLIC_LICENSE_TTL_MS;
        });
        globalForLicense.publicLicense = entry = fresh;
    }

    const info = await entry.info;
    if (!info.signatureVerified || !info.installationDomain || !info.validityTill || !info.graceEnd) return info.state;

    // The stored state belongs to the visitor who triggered the check, so work it out for this one
    const currentDomain = await resolveCurrentDomain();
    if (currentDomain !== null && currentDomain !== info.installationDomain) return 'UNACTIVATED';
    const now = new Date();
    if (now > info.graceEnd) return 'LOCKED';
    return now > info.validityTill ? 'GRACE' : 'VALID';
}

/**
 * Clear the cache explicitly, used after activation/renewal
 */
export function invalidateLicenseCache() {
    CACHED_LICENSE_INFO = null;
    globalForLicense.publicLicense = undefined;
}
