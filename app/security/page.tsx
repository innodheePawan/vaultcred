import Link from "next/link";
import { auth } from "@/lib/auth";
import { getSystemSettings } from "@/lib/actions/settings";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { FloatingCredentialWidget } from "@/components/shared/FloatingCredentialWidget";
import { SecurityLayersVisual } from "@/components/marketing/SecurityLayersVisual";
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
                <section className="relative py-14 sm:py-18 lg:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
                    {/* Ambient Cyber Lighting: Blue & Neon Red dual glow */}
                    <div className="absolute top-1/4 -right-16 w-96 h-96 bg-[#ff2257]/10 rounded-full blur-[110px] pointer-events-none -z-10" />
                    <div className="absolute top-10 left-10 w-80 h-80 bg-blue-600/12 rounded-full blur-[100px] pointer-events-none -z-10" />

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                        
                        {/* Left Content Column */}
                        <div className="lg:col-span-7 space-y-5 text-left">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#ff2257]/10 border border-[#ff2257]/30 shadow-[0_0_15px_rgba(255,34,87,0.15)]">
                                <Shield className="w-3.5 h-3.5 text-[#ff2257]" />
                                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#ff3864] dark:text-[#ff4d79]">
                                    SECURITY ARCHITECTURE
                                </span>
                            </div>

                            <h1 className="text-2xl sm:text-3xl lg:text-[2.65rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.25] max-w-2xl">
                                <div>Your Credentials Are Sensitive.</div>
                                <div className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-[#ff2257] to-cyan-400 dark:from-blue-400 dark:via-[#ff3864] dark:to-cyan-300 mt-1">
                                    CredSecure Is Built to Protect Them.
                                </div>
                            </h1>

                            <p className="text-base sm:text-lg text-slate-650 dark:text-slate-300 leading-relaxed max-w-xl">
                                CredSecure protects credentials through encryption, controlled access, strong authentication, threat protection and complete audit traceability — across both user and application access.
                            </p>

                            {/* CTA Actions */}
                            <div className="flex flex-wrap items-center gap-4 pt-2">
                                <SmoothScrollAnchor href="#security-layers">
                                    <Button className="h-11 px-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-[#ff2257] hover:from-blue-500 hover:via-indigo-500 hover:to-[#ff3864] text-white text-xs sm:text-sm font-semibold rounded-lg shadow-lg shadow-[#ff2257]/20 hover:shadow-[0_0_28px_rgba(255,34,87,0.45)] border border-[#ff2257]/30 transition-all inline-flex items-center gap-2 cursor-pointer">
                                        Explore Security Layers
                                        <ArrowRight className="w-4 h-4" />
                                    </Button>
                                </SmoothScrollAnchor>

                                <Link href="/request-demo">
                                    <Button variant="outline" className="h-11 px-6 border-slate-300 dark:border-white/10 hover:border-blue-500/40 hover:bg-blue-500/5 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer">
                                        Request Technical Walkthrough
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Right Column: Concentric Security Protection Layers Visual */}
                        <div className="lg:col-span-5">
                            <SecurityLayersVisual />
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
                                        <div className="text-[9px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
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
                                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Zero Trust Access Governance</h2>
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
                                        <div className="text-[9px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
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
                                        desc: "Defensive actions escalate in proportion to abuse. Repeated failed authentication attempts trigger progressive rate limits, CAPTCHA challenges, and account locks.",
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
                                        <div className="text-[9px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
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
                                        <div className="text-[9px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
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
                                        <div className="text-[8px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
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
                                        <div className="text-[9px] font-mono text-slate-500/80 tracking-wider uppercase mt-4 pt-3 border-t border-slate-200 dark:border-white/[0.04]">
                                            {card.meta}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                </div>

                {/* Bottom CTA Section */}
                <section className="py-24 relative overflow-hidden border-t border-slate-200 dark:border-white/[0.06] bg-gradient-to-b from-transparent via-[#ff2257]/[0.02] to-transparent">
                    {/* Ambient Neon Red Cyber Glow */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#ff2257]/10 rounded-full blur-[130px] pointer-events-none" />

                    <div className="max-w-3xl mx-auto px-4 text-center relative z-10">
                        <div className="inline-block px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest text-[#ff3864] bg-[#ff2257]/10 border border-[#ff2257]/30 shadow-[0_0_15px_rgba(255,34,87,0.15)] font-bold mb-4">
                            Cryptographic Verification
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-4 text-slate-900 dark:text-white">
                            Security You Can Trust, Architecture You Can Verify
                        </h2>
                        <p className="text-sm text-slate-650 dark:text-slate-400 mb-8 leading-relaxed">
                            Schedule a technical deep-dive or request cryptographic isolation specs designed for your enterprise infrastructure.
                        </p>
                        <Link href="/request-demo">
                            <Button className="h-11 px-8 bg-gradient-to-r from-blue-600 via-indigo-600 to-[#ff2257] hover:from-blue-500 hover:to-[#ff3864] text-white text-sm font-semibold rounded-lg shadow-lg shadow-[#ff2257]/25 hover:shadow-[0_0_30px_rgba(255,34,87,0.5)] border border-[#ff2257]/30 transition-all inline-flex items-center gap-2 cursor-pointer">
                                Request Technical Walkthrough
                                <ArrowRight className="w-4 h-4" />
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
