import Link from "next/link";
import { auth } from "@/lib/auth";
import { getSystemSettings } from "@/lib/actions/settings";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { CapabilityMapVisual } from "@/components/marketing/CapabilityMapVisual";
import { FeaturesSection, FeatureModuleData } from "@/components/marketing/FeaturesSection";
import { FloatingCredentialWidget } from "@/components/shared/FloatingCredentialWidget";
import { Button } from "@/components/ui/button";
import {
    ArrowRight,
    ArrowDown,
    Layers,
} from "lucide-react";
import { constructMetadata } from "@/lib/seo";
import type { GuessStageName } from "@/components/marketing/GuessStageBadge";
import { SmoothScrollAnchor } from "@/components/marketing/SmoothScrollAnchor";

export const metadata = constructMetadata({
    title: "Enterprise Credential Security Features",
    description: "Complete capability breakdown of CredSecure AES-256-GCM encryption, role-based access control, controlled API access, audit traceability, and provisioning.",
    path: "/features",
});

export default async function FeaturesPage() {
    const session = await auth();
    const settings = await getSystemSettings();

    const featureModules: FeatureModuleData[] = [
        {
            id: "credential-vault",
            title: "Credential Vault",
            subtitle: "Encrypted, structured storage for every credential type across your environment.",
            guessStages: ["Store", "Secure"] as GuessStageName[],
            guessEmphasis: ["Store", "Secure"] as GuessStageName[],
            items: [
                "Six specialized credential types: Password, API/OAuth, Keys & Certificates, Token, Encrypted File, Secure Note",
                "AES-256-GCM encryption with unique initialization vectors per record",
                "Decoupled storage — metadata and encrypted payloads in separate layers",
                "Credential lifecycle: create, view, edit, delete with version tracking",
                "Expiry monitoring with configurable alert windows (60-day default)",
                "Personal vs. shared credential isolation with strict visibility controls",
                "Status management: Active, Expired, Revoked",
                "Ownership attribution with creator and last-modifier tracking",
                "Full-text search across name, description, username, and file names",
                "Multi-axis filtering by type, category, environment, expiry status, and scope",
                "Server-side pagination with configurable page size",
                "CSV bulk import with row-level Zod validation, deduplication, and error reporting",
            ],
        },
        {
            id: "identity-access-management",
            title: "Identity & Access Management",
            subtitle: "Role-based access control with fine-grained permissions, scopes, and group policies.",
            guessStages: ["Govern", "Secure"] as GuessStageName[],
            guessEmphasis: ["Govern", "Secure"] as GuessStageName[],
            items: [
                "Multi-tiered roles: User, Admin, Super Admin",
                "Dynamic user groups with organizational classification",
                "Many-to-many user-group mapping with assignment audit trail",
                "Category-scoped and environment-scoped permissions per group membership",
                "Named access group policies with per-feature permission assignments",
                "Five-level permission hierarchy: ALL, ALL_SCOPED, VIEW, VIEW_MASKED, NO_ACCESS",
                "Five enforcement actions per feature: View, Create, Edit, Delete, Unmask",
                "Highest-wins permission aggregation across multiple group memberships",
                "Automatic sensitive field masking with deep-clone server-side enforcement",
                "Runtime validation ensuring every sensitive schema field is registered",
                "Version-based RBAC cache invalidation for session coherence",
                "Session-embedded access context for sub-millisecond authorization",
            ],
        },
        {
            id: "authentication-security",
            title: "Authentication & Security",
            subtitle: "Mandatory 2FA, CAPTCHA challenges, and session controls to protect every login.",
            guessStages: ["Secure"] as GuessStageName[],
            guessEmphasis: ["Secure"] as GuessStageName[],
            items: [
                "Mandatory TOTP-based Two-Factor Authentication with encrypted secret storage",
                "QR code generation for authenticator app enrollment",
                "2FA reconfiguration flow with time-limited email tokens for lost devices",
                "Organization-wide mandatory 2FA toggle",
                "Enterprise password policy: 12+ characters, uppercase, lowercase, number, special character",
                "Secure password reset with rate-limited, single-use tokens (1-hour expiry)",
                "Anti-enumeration protection on login and password reset flows",
                "CAPTCHA challenge after repeated failed sign-in attempts",
                "Configurable session timeout with automatic invalidation (default 15 minutes)",
                "Pre-login security check validating IP blocks, user locks, and CAPTCHA before session creation",
            ],
        },
        {
            id: "api-gateway",
            title: "API Gateway",
            subtitle: "Programmatic credential access with OAuth 2.0, client-certificate (mTLS), and HMAC security tiers.",
            guessStages: ["Exchange", "Secure"] as GuessStageName[],
            guessEmphasis: ["Exchange", "Secure"] as GuessStageName[],
            items: [
                "Global API access toggle for instant exposure control",
                "Three security tiers: Standard (OAuth 2.0), Secure (+ mTLS), Enterprise (+ HMAC)",
                "OAuth 2.0 Client Credentials flow with encrypted client secrets",
                "Client certificate (mTLS) thumbprint binding, verified through your TLS-terminating gateway",
                "HMAC request signature validation with timing-safe comparison",
                "Configurable token validity per client",
                "Per-endpoint rate limiting with sliding window enforcement",
                "Optional rate limit response headers (X-RateLimit-Limit, Remaining, Reset)",
                "Application and environment scope enforcement per API client",
                "Comprehensive API activity logging with unique request ID tracing",
                "Rate limit violations feed into IP abuse escalation model",
                "Client secret expiry tracking for rotation reminders",
            ],
        },
        {
            id: "audit-compliance",
            title: "Audit & Compliance",
            subtitle: "Detailed, differential audit logs with structured JSON output for every state change.",
            guessStages: ["Govern", "Secure"] as GuessStageName[],
            guessEmphasis: ["Govern", "Secure"] as GuessStageName[],
            items: [
                "Transactional audit logging for all state-changing operations",
                "Differential auditing with structured before/after change tracking",
                "Automatic sensitive data sanitization in audit records",
                "Login activity logging with outcome, category, reason code, and risk classification",
                "Risk level derivation: Blocked → High, MFA failure → Medium, Standard failure → Low",
                "Login log archival to cold storage with batch traceability",
                "Structured JSON log output formatted for security monitoring ingestion (Splunk, Datadog, CloudWatch compatible)",
                "Configurable personal credential audit policy",
                "Audit throttling for repeated forbidden-access attempts to prevent log flooding",
            ],
        },
        {
            id: "external-vendor-access",
            title: "External Vendor Access",
            subtitle: "Time-bound, scope-limited credential access for third-party vendors and partners.",
            guessStages: ["Govern", "Exchange"] as GuessStageName[],
            guessEmphasis: ["Govern", "Exchange"] as GuessStageName[],
            items: [
                "External user flag with vendor organization identification",
                "Access type control: API or Portal modes",
                "Time-bound access windows with automatic session termination on expiry within CredSecure",
                "Credential-level scoping — vendors see only explicitly shared credential IDs without altering credentials in connected systems",
                "Category and environment scoping for external users",
                "Route-level restrictions blocking admin, settings, and internal features",
                "External invite flow with pre-configured scope and vendor metadata",
                "Search isolation preventing external users from discovering internal users",
            ],
        },
        {
            id: "one-time-secret-sharing",
            title: "One-Time Secret Sharing",
            subtitle: "Ephemeral, self-destructing secrets shared by link or email with configurable TTL.",
            guessStages: ["Exchange", "Secure"] as GuessStageName[],
            guessEmphasis: ["Exchange", "Secure"] as GuessStageName[],
            items: [
                "Ephemeral encrypted secrets with configurable maximum view count",
                "Time-to-live (TTL) in hours with automatic expiry",
                "Two sharing methods: Link (copy URL) or Email (branded email with link)",
                "Two-step reveal flow — metadata shown first, explicit click required to decrypt",
                "Manual revocation by creator or administrator",
                "Bulk cleanup utility for expired and revoked secrets",
                "Public access links work without authentication",
                "RBAC-protected creation and management",
            ],
        },
        {
            id: "custom-branding-whitelabeling",
            title: "Custom Branding & Whitelabeling",
            subtitle: "White-label the platform with your logo, colors, and application name.",
            items: [
                "Configurable application name displayed across the entire platform",
                "Company name for footer and branding contexts",
                "Custom logo upload (Base64, max 500KB) displayed in header, login, and emails",
                "Theme color configuration for UI accent customization",
                "Dynamic email branding — all automated emails pull logo and app name",
                "Dynamic sender identity formatted with application name",
            ],
        },
        {
            id: "database-management",
            title: "Database Management",
            subtitle: "Schema drift detection, one-click sync, and connection health visibility.",
            guessStages: ["Store"] as GuessStageName[],
            guessEmphasis: ["Store"] as GuessStageName[],
            items: [
                "Database info panel: type, host, port, user, SSL status, connection latency",
                "Automated schema drift detection comparing definitions against live database",
                "Detection of missing tables, missing columns, and orphaned tables",
                "One-click schema synchronization from the administration interface",
                "Boot-time auto-sync for zero-downtime deployments",
                "Multi-path schema resolution for AWS Amplify and various deployment topologies",
            ],
        },
        {
            id: "licensing-system-governance",
            title: "Licensing & System Governance",
            subtitle: "Cryptographically signed license enforcement with graceful degradation and user limits.",
            guessStages: ["Govern", "Secure"] as GuessStageName[],
            guessEmphasis: ["Govern", "Secure"] as GuessStageName[],
            items: [
                "Encrypted license parameter storage with individual key-value encryption",
                "Cryptographic signature verification preventing offline tampering",
                "Five license states: Valid, Grace, Locked, Unactivated, Compromised",
                "Graceful degradation with grace period alerts before capability restriction",
                "User limit enforcement against license-defined active user counts",
                "In-memory license cache for sub-200ms authorization checks",
                "Boot-time license evaluation via server startup hooks",
                "Milestone-based alert logging to prevent duplicate notifications",
            ],
        },
    ];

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
                        "@id": "https://getcredsecure.com/features#webpage",
                        "url": "https://getcredsecure.com/features",
                        "name": "Enterprise Credential Security Features | CredSecure",
                        "description": "Complete capability breakdown of CredSecure AES-256-GCM encryption, role-based access control, controlled API access, audit traceability, and provisioning.",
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
                                    "name": "Features",
                                    "item": "https://getcredsecure.com/features"
                                }
                            ]
                        }
                    })
                }}
            />

            <main className="relative z-10 pt-16">

                {/* Redesigned Features Hero */}
                <section className="relative py-14 sm:py-18 lg:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
                    {/* Ambient Cyber Lighting: Blue & Neon Red dual glow */}
                    <div className="absolute top-1/4 -right-16 w-96 h-96 bg-[#ff2257]/10 rounded-full blur-[110px] pointer-events-none -z-10" />
                    <div className="absolute top-10 left-10 w-80 h-80 bg-blue-600/12 rounded-full blur-[100px] pointer-events-none -z-10" />

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
                        
                        {/* Left Content Column */}
                        <div className="lg:col-span-7 space-y-5 text-left">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#ff2257]/10 border border-[#ff2257]/30 shadow-[0_0_15px_rgba(255,34,87,0.15)]">
                                <Layers className="w-3.5 h-3.5 text-[#ff2257]" />
                                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#ff3864] dark:text-[#ff4d79]">
                                    FEATURES
                                </span>
                            </div>

                            <h1 className="text-2xl sm:text-3xl lg:text-[2.65rem] font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.25] max-w-2xl">
                                <div>Everything You Need to Control</div>
                                <div className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-[#ff2257] to-cyan-400 dark:from-blue-400 dark:via-[#ff3864] dark:to-cyan-300 mt-1">
                                    Credential Operations.
                                </div>
                            </h1>

                            <p className="text-base sm:text-lg text-slate-650 dark:text-slate-300 leading-relaxed max-w-xl">
                                From secure storage and access control to API security, audit, vendor access and credential provisioning, CredSecure brings the capabilities needed to manage credential operations in one governed platform.
                            </p>

                            {/* CTA Actions */}
                            <div className="flex flex-wrap items-center gap-4 pt-2">
                                <SmoothScrollAnchor href="#quick-feature-navigator">
                                    <Button className="h-11 px-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-[#ff2257] hover:from-blue-500 hover:via-indigo-500 hover:to-[#ff3864] text-white text-xs sm:text-sm font-semibold rounded-lg shadow-lg shadow-[#ff2257]/20 hover:shadow-[0_0_28px_rgba(255,34,87,0.45)] border border-[#ff2257]/30 transition-all inline-flex items-center gap-2 cursor-pointer">
                                        Explore Capabilities
                                        <ArrowDown className="w-4 h-4" />
                                    </Button>
                                </SmoothScrollAnchor>

                                <Link href="/request-demo">
                                    <Button variant="outline" className="h-11 px-6 border-slate-300 dark:border-white/10 hover:border-blue-500/40 hover:bg-blue-500/5 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-semibold rounded-lg transition-all cursor-pointer">
                                        Request Demo
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Right Column: Capability Map Visual */}
                        <div className="lg:col-span-5">
                            <CapabilityMapVisual />
                        </div>

                    </div>
                </section>

                {/* Features Section (Navigator Carousel + Single-Open Accordion) */}
                <FeaturesSection modules={featureModules} />

                {/* CTA */}
                <section className="py-20 relative overflow-hidden border-t border-slate-200 dark:border-white/[0.06] bg-gradient-to-b from-transparent via-[#ff2257]/[0.02] to-transparent">
                    {/* Ambient Neon Red Cyber Glow */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#ff2257]/10 rounded-full blur-[130px] pointer-events-none" />

                    <div className="max-w-2xl mx-auto px-4 text-center relative z-10">
                        <div className="inline-block px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest text-[#ff3864] bg-[#ff2257]/10 border border-[#ff2257]/30 shadow-[0_0_15px_rgba(255,34,87,0.15)] font-bold mb-4">
                            Active Platform Capabilities
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-4 text-slate-900 dark:text-white">
                            See These Capabilities in Action
                        </h2>
                        <p className="text-sm text-slate-650 dark:text-slate-400 mb-8 leading-relaxed">
                            Schedule a walkthrough tailored to the modules most relevant to your credential governance requirements.
                        </p>
                        <Link href="/request-demo">
                            <Button className="h-11 px-8 bg-gradient-to-r from-blue-600 via-indigo-600 to-[#ff2257] hover:from-blue-500 hover:to-[#ff3864] text-white text-sm font-semibold rounded-lg shadow-lg shadow-[#ff2257]/25 hover:shadow-[0_0_30px_rgba(255,34,87,0.5)] border border-[#ff2257]/30 transition-all inline-flex items-center gap-2 cursor-pointer">
                                Request Demo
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
