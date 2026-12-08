'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

// Catches unexpected server/render errors inside the dashboard (e.g. the
// database is briefly unreachable) so the user sees a recoverable message
// instead of a blank or broken page. Error details are never shown to the
// user; only the opaque digest is, for support to match against server logs.
export default function DashboardError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        console.error('[Dashboard] Unhandled error', error?.digest ?? '');
    }, [error]);

    return (
        <div className="max-w-lg mx-auto py-16 px-4 text-center">
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/15">
                <AlertTriangle className="h-7 w-7 text-red-600 dark:text-red-400" aria-hidden="true" />
            </div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">Something went wrong</h1>
            <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                We couldn&apos;t load this page right now. Your data is safe. Please try again in a moment.
            </p>
            {error?.digest && (
                <p className="mt-3 text-xs text-gray-400 dark:text-gray-500">Reference: <span className="font-mono">{error.digest}</span></p>
            )}
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={() => reset()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
                >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Try again
                </button>
                <Link
                    href="/dashboard"
                    className="inline-flex items-center rounded-md border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                    Go to Dashboard
                </Link>
            </div>
        </div>
    );
}
