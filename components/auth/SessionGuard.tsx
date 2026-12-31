'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';

// The dashboard layout isn't re-run when moving between pages, so without this a user
// whose session has ended (password changed, account disabled) would see empty pages
// instead of the sign-in page. It also checks again when the session changes in another tab
// (signed out or timed out there), so an open credential doesn't stay on screen here.
export default function SessionGuard() {
    const pathname = usePathname();
    const { status } = useSession();

    useEffect(() => {
        fetch('/api/auth/session')
            .then(async (res) => {
                // Only act on a clear answer; a network or server error must not sign anyone out
                if (!res.ok) return;
                const session = await res.json();
                if (!session || session.user?.isActive === false) {
                    await signOut({ callbackUrl: '/login?reason=session_ended' });
                }
            })
            .catch(() => {});
    }, [pathname, status]);

    return null;
}
