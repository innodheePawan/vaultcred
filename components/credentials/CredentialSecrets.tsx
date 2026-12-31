'use client';

import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Copy, Check, Download, ChevronRight, Pencil, Trash2, Shield, Key, Lock, Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { revealCredentialSecret } from '@/lib/actions/credentials';

// Value the server substitutes for secrets when the viewer only has VIEW_MASKED access.
const MASKED_VALUE = '••••••••';
const isMasked = (value: unknown) => value === MASKED_VALUE;

// Shown secrets are hidden again after this long.
const AUTO_HIDE_MS = 60000;
const DOTS = '••••••••••••••••';

const MaskedValue = ({ compact = false }: { compact?: boolean }) => (
    <div className={`flex items-center gap-2 w-full rounded-md border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 ${compact ? 'px-3 py-2.5 text-xs' : 'px-3 py-2 text-sm'}`}>
        <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Hidden by your access level</span>
    </div>
);

// Secrets are not part of the page: `data` only holds a placeholder for them. Each Show, Copy or
// Download asks the server, which checks the session and access again and records it.
export default function CredentialSecrets({ credentialId, type, data }: { credentialId: string, type: string, data: any }) {
    const [shown, setShown] = useState<Record<string, string>>({}); // Real values of the secrets on screen
    const [copied, setCopied] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const hideTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

    useEffect(() => {
        const timers = hideTimers.current;
        return () => Object.values(timers).forEach(clearTimeout);
    }, []);

    const fetchSecret = async (fieldKey: string, purpose: 'SHOW' | 'COPY' | 'DOWNLOAD'): Promise<string> => {
        const paramIndex = fieldKey.startsWith('custom_param_') ? Number(fieldKey.slice('custom_param_'.length)) : undefined;
        const field = paramIndex === undefined ? fieldKey : 'customParameters';
        const result = await revealCredentialSecret(credentialId, field, purpose, paramIndex).catch(() => undefined);
        if (result?.value) return result.value;

        // null means the session has ended; undefined means the server couldn't be reached
        const session = await fetch('/api/auth/session').then(res => res.ok ? res.json() : undefined).catch(() => undefined);
        if (session === null) window.location.href = '/login?reason=session_ended';
        throw new Error(result?.error || "Couldn't get this secret. Check your connection and try again.");
    };

    const hide = (fieldKey: string) => {
        clearTimeout(hideTimers.current[fieldKey]);
        setShown(({ [fieldKey]: _hidden, ...rest }) => rest);
    };

    const toggleVisibility = async (fieldKey: string) => {
        if (fieldKey in shown) return hide(fieldKey);
        setError(null);
        try {
            const value = await fetchSecret(fieldKey, 'SHOW');
            setShown(prev => ({ ...prev, [fieldKey]: value }));
            clearTimeout(hideTimers.current[fieldKey]);
            hideTimers.current[fieldKey] = setTimeout(() => hide(fieldKey), AUTO_HIDE_MS);
        } catch (err) {
            setError((err as Error).message);
        }
    };

    const copyToClipboard = async (text: string, label: string) => {
        try {
            await navigator.clipboard.writeText(text);
            markCopied(label);
        } catch (err) {
            // Failed to copy
        }
    };

    const copySecret = async (fieldKey: string) => {
        setError(null);
        // Checked first, so the log never records a copy the browser can't make
        if (!navigator.clipboard) {
            setError('Copying needs a secure (https) address. Use Show instead.');
            return;
        }
        let failure: Error | null = null;
        try {
            // The clipboard is given a promise: Safari refuses to copy once the click is over
            const text = fetchSecret(fieldKey, 'COPY').then(
                value => new Blob([value], { type: 'text/plain' }),
                err => { failure = err; throw err; }
            );
            await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
            markCopied(fieldKey);
        } catch (err) {
            setError((failure as Error | null)?.message || "The browser didn't allow copying. Try again.");
        }
    };

    const markCopied = (label: string) => {
        setCopied(label);
        setTimeout(() => setCopied(null), 2000);
    };

    const downloadSecret = async (fieldKey: string, filename: string) => {
        setError(null);
        try {
            downloadFile(await fetchSecret(fieldKey, 'DOWNLOAD'), filename);
        } catch (err) {
            setError((err as Error).message);
        }
    };

    const downloadFile = (content: string, filename: string) => {
        if (!content || isMasked(content)) return;
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Custom Styled Field to match input-box-style fields with copy/eye icons
    const StyledField = ({ label, value, isSecret = false, fieldKey }: { label: string, value: string, isSecret?: boolean, fieldKey: string }) => {
        if (!value) return null;
        const isVisible = !isSecret || fieldKey in shown;
        const displayValue = isSecret ? shown[fieldKey] ?? DOTS : value;

        if (isMasked(value)) {
            return (
                <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">{label}</label>
                    <MaskedValue compact />
                </div>
            );
        }

        return (
            <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">{label}</label>
                <div className="relative flex items-center">
                    <input
                        type="text"
                        value={displayValue}
                        readOnly
                        className="block w-full bg-slate-50 border border-slate-200 text-slate-900 dark:bg-slate-950/40 dark:border-slate-800 dark:text-gray-200 rounded-lg px-3 py-2.5 text-xs font-mono select-all pr-20"
                    />
                    <div className="absolute right-1.5 flex items-center gap-1">
                        {isSecret && (
                            <Button 
                                type="button" 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => toggleVisibility(fieldKey)} 
                                aria-label={isVisible ? `Hide ${label}` : `Show ${label}`}
                                aria-pressed={isVisible}
                                className="h-8 w-8 p-0 hover:bg-slate-200 text-slate-500 hover:text-slate-900 dark:hover:bg-slate-800/50 dark:text-gray-400 dark:hover:text-gray-200"
                            >
                                {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </Button>
                        )}
                        <Button 
                            type="button" 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => isSecret ? copySecret(fieldKey) : copyToClipboard(value, fieldKey)} 
                            aria-label={copied === fieldKey ? `${label} copied` : `Copy ${label}`}
                            title={copied === fieldKey ? 'Copied' : 'Copy'}
                            className="h-8 w-8 p-0 hover:bg-slate-200 text-slate-500 hover:text-slate-900 dark:hover:bg-slate-800/50 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                            {copied === fieldKey ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-4 w-4" />}
                        </Button>
                    </div>
                </div>
            </div>
        );
    };

    const Field = ({ label, value, isSecret = false, fieldKey, isMultiline = false }: any) => {
        if (!value) return null;

        const isVisible = !isSecret || fieldKey in shown;
        const displayValue = isSecret ? shown[fieldKey] ?? DOTS : value;

        if (isMasked(value)) {
            return (
                <div className="mb-4">
                    {label && <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">{label}</label>}
                    <MaskedValue />
                </div>
            );
        }

        return (
            <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">{label}</label>
                <div className="relative">
                    {isMultiline ? (
                        <div className={`block w-full rounded-md border border-slate-200 dark:border-gray-600 px-3 py-2 text-sm bg-slate-50 dark:bg-gray-900 text-slate-900 dark:text-gray-200 font-mono whitespace-pre-wrap break-all ${!isVisible ? 'h-10 truncate' : ''}`}>
                            {displayValue}
                        </div>
                    ) : (
                        <div className={`block w-full rounded-md border border-slate-200 dark:border-gray-600 px-3 py-2 text-sm bg-slate-50 dark:bg-gray-900 text-slate-900 dark:text-gray-200 font-mono break-all ${!isVisible ? 'truncate' : ''}`}>
                            {displayValue}
                        </div>
                    )}

                    <div className="absolute top-1 right-1 flex items-center">
                        {isSecret && (
                            <Button type="button" variant="ghost" size="sm" onClick={() => toggleVisibility(fieldKey)} aria-pressed={isVisible} title={isVisible ? 'Hide' : 'Show'} className="h-7 w-7 p-0 mr-1 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-gray-200">
                                {isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                <span className="sr-only">{isVisible ? 'Hide' : 'Show'}</span>
                            </Button>
                        )}
                        <Button type="button" variant="ghost" size="sm" onClick={() => isSecret ? copySecret(fieldKey) : copyToClipboard(value, fieldKey)} title={copied === fieldKey ? 'Copied' : 'Copy'} className="h-7 w-7 p-0 text-slate-500 hover:text-slate-900 dark:text-gray-400 dark:hover:text-gray-200">
                            {copied === fieldKey ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
                            <span className="sr-only">{copied === fieldKey ? 'Copied' : 'Copy'}</span>
                        </Button>
                    </div>
                </div>
            </div>
        );
    };

    if (!data) return <div className="text-slate-500 dark:text-gray-500 italic">No details available.</div>;

    const navigateToEdit = () => {
        if (typeof window !== 'undefined') {
            window.location.href = window.location.pathname + '/edit';
        }
    };

    const hasMaskedValues = Object.values(data).some(isMasked);

    return (
        <div className="space-y-6">
            <span className="sr-only" role="status" aria-live="polite">{copied ? 'Copied to clipboard' : ''}</span>
            {hasMaskedValues && (
                <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                    <Shield className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <p>You have <span className="font-semibold">masked view</span> access to this credential. Secret values are hidden; ask an administrator if you need them revealed.</p>
                </div>
            )}
            {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">{error}</div>
            )}
            {/* PASSWORD TYPE */}
            {type === 'PASSWORD' && (
                <>
                    <Field label="Username" value={data.username} fieldKey="username" />
                    <Field label="Password" value={data.password} isSecret fieldKey="password" />
                    <div className="grid grid-cols-2 gap-4">
                        <Field label="Host" value={data.host} fieldKey="host" />
                        <Field label="Port" value={data.port} fieldKey="port" />
                    </div>
                </>
            )}

            {/* API / OAUTH TYPE */}
            {type === 'API_OAUTH' && (
                <div className="space-y-4">
                    {/* Inner Content Card Header */}
                    <div className="bg-slate-50/70 dark:bg-slate-900/80 rounded-xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs">
                        <div className="flex items-center justify-between gap-3 mb-6">
                            <div className="flex items-center gap-3">
                                <div className="p-2.5 bg-indigo-50 text-indigo-600 border border-indigo-100 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20 rounded-lg">
                                    <Key className="h-5 w-5" />
                                </div>
                                <h3 className="text-base font-bold text-slate-900 dark:text-white">OAuth 2.0 Client Credentials</h3>
                            </div>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/60 uppercase tracking-wider">
                                ACTIVE
                            </span>
                        </div>

                        {/* Fields Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
                            <StyledField label="Client ID" value={data.clientId} fieldKey="clientId" />
                            <StyledField label="Client Secret" value={data.clientSecret} isSecret fieldKey="clientSecret" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <StyledField label="Token Endpoint" value={data.tokenEndpoint} fieldKey="tokenEndpoint" />
                            <StyledField label="Scope" value={data.scope || data.scopes} fieldKey="scope" />
                        </div>
                    </div>

                    {/* Accordion 1: Advanced OAuth Configuration */}
                    <details className="group border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-950/20">
                        <summary className="flex items-center justify-between px-5 py-4 cursor-pointer select-none hover:bg-slate-100/50 dark:hover:bg-slate-900/25 transition-colors list-none [&::-webkit-details-marker]:hidden">
                            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-gray-200">
                                <ChevronRight className="h-4 w-4 text-slate-400 dark:text-gray-400 group-open:rotate-90 transition-transform" />
                                Advanced OAuth Configuration
                            </div>
                        </summary>
                        <div className="px-5 pb-5 pt-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Grant Type */}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Grant Type</label>
                                    <input
                                        type="text"
                                        value={data.grantType?.toLowerCase() === 'client_credentials' || !data.grantType ? 'Client Credentials' : data.grantType}
                                        readOnly
                                        disabled
                                        className="block w-full bg-slate-100/80 border border-slate-200 text-slate-600 dark:bg-slate-950/20 dark:border-slate-800/80 dark:text-gray-500 rounded-lg px-3 py-2.5 text-xs font-mono select-none cursor-not-allowed"
                                    />
                                </div>

                                {/* Grant Transmission */}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Grant Transmission</label>
                                    <div className="relative">
                                        <select disabled className="block w-full bg-slate-100/80 border border-slate-200 text-slate-600 dark:bg-slate-950/40 dark:border-slate-800 dark:text-gray-400 rounded-lg px-3 py-2.5 text-xs appearance-none font-mono">
                                            <option>{data.grantTypeTransmission?.toLowerCase() === 'url' ? 'URL Query Parameter' : 'Request Body (Recommended)'}</option>
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400 dark:text-gray-500">
                                            <ChevronRight className="h-3 w-3 rotate-90" />
                                        </div>
                                    </div>
                                </div>

                                {/* Client Authentication */}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">Client Authentication</label>
                                    <div className="relative">
                                        <select disabled className="block w-full bg-slate-100/80 border border-slate-200 text-slate-600 dark:bg-slate-950/40 dark:border-slate-800 dark:text-gray-400 rounded-lg px-3 py-2.5 text-xs appearance-none font-mono">
                                            <option>{data.clientAuthentication?.toLowerCase() === 'body' ? 'Request Body Payload' : 'HTTP Basic Auth Header (Recommended)'}</option>
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400 dark:text-gray-500">
                                            <ChevronRight className="h-3 w-3 rotate-90" />
                                        </div>
                                    </div>
                                </div>

                                {/* HTTP Content-Type */}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">HTTP Content-Type</label>
                                    <div className="relative">
                                        <select disabled className="block w-full bg-slate-100/80 border border-slate-200 text-slate-600 dark:bg-slate-950/40 dark:border-slate-800 dark:text-gray-400 rounded-lg px-3 py-2.5 text-xs appearance-none font-mono">
                                            <option>{data.contentType?.toLowerCase() === 'application_json' ? 'application/json' : 'application/x-www-form-urlencoded'}</option>
                                        </select>
                                        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-400 dark:text-gray-500">
                                            <ChevronRight className="h-3 w-3 rotate-90" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Resource & Audience Fields */}
                            {(data.resource || data.audience) && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <StyledField label="Resource" value={data.resource} fieldKey="resource" />
                                    <StyledField label="Audience Claim" value={data.audience} fieldKey="audience" />
                                </div>
                            )}
                        </div>
                    </details>

                    {/* Accordion 2: Custom Parameters */}
                    <details className="group border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-950/20">
                        <summary className="flex items-center justify-between px-5 py-4 cursor-pointer select-none hover:bg-slate-100/50 dark:hover:bg-slate-900/25 transition-colors list-none [&::-webkit-details-marker]:hidden">
                            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-gray-200">
                                <ChevronRight className="h-4 w-4 text-slate-400 dark:text-gray-400 group-open:rotate-90 transition-transform" />
                                Custom Parameters {Array.isArray(data.customParameters) && `(${data.customParameters.length})`}
                            </div>
                        </summary>
                        <div className="px-5 pb-5 pt-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10">
                            {(!Array.isArray(data.customParameters) || data.customParameters.length === 0) ? (
                                <div className="text-center py-4 text-xs text-slate-500 dark:text-gray-500 italic">No custom parameters configured.</div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-xs text-left text-slate-800 dark:text-gray-300">
                                        <thead className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-gray-500 border-b border-slate-200 dark:border-slate-800">
                                            <tr>
                                                <th className="py-2.5 px-3">Name</th>
                                                <th className="py-2.5 px-3">Value</th>
                                                <th className="py-2.5 px-3">Location</th>
                                                <th className="py-2.5 px-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                                            {data.customParameters.map((param: any, idx: number) => {
                                                const copyKey = `custom_param_${idx}`;
                                                const isParamVisible = copyKey in shown;
                                                return (
                                                    <tr key={idx} className="hover:bg-slate-100/50 dark:hover:bg-slate-900/20 font-mono">
                                                        <td className="py-3 px-3 text-slate-900 dark:text-gray-200 font-semibold">{param.name}</td>
                                                        <td className="py-3 px-3">
                                                            <span className="break-all">
                                                                {isParamVisible ? shown[copyKey] : DOTS}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-3">
                                                            <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${
                                                                param.location === 'URL' 
                                                                    ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900/40' 
                                                                    : (param.location === 'HEADER' 
                                                                        ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-400 dark:border-blue-900/40' 
                                                                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40')
                                                            }`}>
                                                                {param.location === 'URL' ? 'URL Query' : (param.location === 'HEADER' ? 'HTTP Header' : 'Request Body')}
                                                            </span>
                                                        </td>
                                                        <td className="py-3 px-3 text-right">
                                                            <div className="flex items-center justify-end gap-2">
                                                                {/* Reveal Eye Icon */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => toggleVisibility(copyKey)}
                                                                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-gray-200 transition-colors"
                                                                >
                                                                    {isParamVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                                                </button>
                                                                {/* Copy Icon */}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => copySecret(copyKey)}
                                                                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-gray-200 transition-colors"
                                                                >
                                                                    {copied === copyKey ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                                                                </button>
                                                                {/* Edit Icon */}
                                                                <button
                                                                    type="button"
                                                                    onClick={navigateToEdit}
                                                                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-gray-400 hover:text-slate-900 dark:hover:text-gray-200 transition-colors"
                                                                >
                                                                    <Pencil className="h-3.5 w-3.5" />
                                                                </button>
                                                                {/* Delete Icon */}
                                                                <button
                                                                    type="button"
                                                                    onClick={navigateToEdit}
                                                                    className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-colors"
                                                                >
                                                                    <Trash2 className="h-3.5 w-3.5" />
                                                                </button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Add parameter link */}
                            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80">
                                <button
                                    type="button"
                                    onClick={navigateToEdit}
                                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                                >
                                    + Add Parameter
                                </button>
                            </div>
                        </div>
                    </details>

                    {/* Accordion 3: Legacy Configuration (Optional fallback fields) */}
                    {(data.apiKey || data.authEndpoint) && (
                        <details className="group border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-950/20">
                            <summary className="flex items-center justify-between px-5 py-4 cursor-pointer select-none hover:bg-slate-100/50 dark:hover:bg-slate-900/25 transition-colors list-none [&::-webkit-details-marker]:hidden">
                                <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-gray-200">
                                    <ChevronRight className="h-4 w-4 text-slate-400 dark:text-gray-400 group-open:rotate-90 transition-transform" />
                                    Legacy Configuration
                                </div>
                            </summary>
                            <div className="px-5 pb-5 pt-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 space-y-4">
                                {data.authEndpoint && (
                                    <StyledField label="Authorization Endpoint (Legacy)" value={data.authEndpoint} fieldKey="authEndpoint" />
                                )}
                                {data.apiKey && (
                                    <StyledField label="Standalone API Key / Fallback" value={data.apiKey} isSecret fieldKey="apiKey" />
                                )}
                            </div>
                        </details>
                    )}

                    {/* Accordion 4: Audit Information */}
                    <details className="group border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-950/20">
                        <summary className="flex items-center justify-between px-5 py-4 cursor-pointer select-none hover:bg-slate-100/50 dark:hover:bg-slate-900/25 transition-colors list-none [&::-webkit-details-marker]:hidden">
                            <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-gray-200">
                                <ChevronRight className="h-4 w-4 text-slate-400 dark:text-gray-400 group-open:rotate-90 transition-transform" />
                                Audit Information
                            </div>
                        </summary>
                        <div className="px-5 pb-5 pt-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 text-xs text-slate-600 dark:text-gray-400 space-y-2 font-mono">
                            <div><span className="text-slate-400 dark:text-gray-500">Flow Version:</span> <span className="text-slate-800 dark:text-gray-300">2.0</span></div>
                            <div><span className="text-slate-400 dark:text-gray-500">Security Cipher:</span> <span className="text-emerald-600 dark:text-emerald-400 font-semibold">AES-256-GCM (Authenticated)</span></div>
                        </div>
                    </details>
                </div>
            )}

            {/* KEY / CERT TYPE */}
            {type === 'KEY_CERT' && (
                <>
                    <div className="grid grid-cols-2 gap-4">
                        <Field label="Key Type" value={data.keyType} fieldKey="keyType" />
                        <Field label="Format" value={data.keyFormat} fieldKey="keyFormat" />
                    </div>
                    <Field label="Passphrase" value={data.passphrase} isSecret fieldKey="passphrase" />

                    {/* Private Key Section */}
                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Private Key</label>
                            {data.privateKey && !isMasked(data.privateKey) && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => downloadSecret('privateKey', data.privateKeyFileName || `${data.name ? data.name.replace(/\s+/g, '_') : 'private'}-private.pem`)}
                                    className="h-7 text-xs flex items-center gap-1"
                                    title="Download Private Key"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download</span>
                                </Button>
                            )}
                        </div>
                        <Field label="" value={data.privateKey} isSecret isMultiline fieldKey="privateKey" />
                    </div>

                    {/* Public Key Section */}
                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">Public Key</label>
                            {data.publicKey && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => downloadFile(data.publicKey, data.publicKeyFileName || `${data.name ? data.name.replace(/\s+/g, '_') : 'public'}-public.pem`)}
                                    className="h-7 text-xs flex items-center gap-1"
                                    title="Download Public Key"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download</span>
                                </Button>
                            )}
                        </div>
                        <Field label="" value={data.publicKey} isMultiline fieldKey="publicKey" />
                    </div>

                    <Field label="Expiry" value={data.expiryDate ? new Date(data.expiryDate).toLocaleDateString() : null} fieldKey="expiryDate" />
                </>
            )}

            {/* TOKEN TYPE */}
            {type === 'TOKEN' && (
                <>
                    <Field label="Token" value={data.token} isSecret isMultiline fieldKey="token" />
                    <div className="grid grid-cols-2 gap-4">
                        <Field label="Type" value={data.tokenType} fieldKey="tokenType" />
                        <Field label="Expires" value={data.expiryDate ? new Date(data.expiryDate).toLocaleDateString() : null} fieldKey="expiryDate" />
                    </div>
                </>
            )}

            {/* SECURE NOTE */}
            {type === 'SECURE_NOTE' && (
                <Field label="Secure Note" value={data.note} isSecret isMultiline fieldKey="note" />
            )}

            {/* FILE */}
            {type === 'FILE' && (
                <>
                    <div className="grid grid-cols-2 gap-4">
                        <Field label="File Name" value={data.fileName} fieldKey="fileName" />
                        <Field label="File Type" value={data.fileType} fieldKey="fileType" />
                    </div>
                    {/* Display file content if available (text files) */}
                    <div className="mb-4">
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">File Content</label>
                            {data.fileContent && !isMasked(data.fileContent) && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => downloadSecret('fileContent', data.fileName || `${data.name ? data.name.replace(/\s+/g, '_') : 'file'}.txt`)}
                                    className="h-7 text-xs flex items-center gap-1"
                                    title="Download File"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download</span>
                                </Button>
                            )}
                        </div>
                        <Field label="" value={data.fileContent} isSecret isMultiline fieldKey="fileContent" />
                    </div>
                </>
            )}
        </div>
    );
}
