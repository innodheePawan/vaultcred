import { auth } from "@/lib/auth";
import { getSystemSettings } from "@/lib/actions/settings";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { RequestDemoForm } from "./RequestDemoForm";
import { FloatingCredentialWidget } from "@/components/shared/FloatingCredentialWidget";
import { constructMetadata } from "@/lib/seo";

export const metadata = constructMetadata({
    title: "Request a Demo",
    description: "Request a live demonstration of CredSecure operational credential governance platform for SAP and enterprise applications.",
    path: "/request-demo",
});

export default async function RequestDemoPage() {
    const session = await auth();
    const settings = await getSystemSettings();

    return (
        <div className="relative min-h-screen bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-slate-50 font-sans">
            <MarketingNavbar
                applicationName={settings.applicationName || "CredSecure"}
                isLoggedIn={!!session?.user}
            />

            <main className="relative z-10 pt-16">
                <section className="relative pt-16 pb-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
                    {/* Ambient Cyber Lighting */}
                    <div className="absolute top-1/4 -right-16 w-96 h-96 bg-[#ff2257]/10 rounded-full blur-[110px] pointer-events-none -z-10" />
                    <div className="absolute top-10 left-10 w-80 h-80 bg-blue-600/12 rounded-full blur-[100px] pointer-events-none -z-10" />

                    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                        {/* Left: Copy */}
                        <div className="space-y-6 pt-4">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#ff2257]/10 border border-[#ff2257]/30 shadow-[0_0_15px_rgba(255,34,87,0.15)]">
                                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#ff3864] dark:text-[#ff4d79]">
                                    ENTERPRISE DEMO
                                </span>
                            </div>

                            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                                See Credential Governance in Action
                            </h1>
                            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                                See how CredSecure governs, updates, exchanges, stores and secures credentials across your operational environment.
                            </p>

                            <div className="space-y-4 pt-4">
                                {[
                                    "Guided walkthrough of governance workflows",
                                    "Architecture overview for your environment",
                                    "SAP, API, and vendor access use case mapping",
                                    "Deployment and integration planning",
                                ].map((item, idx) => (
                                    <div key={idx} className="flex items-start gap-3">
                                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500/60 mt-2 shrink-0" />
                                        <span className="text-sm text-slate-605 dark:text-slate-400">{item}</span>
                                    </div>
                                ))}
                            </div>

                            <div className="pt-6 border-t border-slate-200 dark:border-white/[0.06]">
                                <p className="text-xs text-slate-605 dark:text-slate-600 leading-relaxed">
                                    Typically scheduled within 2 business days. Tailored to your operational environment and governance requirements.
                                </p>
                            </div>
                        </div>

                        {/* Right: Form */}
                        <RequestDemoForm />
                    </div>
                </section>

                {/* Highlights Section */}
                <section className="border-t border-slate-200 dark:border-white/[0.06] bg-slate-100/50 dark:bg-white/[0.01] py-12 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-5xl mx-auto">
                        <h2 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-6 text-center">
                            Platform Highlights
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {[
                                {
                                    title: "Cryptographic Vaulting",
                                    desc: "AES-256-GCM record-level encryption with isolated storage for absolute confidentiality."
                                },
                                {
                                    title: "Access Governance",
                                    desc: "Many-to-many IAM mapping, scopes enforcement, and user context validation."
                                },
                                {
                                    title: "Complete Audits",
                                    desc: "Detailed activity trails recording every view, creation, and modification."
                                }
                            ].map((item, idx) => (
                                <div key={idx} className="p-5 rounded-lg border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-white/[0.02]">
                                    <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">{item.title}</h3>
                                    <p className="text-[11px] text-slate-600 dark:text-slate-500 leading-relaxed">{item.desc}</p>
                                </div>
                            ))}
                        </div>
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
