import { auth } from '@/lib/auth';
import { getLicenseState, getPublicLicenseState } from '@/lib/license-enforcement';
import { redirect } from 'next/navigation';

export default async function ActivationLayout({ children }: { children: React.ReactNode }) {
    // Signed-in users get a fresh read, like the dashboard layout: a stale cache here could cause a
    // redirect loop. Everyone else gets the remembered state, so a flood of visits stays cheap.
    const session = await auth();
    const state = session?.user ? (await getLicenseState(true)).state : await getPublicLicenseState();

    // Only allow activation page if system is truly UNACTIVATED or COMPROMISED
    // LOCKED systems have a license, but it's expired. They shouldn't activate a new one, they should renew (which might use the same API, but standard users shouldn't access the activation page).
    // Actually, SUPERUSER renewing via activation is allowed in LOCKED state?
    // Let's block if VALID or GRACE.
    if (state === 'VALID' || state === 'GRACE') {
        redirect('/login');
    }

    return <>{children}</>;
}
