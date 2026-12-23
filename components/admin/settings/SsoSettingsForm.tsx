'use client';

import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { updateSsoSettings } from '@/lib/actions/sso';
import { Save, AlertCircle, CheckCircle, Copy, Check } from 'lucide-react';

type SsoSettings = {
    enabled: boolean;
    protocol: 'OIDC' | 'SAML';
    displayName: string;
    oidcIssuer: string;
    oidcClientId: string;
    oidcClientSecret: string;
    samlEntryPoint: string;
    samlIdpIssuer: string;
    samlIdpCert: string;
    urls: { oidcRedirectUri: string; samlAcsUrl: string; samlEntityId: string; samlMetadataUrl: string };
};

const inputClass = 'block w-full sm:text-sm border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2.5 bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 shadow-xs focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:outline-none';
const labelClass = 'block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1';
const hintClass = 'mt-1 text-xs text-gray-500 dark:text-gray-400';

function CopyField({ label, value }: { label: string; value: string }) {
    const [copied, setCopied] = useState(false);
    return (
        <div>
            <span className={labelClass}>{label}</span>
            <div className="flex gap-2">
                <code className="flex-1 truncate rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs text-gray-800 dark:text-gray-200">{value}</code>
                <button
                    type="button"
                    onClick={() => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                    className="inline-flex items-center px-3 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
                    aria-label={`Copy ${label}`}
                >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
            </div>
        </div>
    );
}

export default function SsoSettingsForm({ initialSettings }: { initialSettings: SsoSettings }) {
    const [state, formAction, isPending] = useActionState(updateSsoSettings, { message: null, error: null } as any);
    const [values, setValues] = useState(initialSettings);
    const set = (key: keyof SsoSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        setValues((v) => ({ ...v, [key]: e.target.value }));
    const { urls } = initialSettings;

    return (
        <form action={formAction} className="space-y-6 max-w-2xl bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            {state?.error && (
                <div className="p-4 bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300 rounded-md flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <span>{state.error}</span>
                </div>
            )}
            {state?.message && (
                <div className="p-4 bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-300 rounded-md flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 flex-shrink-0" />
                    <span>{state.message}</span>
                </div>
            )}

            <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Single Sign-On</h2>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    Let users sign in through your identity provider (Microsoft Entra ID, Okta, Google Workspace…).
                    Users are still added by invitation, where you choose each user’s login method (SSO or password).
                    Only people who already have a CredSecure account can get in.
                </p>
            </div>

            {/* Enable */}
            <div className="flex items-start gap-3">
                <input type="hidden" name="enabled" value={values.enabled ? 'true' : 'false'} />
                <input
                    id="enabled"
                    type="checkbox"
                    checked={values.enabled}
                    onChange={(e) => setValues((v) => ({ ...v, enabled: e.target.checked }))}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-600"
                />
                <label htmlFor="enabled" className="text-sm">
                    <span className="font-medium text-gray-700 dark:text-gray-300">Enable single sign-on</span>
                    <span className="block text-gray-500 dark:text-gray-400">
                        Users whose login method is SSO sign in through the identity provider, and their MFA is handled there.
                        Users with the password method keep their password and authenticator code. Super Admins can always use
                        their password, in case the identity provider is unavailable.
                    </span>
                </label>
            </div>

            {/* Protocol */}
            <fieldset>
                <legend className={labelClass}>Protocol</legend>
                <div className="flex gap-6">
                    {(['OIDC', 'SAML'] as const).map((p) => (
                        <label key={p} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <input
                                type="radio"
                                name="protocol"
                                value={p}
                                checked={values.protocol === p}
                                onChange={() => setValues((v) => ({ ...v, protocol: p }))}
                                className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-600"
                            />
                            {p === 'OIDC' ? 'OpenID Connect (OIDC)' : 'SAML 2.0'}
                        </label>
                    ))}
                </div>
            </fieldset>

            <div>
                <label htmlFor="displayName" className={labelClass}>Sign-in button label</label>
                <input id="displayName" name="displayName" maxLength={60} value={values.displayName} onChange={set('displayName')} className={inputClass} placeholder="Microsoft Entra ID" />
                <p className={hintClass}>Shown on the login page as “Sign in with …”.</p>
            </div>

            {values.protocol === 'OIDC' ? (
                <div className="space-y-4">
                    <div className="rounded-lg border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-900/10 p-4 space-y-3">
                        <p className="text-sm text-gray-700 dark:text-gray-300">Register CredSecure as a web application in your identity provider with this redirect URI:</p>
                        <CopyField label="Redirect URI" value={urls.oidcRedirectUri} />
                    </div>
                    <div>
                        <label htmlFor="oidcIssuer" className={labelClass}>Issuer URL</label>
                        <input id="oidcIssuer" name="oidcIssuer" value={values.oidcIssuer} onChange={set('oidcIssuer')} className={inputClass} placeholder="https://login.microsoftonline.com/<tenant-id>/v2.0" />
                        <p className={hintClass}>
                            Entra ID: https://login.microsoftonline.com/&lt;tenant-id&gt;/v2.0 · Okta: https://&lt;your-org&gt;.okta.com · Google: https://accounts.google.com
                        </p>
                    </div>
                    <div>
                        <label htmlFor="oidcClientId" className={labelClass}>Client ID</label>
                        <input id="oidcClientId" name="oidcClientId" value={values.oidcClientId} onChange={set('oidcClientId')} className={inputClass} autoComplete="off" />
                    </div>
                    <div>
                        <label htmlFor="oidcClientSecret" className={labelClass}>Client secret</label>
                        <input id="oidcClientSecret" name="oidcClientSecret" type="password" value={values.oidcClientSecret} onChange={set('oidcClientSecret')} className={inputClass} autoComplete="new-password" />
                        <p className={hintClass}>Stored encrypted. Leave as is to keep the saved secret.</p>
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <div className="rounded-lg border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-900/10 p-4 space-y-3">
                        <p className="text-sm text-gray-700 dark:text-gray-300">Create a SAML application in your identity provider with these values (or upload the metadata):</p>
                        <CopyField label="ACS (reply) URL" value={urls.samlAcsUrl} />
                        <CopyField label="Entity ID (identifier)" value={urls.samlEntityId} />
                        <CopyField label="SP metadata URL" value={urls.samlMetadataUrl} />
                        <p className={hintClass}>Send the user’s email address as the NameID or as an “email” attribute.</p>
                    </div>
                    <div>
                        <label htmlFor="samlEntryPoint" className={labelClass}>IdP single sign-on URL</label>
                        <input id="samlEntryPoint" name="samlEntryPoint" value={values.samlEntryPoint} onChange={set('samlEntryPoint')} className={inputClass} placeholder="https://login.microsoftonline.com/<tenant-id>/saml2" />
                    </div>
                    <div>
                        <label htmlFor="samlIdpIssuer" className={labelClass}>IdP entity ID <span className="font-normal text-gray-400">(optional)</span></label>
                        <input id="samlIdpIssuer" name="samlIdpIssuer" value={values.samlIdpIssuer} onChange={set('samlIdpIssuer')} className={inputClass} placeholder="https://sts.windows.net/<tenant-id>/" />
                        <p className={hintClass}>When set, responses from any other issuer are refused.</p>
                    </div>
                    <div>
                        <label htmlFor="samlIdpCert" className={labelClass}>IdP signing certificate</label>
                        <textarea id="samlIdpCert" name="samlIdpCert" rows={6} value={values.samlIdpCert} onChange={set('samlIdpCert')} className={`${inputClass} font-mono text-xs`} placeholder="-----BEGIN CERTIFICATE-----" />
                        <p className={hintClass}>The Base64 / PEM certificate from your identity provider.</p>
                    </div>
                </div>
            )}

            {/* Keep the other protocol's values when switching tabs */}
            {values.protocol === 'OIDC' ? (
                <>
                    <input type="hidden" name="samlEntryPoint" value={values.samlEntryPoint} />
                    <input type="hidden" name="samlIdpIssuer" value={values.samlIdpIssuer} />
                    <input type="hidden" name="samlIdpCert" value={values.samlIdpCert} />
                </>
            ) : (
                <>
                    <input type="hidden" name="oidcIssuer" value={values.oidcIssuer} />
                    <input type="hidden" name="oidcClientId" value={values.oidcClientId} />
                    <input type="hidden" name="oidcClientSecret" value={values.oidcClientSecret} />
                </>
            )}

            <div className="pt-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
                <Button type="submit" disabled={isPending}>
                    {isPending ? 'Saving...' : (<><Save className="w-4 h-4 mr-2" />Save Settings</>)}
                </Button>
            </div>
        </form>
    );
}
