import Link from "next/link";
import { ArticlePage } from "@/components/marketing/ArticlePage";
import { constructMetadata } from "@/lib/seo";

const path = "/use-cases/application-credential-provisioning";
const title = "Application Credential Provisioning";
const description = "Give applications the credentials they need at startup or deployment through an API, without emailing .env files or leaving copies on servers and laptops.";

export const metadata = constructMetadata({ title, description, path });

export default function ApplicationCredentialProvisioningPage() {
    return (
        <ArticlePage
            path={path}
            title={title}
            description={description}
            published="2026-12-30"
            schemaType="WebPage"
            parent={{ label: "Use Cases", href: "/use-cases" }}
            intro="Application credential provisioning means giving an application the passwords, tokens and configuration it needs to run. With CredSecure, the application fetches them itself through an API, so nobody has to pass a .env file around."
            related={[
                { label: "What is credential governance?", href: "/guides/what-is-credential-governance" },
                { label: "SAP Credential Store vs CredSecure: which do you need?", href: "/guides/sap-credential-store-vs-credsecure" },
                { label: "All CredSecure use cases", href: "/use-cases" },
            ]}
        >
            <h2>The problem with sharing .env files</h2>
            <p>
                A new server needs a database password, so someone sends the .env file. The deployment works, and the file stays in a mailbox, a chat history and a downloads folder. Six months later the password changes, and nobody knows how many copies need replacing.
            </p>

            <h2>How runtime retrieval works</h2>
            <ol>
                <li><strong>Register.</strong> An administrator stores the credential or configuration file in CredSecure, with its category and environment.</li>
                <li><strong>Create an API client.</strong> The application gets its own identity, limited to the categories and environments it needs. Downloading files is a separate permission.</li>
                <li><strong>Authenticate.</strong> At startup or deployment, the application exchanges its client ID and secret for a short-lived access token.</li>
                <li><strong>Retrieve.</strong> It requests the credential. CredSecure checks the client&apos;s permissions before returning anything.</li>
                <li><strong>Record.</strong> The request is logged, whether it was allowed or refused.</li>
            </ol>

            <h2>Choose the level of protection</h2>
            <div className="overflow-x-auto">
                <table>
                    <thead>
                        <tr><th>Tier</th><th>What the application must present</th></tr>
                    </thead>
                    <tbody>
                        <tr><td><strong>Standard</strong></td><td>OAuth 2.0 client credentials</td></tr>
                        <tr><td><strong>Secure</strong></td><td>OAuth 2.0 and a client certificate, checked through your TLS gateway</td></tr>
                        <tr><td><strong>Enterprise</strong></td><td>OAuth 2.0, a client certificate and a signed request (HMAC)</td></tr>
                    </tbody>
                </table>
            </div>

            <h2>What changes when a credential is updated</h2>
            <p>
                You update it once in CredSecure. Each application receives the new value the next time it asks, usually at its next restart or deployment. An application that is already running keeps the old value until then, so plan the restart along with the change.
            </p>

            <h2>What you still need to protect</h2>
            <p>
                The application needs one secret to prove who it is: its API client secret. Keep it in your platform&apos;s protected settings and out of your source code. The benefit is that you protect one limited secret per application, and you can disable that client without changing every credential behind it.
            </p>

            <h2>Where it fits</h2>
            <ul>
                <li><strong>Application servers</strong> that load their configuration at startup.</li>
                <li><strong>CI/CD pipelines</strong> that need credentials during a deployment.</li>
                <li><strong>Vendor-run deployments</strong> where you want to avoid sending production passwords to the installer.</li>
            </ul>
            <p>
                Your application or deployment script makes the API calls, so expect a small amount of integration work. See <Link href="/integrations">integrations and APIs</Link> for the available options.
            </p>
        </ArticlePage>
    );
}
