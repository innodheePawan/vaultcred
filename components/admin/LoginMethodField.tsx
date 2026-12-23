'use client';

/**
 * Compact login method toggle for invites and user edits. Only shown while single sign-on is
 * enabled. `locked` greys it out (external vendors always sign in with email and password).
 */
export default function LoginMethodField({ value, onChange, ssoLabel, locked = false }: {
    value: 'PASSWORD' | 'SSO';
    onChange: (value: 'PASSWORD' | 'SSO') => void;
    ssoLabel: string;
    locked?: boolean;
}) {
    const options = [
        { value: 'SSO' as const, label: 'SSO' },
        { value: 'PASSWORD' as const, label: 'Email' },
    ];
    return (
        <div className="flex items-center justify-between gap-4">
            <div>
                <span className="block text-sm font-medium text-gray-700 dark:text-gray-300">Login method</span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">
                    {locked ? 'External vendors sign in with email and password.'
                        : value === 'SSO' ? `Signs in with ${ssoLabel}.` : 'Email, password and authenticator code.'}
                </span>
            </div>
            <input type="hidden" name="loginMethod" value={value} />
            <div
                role="radiogroup"
                aria-label="Login method"
                className={`inline-flex shrink-0 rounded-lg border border-gray-300 dark:border-gray-600 p-0.5 ${locked ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
                {options.map((o) => (
                    <button
                        key={o.value}
                        type="button"
                        role="radio"
                        aria-checked={value === o.value}
                        disabled={locked}
                        onClick={() => onChange(o.value)}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors disabled:cursor-not-allowed ${value === o.value
                            ? 'bg-indigo-600 text-white'
                            : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 disabled:hover:bg-transparent'}`}
                    >
                        {o.label}
                    </button>
                ))}
            </div>
        </div>
    );
}
