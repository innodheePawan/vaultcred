import Link from "next/link";

export const metadata = { title: "Page Not Found" };

export default function NotFound() {
    return (
        <main className="min-h-screen flex flex-col items-center justify-center gap-4 px-6 text-center bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-white">
            <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
            <p className="text-slate-600 dark:text-slate-400">
                This page doesn&apos;t exist or has moved.
            </p>
            <div className="flex gap-6 text-sm font-medium">
                <Link href="/" className="text-blue-600 dark:text-blue-400 hover:underline">Go to the home page</Link>
                <Link href="/login" className="text-blue-600 dark:text-blue-400 hover:underline">Sign in</Link>
            </div>
        </main>
    );
}
