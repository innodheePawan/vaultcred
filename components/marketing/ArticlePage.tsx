import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { auth } from "@/lib/auth";
import { getSystemSettings } from "@/lib/actions/settings";
import { MarketingNavbar } from "@/components/marketing/MarketingNavbar";
import { MarketingFooter } from "@/components/marketing/MarketingFooter";
import { Button } from "@/components/ui/button";

interface ArticlePageProps {
    path: string;
    title: string;
    description: string;
    intro: string;
    published: string; // YYYY-MM-DD
    schemaType?: "Article" | "WebPage";
    parent?: { label: string; href: string };
    related: { label: string; href: string }[];
    children: React.ReactNode;
}

const BASE_URL = "https://getcredsecure.com";

const BODY_STYLES = [
    "space-y-6 text-base leading-relaxed text-slate-700 dark:text-slate-300",
    "[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-slate-900 dark:[&_h2]:text-white [&_h2]:pt-6",
    "[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-slate-900 dark:[&_h3]:text-white [&_h3]:pt-2",
    "[&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-2",
    "[&_strong]:font-semibold [&_strong]:text-slate-900 dark:[&_strong]:text-white",
    "[&_a]:text-blue-600 dark:[&_a]:text-blue-400 [&_a]:underline [&_a]:underline-offset-2",
    "[&_table]:w-full [&_table]:min-w-[36rem] [&_table]:text-sm [&_th]:text-left [&_th]:font-semibold [&_th]:text-slate-900 dark:[&_th]:text-white",
    "[&_th]:p-3 [&_td]:p-3 [&_td]:align-top [&_tr]:border-b [&_tr]:border-slate-200 dark:[&_tr]:border-white/10",
].join(" ");

export async function ArticlePage({
    path,
    title,
    description,
    intro,
    published,
    schemaType = "Article",
    parent,
    related,
    children,
}: ArticlePageProps) {
    const session = await auth();
    const settings = await getSystemSettings();

    const crumbs = [{ label: "Home", href: "/" }, ...(parent ? [parent] : []), { label: title, href: path }];
    const url = `${BASE_URL}${path}`;
    const jsonLd = {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": schemaType,
                "@id": `${url}#${schemaType.toLowerCase()}`,
                "url": url,
                "name": title,
                "headline": title,
                "description": description,
                "datePublished": published,
                "image": `${BASE_URL}/og-image.png?v=2`,
                "author": { "@id": `${BASE_URL}/#organization` },
                "publisher": { "@id": `${BASE_URL}/#organization` },
            },
            {
                "@type": "BreadcrumbList",
                "itemListElement": crumbs.map((crumb, idx) => ({
                    "@type": "ListItem",
                    "position": idx + 1,
                    "name": crumb.label,
                    "item": crumb.href === "/" ? BASE_URL : `${BASE_URL}${crumb.href}`,
                })),
            },
        ],
    };

    return (
        <div className="relative min-h-screen bg-slate-50 dark:bg-[#030712] text-slate-900 dark:text-slate-50 font-sans">
            <MarketingNavbar
                applicationName={settings.applicationName || "CredSecure"}
                isLoggedIn={!!session?.user}
            />
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

            <main className="relative z-10 pt-16">
                <article className="max-w-[48rem] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
                    <nav aria-label="Breadcrumb" className="text-sm text-slate-600 dark:text-slate-400 mb-6">
                        <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400">Home</Link>
                        {parent && (
                            <>
                                <span className="mx-2">/</span>
                                <Link href={parent.href} className="hover:text-blue-600 dark:hover:text-blue-400">{parent.label}</Link>
                            </>
                        )}
                    </nav>

                    <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900 dark:text-white">
                        {title}
                    </h1>
                    <p className="mt-6 text-lg leading-relaxed text-slate-600 dark:text-slate-300">{intro}</p>

                    <div className={`mt-6 ${BODY_STYLES}`}>{children}</div>

                    <aside className="mt-12 p-6 rounded-xl border border-slate-200 dark:border-white/[0.06] bg-white dark:bg-white/[0.02]">
                        <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-3">Read next</h2>
                        <ul className="space-y-2">
                            {related.map((link) => (
                                <li key={link.href}>
                                    <Link href={link.href} className="text-blue-600 dark:text-blue-400 hover:underline">
                                        {link.label}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </aside>

                    <div className="mt-10">
                        <Link href="/request-demo">
                            <Button className="h-11 px-6 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer">
                                Request a Demo
                                <ArrowRight className="w-4 h-4" />
                            </Button>
                        </Link>
                    </div>
                </article>
            </main>

            <MarketingFooter
                applicationName={settings.applicationName || "CredSecure"}
                companyName={settings.companyName || "Innodhee Services Pvt Ltd"}
            />
        </div>
    );
}
