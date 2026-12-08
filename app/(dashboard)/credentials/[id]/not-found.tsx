import Link from 'next/link';
import { ArrowLeft, ShieldOff } from 'lucide-react';

// Shown when a credential does not exist OR the viewer is not allowed to see it.
// Both cases deliberately use the same message so the page never reveals
// whether a credential the user has no access to actually exists.
export default function CredentialNotFound() {
    return (
        <div className="max-w-lg mx-auto py-16 px-4 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                <ShieldOff className="h-7 w-7 text-gray-500 dark:text-gray-400" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Credential not available</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                This credential doesn&apos;t exist, has been deleted, or isn&apos;t within your access
                (category, environment or sharing). If you think you should have access, contact your administrator.
            </p>
            <Link
                href="/credentials"
                className="mt-6 inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
            >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to Credentials
            </Link>
        </div>
    );
}
