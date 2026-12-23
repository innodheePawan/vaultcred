import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getSsoSettingsForAdmin } from '@/lib/actions/sso';
import SsoSettingsForm from '@/components/admin/settings/SsoSettingsForm';

export const dynamic = 'force-dynamic';

export default async function SsoSettingsPage() {
    const session = await auth();
    if (!session?.user) redirect('/login');

    // Returns null unless the signed-in user is an active SUPER_ADMIN (checked against the database)
    const settings = await getSsoSettingsForAdmin();
    if (!settings) redirect('/settings/configuration');

    return <SsoSettingsForm initialSettings={settings} />;
}
