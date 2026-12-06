import { auth } from "@/lib/auth";
import { getSystemSettings } from "@/lib/actions/settings";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { ContactUsForm } from "./ContactUsForm";
import { FloatingCredentialWidget } from "@/components/shared/FloatingCredentialWidget";
import { Mail, Phone, Linkedin, ExternalLink, ShieldCheck, Clock, MessageSquare, Building2, ArrowUpRight } from "lucide-react";
import { constructMetadata } from "@/lib/seo";

export const metadata = constructMetadata({
    title: "Contact Us",
    description: "Contact Innodhee Services for enterprise credential governance inquiries, support, and deployment details.",
    path: "/contact-us",
});

export default async function ContactUsPage() {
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

                    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
                        {/* Left Column: Contact Details & Copy */}
                        <div className="space-y-6 pt-2">
                            <div>
                                <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-semibold bg-[#ff2257]/10 text-[#ff3864] dark:text-[#ff4d79] border border-[#ff2257]/30 shadow-[0_0_12px_rgba(255,34,87,0.15)] mb-4">
                                    <MessageSquare className="w-3.5 h-3.5 text-[#ff2257]" />
                                    Customer Support & Sales
                                </span>
                                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                                    Get in Touch with Our Team
                                </h1>
                                <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                                    Have questions regarding CredSecure platform capabilities, pricing, enterprise deployment, or technical support? We are ready to assist you.
                                </p>
                            </div>

                            {/* Direct Contact Cards */}
                            <div className="space-y-3 pt-1">
                                {/* Email Us - Featured Primary Channel */}
                                <a
                                    href="mailto:customer-support@getcredsecure.com"
                                    className="group relative block p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] hover:bg-blue-50/40 dark:hover:bg-white/[0.04] hover:border-blue-500/40 dark:hover:border-blue-500/40 transition-all duration-200 shadow-xs hover:shadow-md"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="flex items-start gap-3.5 min-w-0">
                                            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                <Mail className="w-5 h-5" />
                                            </div>
                                            <div className="min-w-0 space-y-1">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                                        Email Us
                                                    </span>
                                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                                        Response within 2 hours
                                                    </span>
                                                </div>
                                                <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate">
                                                    customer-support@getcredsecure.com
                                                </p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    Direct channel for inquiries, enterprise architecture & security support
                                                </p>
                                            </div>
                                        </div>
                                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/[0.05] flex items-center justify-center text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:bg-blue-500/10 transition-colors shrink-0 mt-0.5">
                                            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                        </div>
                                    </div>
                                </a>

                                {/* Secondary Contact Options: Call & LinkedIn */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <a
                                        href="tel:+917406663433"
                                        className="group block p-4 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] hover:bg-slate-50/80 dark:hover:bg-white/[0.04] hover:border-emerald-500/40 dark:hover:border-emerald-500/40 transition-all duration-200 shadow-xs hover:shadow-md"
                                    >
                                        <div className="flex items-start gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                <Phone className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0 space-y-0.5">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                                    Call Us
                                                </span>
                                                <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors truncate">
                                                    +91-7406663433
                                                </p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    Mon &ndash; Fri, 9 AM &ndash; 7 PM IST
                                                </p>
                                            </div>
                                        </div>
                                    </a>

                                    <a
                                        href="https://www.linkedin.com/company/innodhee-services/?viewAsMember=true"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group block p-4 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] hover:bg-slate-50/80 dark:hover:bg-white/[0.04] hover:border-sky-500/40 dark:hover:border-sky-500/40 transition-all duration-200 shadow-xs hover:shadow-md"
                                    >
                                        <div className="flex items-start gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                                                <Linkedin className="w-4 h-4" />
                                            </div>
                                            <div className="min-w-0 space-y-0.5">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                                                    LinkedIn
                                                </span>
                                                <p className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-sky-600 dark:hover:text-sky-400 transition-colors inline-flex items-center gap-1 truncate">
                                                    Innodhee Services
                                                    <ExternalLink className="w-3 h-3 text-slate-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                                </p>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                    Official LinkedIn Page
                                                </p>
                                            </div>
                                        </div>
                                    </a>
                                </div>

                                {/* Operating Entity */}
                                <div className="p-4 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.02] shadow-xs">
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
                                            <Building2 className="w-4.5 h-4.5" />
                                        </div>
                                        <div className="min-w-0 space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                                    Operating Entity
                                                </span>
                                            </div>
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                                                Innodhee Services Pvt Ltd
                                            </p>
                                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                                Enterprise Security &middot; Credential Governance
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Service Highlights */}
                            <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/[0.06]">
                                {[
                                    "Dedicated technical architecture & solution guidance",
                                    "Enterprise deployment on-premise & hybrid support",
                                    "SAP Basis, API Security & Credential Governance audit readiness",
                                ].map((item, idx) => (
                                    <div key={idx} className="flex items-start gap-3">
                                        <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                                        <span className="text-sm text-slate-600 dark:text-slate-400">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Right Column: Contact Us Form */}
                        <div>
                            <ContactUsForm />
                        </div>
                    </div>
                </section>

                {/* Highlights Section */}
                <section className="border-t border-slate-200 dark:border-white/[0.06] bg-slate-100/50 dark:bg-white/[0.01] py-12 px-4 sm:px-6 lg:px-8">
                    <div className="max-w-5xl mx-auto">
                        <h2 className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-6 text-center">
                            Our Support Commitments
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {[
                                {
                                    title: "Rapid Response Guarantee",
                                    desc: "All inquiries receive a qualified response from our technical team within 2 business hours."
                                },
                                {
                                    title: "Security Consultation",
                                    desc: "Get expert advice on structuring zero-trust credential rotation and access traceability."
                                },
                                {
                                    title: "Full Confidentiality",
                                    desc: "Your organization details and infrastructure requirements remain completely confidential under strict NDA standards."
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
