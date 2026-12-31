import Link from "next/link";
import { Mail, MapPin, Phone, Linkedin } from "lucide-react";

interface MarketingFooterProps {
    applicationName: string;
    companyName: string;
}

export function MarketingFooter({ applicationName, companyName }: MarketingFooterProps) {
    return (
        <footer className="border-t border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-[#020617]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto] gap-8 lg:gap-12 xl:gap-20">
                    {/* Brand Column: as tall as the link columns, so the address ends level with the last link */}
                    <div className="flex flex-col justify-between gap-4 lg:gap-2">
                        <div className="flex items-center">
                            <img
                                src="/full-logo.png"
                                alt="CredSecure By INNODHEE Logo"
                                className="h-[58px] sm:h-[68px] object-contain"
                            />
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg leading-relaxed font-normal">
                            Operational credential governance infrastructure for enterprises managing application credentials, service accounts, and integration ecosystems.
                        </p>
                        <div className="flex items-start gap-2.5">
                            <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                            <div className="text-sm">
                                <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Registered Office</span>
                                <address className="not-italic text-slate-700 dark:text-slate-300 font-medium">
                                    Unit 101, Oxford Towers, 139/88, HAL Old Airport Rd,{" "}<br className="hidden sm:block" />
                                    Kodihalli, Bangalore, Karnataka 560008, India
                                </address>
                            </div>
                        </div>
                    </div>

                    {/* Product Links */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                            Product
                        </h4>
                        <ul className="space-y-2.5">
                            <li>
                                <Link
                                    href="/platform"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Platform
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/features"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Features
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/integrations"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Integrations
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/security"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Security
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Solutions Links */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                            Solutions
                        </h4>
                        <ul className="space-y-2.5">
                            <li>
                                <Link
                                    href="/use-cases"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Use Cases
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/use-cases/application-credential-provisioning"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Application Credentials
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/guides/what-is-credential-governance"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Credential Governance Guide
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/guides/sap-credential-store-vs-credsecure"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    SAP Credential Store Guide
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/request-demo"
                                    className="text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                >
                                    Request Demo
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Contact Us Column */}
                    <div className="space-y-3">
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                            Contact Us
                        </h4>
                        <ul className="space-y-3">
                            <li className="flex items-start gap-2.5">
                                <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                <div className="text-sm min-w-0">
                                    <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Email</span>
                                    <a
                                        href="mailto:credsecure@innodhee.com"
                                        className="text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium text-xs sm:text-[13px] xl:text-sm whitespace-nowrap block"
                                    >
                                        credsecure@innodhee.com
                                    </a>
                                </div>
                            </li>
                            <li className="flex items-start gap-2.5">
                                <Phone className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                <div className="text-sm">
                                    <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">Phone</span>
                                    <a
                                        href="tel:+917406663433"
                                        className="text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium"
                                    >
                                        +91-7406663433
                                    </a>
                                </div>
                            </li>
                            <li className="flex items-start gap-2.5">
                                <Linkedin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                                <div className="text-sm">
                                    <span className="text-xs text-slate-500 dark:text-slate-400 block font-medium">LinkedIn</span>
                                    <a
                                        href="https://www.linkedin.com/company/innodhee-services/?viewAsMember=true"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium inline-flex items-center gap-1"
                                    >
                                        Innodhee Services
                                    </a>
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Bottom Bar */}
                <div className="mt-12 pt-8 border-t border-slate-200 dark:border-white/[0.06]">
                    <div className="flex flex-col lg:flex-row-reverse justify-between items-start gap-4">
                        {/* Tagline & Legal Links */}
                        <div className="flex flex-col items-start lg:items-end space-y-2">
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-mono">
                                Credential Governance &middot; Access Traceability &middot; Operational Security
                            </p>

                            <div className="flex flex-wrap lg:justify-end items-center gap-x-2 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
                                <Link href="/privacy" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    Privacy Policy
                                </Link>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <Link href="/cookies" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    Cookie Policy
                                </Link>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <Link href="/terms" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    Terms of Use
                                </Link>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <Link href="/data-protection" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    Data Protection &amp; GDPR
                                </Link>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <Link href="/responsible-disclosure" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    Responsible Disclosure
                                </Link>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <Link href="/subprocessors" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    Subprocessors
                                </Link>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <Link href="/dpa" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    DPA
                                </Link>
                                <span className="text-slate-300 dark:text-slate-700">|</span>
                                <Link href="/security#trust-center" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors font-medium">
                                    Trust Center
                                </Link>
                            </div>
                        </div>

                        {/* Copyright */}
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium pt-0.5 lg:whitespace-nowrap">
                            &copy; {new Date().getFullYear()} {companyName || "Innodhee Services Pvt. Ltd."} All rights reserved.
                        </p>
                    </div>
                </div>
            </div>
        </footer>
    );
}
