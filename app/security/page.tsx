import Link from "next/link";
import { auth } from "@/lib/auth";
import { getSystemSettings } from "@/lib/actions/settings";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { FloatingCredentialWidget } from "@/components/shared/FloatingCredentialWidget";
import { SecurityLayersVisual } from "@/components/marketing/SecurityLayersVisual";
import { Tilt3D } from "@/components/marketing/Tilt3D";
import { Button } from "@/components/ui/button";
import {
    ArrowRight,
    Lock,
    ShieldCheck,
    KeyRound,
    Fingerprint,
    AlertTriangle,
    Server,
    Shield,
    FileCheck,
    LockKeyhole,
    Atom,
} from "lucide-react";
import { constructMetadata } from "@/lib/seo";
import { SmoothScrollAnchor } from "@/components/marketing/SmoothScrollAnchor";

export const metadata = constructMetadata({
    title: "Credential Security and Access Control",
    description: "Security architecture of CredSecure: AES-256-GCM encryption, role-based access control, time-bound access, and audit trail traceability.",
    path: "/security",
});

export default async function SecurityPage() {
    const session = await auth();
    const settings = await getSystemSettings();

    return (
        <div className="relative min-h-screen bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-slate-50 font-sans">
            <MarketingNavbar
                applicationName={settings.applicationName || "CredSecure"}
                isLoggedIn={!!session?.user}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify({
                        "@context": "https://schema.org",
                        "@type": "WebPage",
                        "@id": "https://getcredsecure.com/security#webpage",
                        "url": "https://getcredsecure.com/security",
                        "name": "Credential Security and Access Control | CredSecure",
                        "description": "Security architecture of CredSecure: AES-256-GCM encryption, role-based access control, time-bound access, and audit trail traceability.",
                        "breadcrumb": {
                            "@type": "BreadcrumbList",
                            "itemListElement": [
                                {
                                    "@type": "ListItem",
                                    "position": 1,
                                    "name": "Home",
                                    "item": "https://getcredsecure.com"
                                },
                                {
                                    "@type": "ListItem",
                                    "position": 2,
                                    "name": "Security",
                                    "item": "https://getcredsecure.com/security"
                                }
                            ]
                        }
                    })
                }}
            />
            <main className="relative z-10 pt-16">

                {/* Redesigned Security Hero */}
                <section className="py-14 sm:py-18 lg:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                        
                        {/* Left Content Column */}
                        <div className="lg:col-span-7 space-y-5 text-left">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                                <Shield className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                    SECURITY ARCHITECTURE
                                </span>
                            </div>

                            <h1 className="text-2xl sm:text-3xl lg:text-[2.65rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.25] max-w-2xl">
                                <div>Your Credentials Are Sensitive.</div>
                                <div className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-500 dark:from-indigo-400 dark:via-purple-400 dark:to-cyan-400 mt-1">
                                    CredSecure Is Built to Protect Them.
                                </div>
                            </h1>

                            <p className="text-base sm:text-lg text-slate-650 dark:text-slate-300 leading-relaxed max-w-xl">
                                CredSecure protects credentials through encryption, controlled access, strong authentication, threat protection and complete audit traceability — across both user and application access.
                            </p>

                            {/* CTA Actions */}
                            <div className="flex flex-wrap items-center gap-4 pt-2">
                                <SmoothScrollAnchor href="#security-layers">
                                    <Button className="h-11 px-6 bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-lg shadow-indigo-500/20 transition-all inline-flex items-center gap-2 cursor-pointer">
                                        Explore Security Layers
                                        <ArrowRight className="w-4 h-4" />
                                    </Button>
                                </SmoothScrollAnchor>

                                <Link href="/request-demo">
                                    <Button variant="outline" className="h-11 px-6 border-slate-300 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold rounded-lg transition-colors">
                                        Request Technical Walkthrough
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Right Column: Concentric Security Protection Layers Visual */}
                        <div className="lg:col-span-5">
                            <Tilt3D><SecurityLayersVisual /></Tilt3D>
                        </div>

                    </div>
                </section>

                {/* Security at a Glance Streamlined Cards Section */}
                <section className="border-y border-slate-200 dark:border-white/[0.06] bg-slate-100/60 dark:bg-[#090d16]/50 py-6">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                            {[
                                { title: "Encryption", desc: "Credentials encrypted at rest", icon: LockKeyhole, color: "text-blue-500" },
                                { title: "Access Control", desc: "Least-privilege access", icon: ShieldCheck, color: "text-indigo-500" },
                                { title: "Strong Authentication", desc: "MFA-protected user access", icon: Fingerprint, color: "text-purple-500" },
                                { title: "Threat Protection", desc: "Abuse & access protection", icon: AlertTriangle, color: "text-amber-500" },
                                { title: "Audit & Traceability", desc: "Security actions recorded", icon: FileCheck, color: "text-emerald-500" },
                            ].map((pillar, idx) => {
                                const IconComponent = pillar.icon;
                                return (
                                    <div key={idx} className="p-3.5 sm:p-4 rounded-xl border border-slate-200/90 dark:border-white/[0.06] bg-white dark:bg-white/[0.02] shadow-2xs hover:border-slate-300 dark:hover:border-white/10 transition-colors flex flex-col justify-between space-y-2">
                                        <div className="flex items-center gap-2">
                                            <IconComponent className={`w-4 h-4 ${pillar.color}`} strokeWidth={2} />
                                            <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-sans">{pillar.title}</span>
                                        </div>
                                        <span className="text-xs text-slate-600 dark:text-slate-400 font-sans leading-snug">{pillar.desc}</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* Detailed Security Architecture Section Container */}
                <div id="security-layers" className="scroll-mt-20">

                    {/* Section 1: Encryption Model */}
                    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <Lock className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">LAYER 01</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Cryptographic Secret Protection</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    How secret values are stored, isolated, and processed within the system.
                                </p>
                            </div>
                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    { 
                                        title: "Cryptographic Isolation Boundary", 
                                        desc: "Cryptographic separation at the database level. Each credential payload is individually encrypted using AES-256-GCM with a unique, cryptographically secure initialization vector (IV), ensuring identical secrets yield entirely unique ciphertexts.",
                                        meta: "AES-256-GCM • UNIQUE IV PER RECORD • INTEGRITY AUTHENTICATION"
                                    },
                                    { 
                                        title: "Runtime Memory Boundary Protection", 
                                        desc: "Secrets are decrypted on the server only when needed. Decrypted values are not stored in the database, logs, or application caches, reducing the risk of lasting exposure.",
                                        meta: "ON-DEMAND DECRYPTION • SERVER-SIDE DECRYPTION BOUNDARY • NO PLAINTEXT AT REST"
                                    },
                                    { 
                                        title: "Symmetric Payload Disassociation", 
                                        desc: "Separation between metadata and secrets. Credential metadata (identifiers, schedules, policies) is kept apart from the encrypted secret payloads, and metadata alone cannot be used to decrypt a payload.",
                                        meta: "SCHEMA DECOUPLING • ISOLATED PAYLOAD REGISTERS • ENCRYPTED AT REST"
                                    },
                                    { 
                                        title: "Sovereign Key Lifecycle Hygiene", 
                                        desc: "Database contents cannot be decrypted without the encryption key, which is supplied to the runtime environment and not stored alongside the ciphertext.",
                                        meta: "ENVIRONMENT-BOUND KEYS • CRYPTOGRAPHICALLY INERT REST STATE • ANTI-CO-LOCATION"
                                    },
                                ].map((card, idx) => (
                                    <div key={idx} className="p-5 rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 hover:bg-slate-100 dark:hover:bg-[#090d16]/60 transition-colors flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2 tracking-tight">{card.title}</h3>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                                        </div>
                                        <div className="text-[10px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                            {card.meta}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div className="max-w-7xl mx-auto border-t border-slate-200 dark:border-white/[0.04]" />

                    {/* Section 2: Access Control Model */}
                    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <Fingerprint className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">LAYER 02</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Least-Privilege Access Governance</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    Identity validation, runtime-computed access scopes, and permission checks on every request.
                                </p>
                            </div>
                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    { 
                                        title: "Granular Feature-Level RBAC", 
                                        desc: "Access is checked at the feature level rather than through coarse system roles. Every platform capability evaluates independent, granular permission matrices before executing reads, writes, or rotations.",
                                        meta: "FEATURE BOUNDARY RBAC • 5-TIER PERMISSION DEPTH • CONTEXTUAL AUTHORIZATION"
                                    },
                                    { 
                                        title: "Dynamic Least-Privilege Scoping", 
                                        desc: "Access can be limited to specific environments, credential categories, or individual records. Limits are checked on every request.",
                                        meta: "ENVIRONMENT ISOLATION • RUNTIME ACCESS SCOPING • CATEGORY LIMIT BOUNDS"
                                    },
                                    { 
                                        title: "Server-Boundary Sensitive Data Masking", 
                                        desc: "Sensitive values are masked on the server before they are sent, so users with masked access never receive the plaintext in the browser or over the network.",
                                        meta: "SERVER-SIDE SERIALIZATION MASKING • SCHEMATIC REDACTION • NO CLIENT EXPOSURE"
                                    },
                                    { 
                                        title: "Immediate Session Revocation Propagation", 
                                        desc: "Sessions are re-checked as users work. Password changes and account deactivation end existing sessions, and signed-out users lose access to protected pages and actions.",
                                        meta: "SESSION RE-VALIDATION • REVOCATION ON PASSWORD CHANGE • PER-REQUEST CHECKS"
                                    },
                                ].map((card, idx) => (
                                    <div key={idx} className="p-5 rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 hover:bg-slate-100 dark:hover:bg-[#090d16]/60 transition-colors flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2 tracking-tight">{card.title}</h3>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                                        </div>
                                        <div className="text-[10px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                            {card.meta}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div className="max-w-7xl mx-auto border-t border-slate-200 dark:border-white/[0.04]" />

                    {/* Section 3: Threat Protection */}
                    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <AlertTriangle className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">LAYER 03</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Adaptive Threat Containment</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    Protection for platform workflows against intrusion attempts, credential abuse, and brute-force attacks.
                                </p>
                            </div>
                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    { 
                                        title: "Intrusion Pattern Containment", 
                                        desc: "Defensive actions escalate in proportion to abuse. Repeated failed authentication attempts trigger progressive rate limits, account locks, and IP blocks.",
                                        meta: "DYNAMIC ESCALATION • RATE BARRIER ENFORCEMENT • FAILURE TRACKING"
                                    },
                                    { 
                                        title: "Network Boundary Threat Isolation", 
                                        desc: "Progressive, automated blocking of abusive IP addresses. The system escalates network-level blocks dynamically from initial throttling to extended border bans, preserving system integrity.",
                                        meta: "AUTOMATED IP CONTAINMENT • BORDER RATE REGULATION • PROGRESSIVE BLOCKLIST"
                                    },
                                    { 
                                        title: "Unified Authentication Attack Mitigation", 
                                        desc: "Failure tracking is shared across authentication flows (login, password reset, 2FA, and API token requests), helping stop attacks that switch between them.",
                                        meta: "CROSS-FLOW FAILURE TRACKING • CONSOLIDATED AUTH SHIELD • ABUSE PATTERN TRACKING"
                                    },
                                    { 
                                        title: "Audited Custody & Control", 
                                        desc: "Gives security administrators visibility and override control over active blocklists. Provides an audited custody path for reviewing, overriding, and forensic analyzing all automated blocks.",
                                        meta: "CUSTODY PATH LOGGING • ADMINISTRATIVE OVERRIDE AUDITS • FORENSIC ACTION TRAIL"
                                    },
                                ].map((card, idx) => (
                                    <div key={idx} className="p-5 rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 hover:bg-slate-100 dark:hover:bg-[#090d16]/60 transition-colors flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2 tracking-tight">{card.title}</h3>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                                        </div>
                                        <div className="text-[10px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                            {card.meta}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div className="max-w-7xl mx-auto border-t border-slate-200 dark:border-white/[0.04]" />

                    {/* Section 4: Authentication */}
                    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <ShieldCheck className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">LAYER 04</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Identity & Session Governance</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    Identity verification, multi-factor authentication, and session lifetime controls.
                                </p>
                            </div>
                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    { 
                                        title: "Multi-Factor Access Verification", 
                                        desc: "A second factor (TOTP) is verified at sign-in and during password reset. TOTP secrets are individually encrypted at rest.",
                                        meta: "MANDATORY TOTP 2FA • ENCRYPTED SECRET REST SECURITY • SECURE ASSERTION"
                                    },
                                    { 
                                        title: "Algorithmic Complexity Governance", 
                                        desc: "Minimum password lengths are enforced whenever an account password is created or reset.",
                                        meta: "MINIMUM LENGTH ENFORCEMENT • CHECKED ON EVERY CHANGE"
                                    },
                                    { 
                                        title: "Deterministic Inactivity Expire", 
                                        desc: "Reduces the risk from unattended devices by automatically ending sessions after a configured period of inactivity.",
                                        meta: "AUTOMATIC INACTIVITY TIMEOUT • LIFECYCLE GOVERNANCE"
                                    },
                                    { 
                                        title: "Anti-Enumeration Recovery Boundaries", 
                                        desc: "Password resets use single-use, time-limited tokens with rate limiting, and responses do not reveal whether an account exists.",
                                        meta: "SIGNED RECOVERY TOKENS • ANTI-ENUMERATION ARCHITECTURE • SINGLE-USE EXPIRY"
                                    },
                                ].map((card, idx) => (
                                    <div key={idx} className="p-5 rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 hover:bg-slate-100 dark:hover:bg-[#090d16]/60 transition-colors flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2 tracking-tight">{card.title}</h3>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                                        </div>
                                        <div className="text-[10px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                            {card.meta}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div className="max-w-7xl mx-auto border-t border-slate-200 dark:border-white/[0.04]" />

                    {/* Section 5: API Security */}
                    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <Server className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">LAYER 05</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">API Security & Integrity</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    Controls for machine-to-machine integrations, token validity, and request verification.
                                </p>
                            </div>
                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {[
                                    { 
                                        tier: "Federated API Authorization", 
                                        desc: "Machine-to-machine authentication using OAuth 2.0 Client Credentials. Enforces strictly scoped access policies, short-lived tokens, and environment isolation.", 
                                        color: "border-t-blue-500/40",
                                        meta: "OAUTH 2.0 CLIENT CREDS • SCOPED MACH TOKENS"
                                    },
                                    { 
                                        tier: "Mutual TLS Client Verification", 
                                        desc: "Enforces cryptographic identity validation by binding API clients to a registered client certificate (mTLS), verified by your TLS-terminating gateway, helping mitigate man-in-the-middle risks.", 
                                        color: "border-t-indigo-500/40",
                                        meta: "mTLS CRYPTOGRAPHIC CERT • MitM SAFEGUARD"
                                    },
                                    { 
                                        tier: "HMAC Request Signature Integrity", 
                                        desc: "Provides tamper-evident request verification by validating HMAC signatures with unique keys and strict time-windows, which helps reduce unauthorized use, request alteration, and replay risks when correctly configured.", 
                                        color: "border-t-purple-500/40",
                                        meta: "HMAC HASH SIGNATURE • ANTI-REPLAY WINDOW"
                                    },
                                ].map((t, idx) => (
                                    <div key={idx} className={`p-5 rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 hover:bg-slate-100 dark:hover:bg-[#090d16]/60 border-t-2 ${t.color} transition-colors flex flex-col justify-between`}>
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2 tracking-tight">{t.tier}</h3>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{t.desc}</p>
                                        </div>
                                        <div className="text-[10px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                            {t.meta}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div className="max-w-7xl mx-auto border-t border-slate-200 dark:border-white/[0.04]" />

                    {/* Section 6: License Integrity */}
                    <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <KeyRound className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">LAYER 06</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Sovereign Air-Gapped Authority</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    License self-verification, offline operation, and enforcement of licensed limits.
                                </p>
                            </div>
                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    { 
                                        title: "Independent Cryptographic Autonomy", 
                                        desc: "Suitable for air-gapped deployments. The platform validates its operational license terms entirely locally using digital signatures, requiring zero external internet communication or cloud callbacks.",
                                        meta: "ZERO CALLBACKS • AIR-GAPPED VERIFICATION • SIGNATURE CRYPTO"
                                    },
                                    { 
                                        title: "Tamper-Proof Parameter Signatures", 
                                        desc: "Protects the integrity of license terms. Altering seat limits, expiry dates, or feature flags in the license breaks its cryptographic signature, so the change is rejected.",
                                        meta: "SIGNED RESOURCE FLAGS • INTEGRITY PROTECTION • WRITE REDACTION"
                                    },
                                    { 
                                        title: "Graceful Operational Continuity", 
                                        desc: "Predictable, non-disruptive platform behavior. Impending license renewals trigger progressive administrative notices and a controlled grace period, preventing abrupt runtime failures.",
                                        meta: "NON-DISRUPTIVE NOTIFICATION • CONTROLLED GRACE WINDOWS • OPERATION SAFE"
                                    },
                                    { 
                                        title: "Deterministic Resource Constraints", 
                                        desc: "Active user counts are checked against licensed limits before new users are activated.",
                                        meta: "ACTIVE SEAT GOVERNANCE • BOUNDARY CHECKS • LICENSE ENFORCEMENT"
                                    },
                                ].map((card, idx) => (
                                    <div key={idx} className="p-5 rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 hover:bg-slate-100 dark:hover:bg-[#090d16]/60 transition-colors flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2 tracking-tight">{card.title}</h3>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                                        </div>
                                        <div className="text-[10px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                            {card.meta}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <div className="max-w-7xl mx-auto border-t border-slate-200 dark:border-white/[0.04]" />

                    {/* Section 7: Post-Quantum Readiness */}
                    <section id="post-quantum" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <Atom className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">QUANTUM READINESS</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Post-Quantum Readiness</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    Large-scale quantum computers are expected to break today&apos;s public-key cryptography (RSA and elliptic curves). Symmetric encryption and hashing are far less exposed. Here is where each part of CredSecure stands.
                                </p>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    Secrets stored in the vault are protected with symmetric encryption, so database contents captured today cannot be decrypted later by a quantum computer (&quot;harvest now, decrypt later&quot;), as long as the encryption key stays protected. Data in transit depends on the TLS connection, listed separately.
                                </p>
                            </div>
                            <div className="lg:col-span-8">
                                <div className="rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 divide-y divide-slate-200 dark:divide-white/[0.04]">
                                    {[
                                        { area: "Stored secrets", tech: "AES-256-GCM, unique IV per record", status: "Quantum-resistant", tone: "ok" },
                                        { area: "Sessions, API request signing, reset links", tech: "HMAC-SHA256", status: "Quantum-resistant", tone: "ok" },
                                        { area: "Account passwords", tech: "bcrypt, salted (cost 12)", status: "Quantum-resistant", tone: "ok" },
                                        { area: "Two-factor codes", tech: "TOTP (HMAC-based)", status: "Quantum-resistant", tone: "ok" },
                                        { area: "License signatures", tech: "OpenPGP digital signatures (classical public-key)", status: "Planned: move to ML-DSA (NIST FIPS 204)", tone: "plan" },
                                        { area: "Connections (HTTPS)", tech: "TLS provided by the hosting edge", status: "Hybrid ML-KEM key exchange where the hosting edge and browser support it", tone: "info" },
                                    ].map((row, idx) => (
                                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 p-4">
                                            <div className="sm:col-span-4 text-xs font-bold text-slate-900 dark:text-white tracking-tight">{row.area}</div>
                                            <div className="sm:col-span-4 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{row.tech}</div>
                                            <div className="sm:col-span-4">
                                                <span className={
                                                    row.tone === "ok"
                                                        ? "inline-block text-[10px] font-semibold px-2 py-0.5 rounded border text-emerald-700 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10"
                                                        : row.tone === "plan"
                                                            ? "inline-block text-[10px] font-semibold px-2 py-0.5 rounded border text-amber-700 dark:text-amber-400 border-amber-500/30 bg-amber-500/10"
                                                            : "inline-block text-[10px] font-semibold px-2 py-0.5 rounded border text-blue-700 dark:text-blue-400 border-blue-500/30 bg-blue-500/10"
                                                }>
                                                    {row.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[10px] text-slate-500 mt-3 leading-relaxed">
                                    &quot;Quantum-resistant&quot; reflects current guidance: 256-bit symmetric keys and SHA-256-based constructions keep a large security margin against known quantum attacks.
                                </p>
                            </div>
                        </div>
                    </section>

                    <div className="max-w-7xl mx-auto border-t border-slate-200 dark:border-white/[0.04]" />

                    {/* Section 8: Trust Center */}
                    <section id="trust-center" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto scroll-mt-20">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            <div className="lg:col-span-4 space-y-3">
                                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                                    <FileCheck className="w-4 h-4" strokeWidth={2} />
                                    <span className="text-[10px] font-mono uppercase tracking-wider font-semibold">TRUST CENTER</span>
                                </div>
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Trust Center</h2>
                                <p className="text-xs text-slate-650 dark:text-slate-400 leading-relaxed max-w-sm">
                                    The facts security and procurement teams ask for first: how data is protected, how the platform is tested, and where to find our legal and privacy documents.
                                </p>
                            </div>
                            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {[
                                    {
                                        title: "Encryption",
                                        desc: "Secrets are encrypted at rest with AES-256-GCM, each with its own random IV. All traffic uses HTTPS, enforced with HSTS.",
                                        links: [],
                                    },
                                    {
                                        title: "Key Management",
                                        desc: "Each installation uses its own 256-bit master key, supplied through the server environment and never stored in the database.",
                                        links: [],
                                    },
                                    {
                                        title: "Identity & Access",
                                        desc: "Mandatory two-factor authentication, role- and scope-based access down to individual credentials, automatic lockout after repeated failures, and sessions that end when a password changes.",
                                        links: [],
                                    },
                                    {
                                        title: "Audit & Accountability",
                                        desc: "Credential views, changes and deletions, one-time secret access, and administrative actions are recorded in the audit log.",
                                        links: [],
                                    },
                                    {
                                        title: "Security Testing",
                                        desc: "Authentication, access control, and API layers undergo security review and attack testing, and findings are fixed before release.",
                                        links: [],
                                    },
                                    {
                                        title: "Vulnerability Disclosure",
                                        desc: "Found a security issue? We welcome reports and respond under our responsible disclosure policy.",
                                        links: [{ label: "Responsible disclosure", href: "/responsible-disclosure" }],
                                    },
                                    {
                                        title: "Privacy & Legal",
                                        desc: "Our privacy notice, data processing agreement, and list of subprocessors are published.",
                                        links: [
                                            { label: "Privacy", href: "/privacy" },
                                            { label: "DPA", href: "/dpa" },
                                            { label: "Subprocessors", href: "/subprocessors" },
                                        ],
                                    },
                                    {
                                        title: "Compliance",
                                        desc: "Controls are designed to support SOC 2, ISO 27001, and India's DPDP Act requirements. Contact us for our current certification status or help with your security questionnaire.",
                                        links: [{ label: "Contact us", href: "/contact-us" }],
                                    },
                                ].map((card, idx) => (
                                    <div key={idx} className="p-5 rounded-md border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-[#090d16]/30 hover:bg-slate-100 dark:hover:bg-[#090d16]/60 transition-colors flex flex-col justify-between">
                                        <div>
                                            <h3 className="text-xs font-bold text-slate-900 dark:text-white mb-2 tracking-tight">{card.title}</h3>
                                            <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">{card.desc}</p>
                                        </div>
                                        {card.links.length > 0 && (
                                            <div className="flex flex-wrap gap-3 mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                                {card.links.map((l) => (
                                                    <Link key={l.href} href={l.href} className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1">
                                                        {l.label}
                                                        <ArrowRight className="w-3 h-3" />
                                                    </Link>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                </div>

                {/* Bottom CTA Section */}
                <section className="py-24 border-t border-slate-200 dark:border-white/[0.06] bg-slate-100/50 dark:bg-[#090d16]/20">
                    <div className="max-w-3xl mx-auto px-4 text-center">
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-4 text-slate-900 dark:text-white">
                            Security You Can Trust, Architecture You Can Verify
                        </h2>
                        <p className="text-sm text-slate-650 dark:text-slate-400 mb-8 leading-relaxed">
                            Schedule a technical deep-dive or request cryptographic isolation specs designed for your enterprise infrastructure.
                        </p>
                        <Link href="/request-demo">
                            <Button className="h-10 px-6 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold rounded-md transition-colors inline-flex items-center gap-2">
                                Request Technical Walkthrough
                                <ArrowRight className="w-3.5 h-3.5" />
                            </Button>
                        </Link>
                    </div>
                </section>
            </main>

            <MarketingFooter
                applicationName={settings.applicationName || "CredSecure"}
                companyName={settings.companyName || "Innodhee Services Pvt Ltd"}
            />

            {/* Floating Credential Utility */}
            <FloatingCredentialWidget />
        </div>
    );
}
