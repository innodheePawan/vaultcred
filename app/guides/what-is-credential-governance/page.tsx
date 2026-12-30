import Link from "next/link";
import { ArticlePage } from "@/components/marketing/ArticlePage";
import { constructMetadata } from "@/lib/seo";

const path = "/guides/what-is-credential-governance";
const title = "What Is Credential Governance?";
const description = "Credential governance explained: what it covers, how it differs from a password vault, and a practical checklist for passwords, API keys and service accounts.";

export const metadata = constructMetadata({ title, description, path });

export default function CredentialGovernanceGuide() {
    return (
        <ArticlePage
            path={path}
            title={title}
            description={description}
            published="2026-12-30"
            intro="Credential governance is the set of rules, responsibilities and records that control how an organization's passwords, API keys, certificates and service accounts are created, accessed, updated and retired."
            related={[
                { label: "SAP Credential Store vs CredSecure: which do you need?", href: "/guides/sap-credential-store-vs-credsecure" },
                { label: "Application credential provisioning without shared .env files", href: "/use-cases/application-credential-provisioning" },
                { label: "The CredSecure platform", href: "/platform" },
            ]}
        >
            <p>
                Storing a password safely answers one question: is it protected? Governance answers the ones that come up later. Who can see it? Who used it last month? When does it expire, and what stops working if nobody notices?
            </p>

            <h2>Credential governance vs a password vault</h2>
            <p>
                A vault is a secure place to keep secrets. Governance is how you run what is inside it. Most teams need both, and many products offer some of each.
            </p>
            <div className="overflow-x-auto">
                <table>
                    <thead>
                        <tr><th>Question</th><th>Secure storage</th><th>Governance</th></tr>
                    </thead>
                    <tbody>
                        <tr><td>Is the secret encrypted?</td><td>Yes, this is its main job</td><td>Assumes it</td></tr>
                        <tr><td>Who should have access?</td><td>Applies the permissions it is given</td><td>Decides them, and reviews them regularly</td></tr>
                        <tr><td>What happens before it expires?</td><td>May store the date</td><td>Makes sure someone is warned and acts</td></tr>
                        <tr><td>What did people do with it?</td><td>May keep a log</td><td>Reviews the log and can explain it to an auditor</td></tr>
                    </tbody>
                </table>
            </div>

            <h2>What credential governance covers</h2>
            <h3>1. Inventory</h3>
            <p>
                You cannot govern a credential you do not know about. Start with a single list that shows what each credential is, which application it belongs to and which environment it is used in.
            </p>
            <h3>2. Ownership</h3>
            <p>
                Every credential needs a person or team responsible for it. Service accounts are the usual gap, because they belong to a system and not to a person who can be asked.
            </p>
            <h3>3. Access</h3>
            <p>
                People and applications should reach only the credentials their work requires. Access for vendors and short-term projects should have an end date from the first day.
            </p>
            <h3>4. Lifecycle</h3>
            <p>
                Credentials are created, updated, expire and are retired. Tracking expiry dates early turns an outage into a planned change.
            </p>
            <h3>5. Audit trail</h3>
            <p>
                Record who viewed, changed or retrieved each credential, and when. Individual accounts matter here: a shared login cannot tell you who used it.
            </p>

            <h2>Signs that you need it</h2>
            <ul>
                <li>Passwords or .env files are sent by email or chat.</li>
                <li>Credentials are listed in a spreadsheet that several people have copied.</li>
                <li>An integration has failed because a certificate or key expired unnoticed.</li>
                <li>Nobody is sure whether a former vendor still has access.</li>
                <li>Answering an audit question means asking around.</li>
            </ul>

            <h2>A checklist to get started</h2>
            <ol>
                <li>List the credentials used by your most critical production integrations.</li>
                <li>Name a responsible team for each one.</li>
                <li>Record its environment and expiry date.</li>
                <li>Remove access that is no longer needed, starting with vendors.</li>
                <li>Move the credentials out of email, chat and spreadsheets, then change any that were shared there.</li>
                <li>Set alerts ahead of each expiry date.</li>
                <li>Review access on a fixed schedule, such as every quarter.</li>
            </ol>
            <p>
                Do this for one important system first. A complete list for one application is more useful than a partial list for twenty.
            </p>

            <h2>How CredSecure helps</h2>
            <p>
                CredSecure stores passwords, OAuth credentials, tokens, keys and certificates, files and secure notes in one place, organized by category and environment. Access is set by role and scope, vendor accounts can have an end date, expiry alerts go out by email, and access and changes are logged.
            </p>
            <p>
                It does not replace your policies. You still decide who owns a credential and how often it should change. See the <Link href="/features">full list of features</Link> or <Link href="/security">how credentials are protected</Link>.
            </p>
        </ArticlePage>
    );
}
