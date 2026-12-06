'use client';

import { useState, useTransition } from 'react';
import { deleteCredential } from '@/lib/actions/credentials';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

function getErrorMessage(error: unknown): string {
    if (!error) return 'Failed to delete credential.';
    if (typeof error === 'string') return error;
    if (typeof error === 'object' && 'message' in (error as any)) return String((error as any).message);
    return 'Failed to delete credential.';
}

export default function DeleteCredentialButton({ id, name }: { id: string; name?: string }) {
    const [isPending, startTransition] = useTransition();
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handleDelete = () => {
        setError(null);
        startTransition(async () => {
            try {
                const result: any = await deleteCredential(id);
                if (result?.success) {
                    setOpen(false);
                    router.push('/credentials');
                    router.refresh();
                } else {
                    setError(getErrorMessage(result?.error));
                }
            } catch {
                // Network failure or unexpected server error: keep the dialog open
                // so the user can retry instead of the page breaking.
                setError('We couldn’t reach the server to delete this credential. Check your connection and try again.');
            }
        });
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (isPending) return;
                setOpen(next);
                if (!next) setError(null);
            }}
        >
            <DialogTrigger asChild>
                <Button variant="destructive" size="sm">
                    <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                    Delete
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <div className="mx-auto sm:mx-0 mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-red-100 dark:bg-red-500/15">
                        <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" aria-hidden="true" />
                    </div>
                    <DialogTitle>Delete this credential?</DialogTitle>
                    <DialogDescription>
                        {name ? (
                            <>
                                <span className="font-semibold text-gray-900 dark:text-white">{name}</span> will be permanently removed, along with its stored secrets. This action cannot be undone.
                            </>
                        ) : (
                            'This credential and its stored secrets will be permanently removed. This action cannot be undone.'
                        )}
                    </DialogDescription>
                </DialogHeader>

                {error && (
                    <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                        {error}
                    </p>
                )}

                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="outline" onClick={() => setOpen(false)} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
                        {isPending ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
                                Deleting…
                            </>
                        ) : (
                            <>
                                <Trash2 className="w-4 h-4 mr-2" aria-hidden="true" />
                                Delete credential
                            </>
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
