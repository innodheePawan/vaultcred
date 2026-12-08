'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';

// The dashboard layout isn't re-run when moving between pages, so without this a user
// whose session has ended (password changed, account disabled) would see empty pages
// instead of the sign-in page.
export default function SessionGuard() {
    const pathname = usePathname();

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
    }, [pathname]);

    return null;
}
