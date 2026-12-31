import Link from "next/link";
import { ArticlePage } from "@/components/marketing/ArticlePage";
import { constructMetadata } from "@/lib/seo";

const path = "/guides/sap-credential-store-vs-credsecure";
const title = "SAP Credential Store vs CredSecure";
const description = "SAP Credential Store serves applications running on SAP BTP. CredSecure governs credentials used by people, vendors and applications. See which one you need.";

export const metadata = constructMetadata({ title: "SAP Credential Store Compared", description, path });

export default function SapCredentialStoreGuide() {
    return (
        <ArticlePage
            path={path}
            title={title}
            description={description}
            published="2026-12-30"
            intro="They solve different problems. SAP Credential Store gives applications running on SAP BTP a place to keep and retrieve their secrets. CredSecure helps teams control credentials that people, vendors and applications use across SAP and non-SAP systems."
            related={[
                { label: "What is credential governance?", href: "/guides/what-is-credential-governance" },
                { label: "Application credential provisioning without shared .env files", href: "/use-cases/application-credential-provisioning" },
                { label: "CredSecure integrations and APIs", href: "/integrations" },
            ]}
        >
            <h2>The short answer</h2>
            <ul>
                <li><strong>Choose SAP Credential Store</strong> if you are building an application on SAP BTP and it needs to read passwords or keys while it runs.</li>
                <li><strong>Choose CredSecure</strong> if people or vendors also handle the credentials, you need expiry alerts and an access record, or your systems are not all on BTP.</li>
                <li><strong>Use both</strong> if you have custom BTP applications and also need to manage integration credentials across teams.</li>
            </ul>

            <h2>What SAP Credential Store does</h2>
            <p>
                SAP describes it as a repository for passwords, keys and keyrings for applications that are running on SAP BTP. Applications use a REST API to retrieve credentials, for example to sign in to an external service. It is available in the Cloud Foundry and Kyma environments, and administrators manage it from the SAP BTP cockpit. (<a href="https://help.sap.com/docs/credential-store/sap-credential-store/what-is-sap-credential-store" target="_blank" rel="noopener noreferrer">SAP Help Portal</a>)
            </p>

            <h2>What CredSecure does</h2>
            <p>
                CredSecure is a separate web platform where teams register credentials, decide who can use them and see what happened to them. Applications can also retrieve the credentials they are permitted to use through its API.
            </p>

            <h2>Side by side</h2>
            <div className="overflow-x-auto">
                <table>
                    <thead>
                        <tr><th></th><th>SAP Credential Store</th><th>CredSecure</th></tr>
                    </thead>
                    <tbody>
                        <tr><td><strong>Main users</strong></td><td>Applications running on SAP BTP</td><td>IT, integration and security teams, vendors and applications</td></tr>
                        <tr><td><strong>What it holds</strong></td><td>Passwords, keys and keyrings</td><td>Passwords, OAuth credentials, tokens, keys and certificates, files and secure notes</td></tr>
                        <tr><td><strong>Where it fits</strong></td><td>Cloud Foundry and Kyma on SAP BTP</td><td>SAP and non-SAP applications</td></tr>
                        <tr><td><strong>How applications connect</strong></td><td>REST API, using a service binding or service key</td><td>REST API, using an API client limited to chosen categories and environments</td></tr>
                        <tr><td><strong>Encryption keys</strong></td><td>Keyrings, plus your own keys through SAP Data Custodian</td><td>Encrypts stored secrets with AES-256-GCM. It is not a key management service</td></tr>
                        <tr><td><strong>Vendor access</strong></td><td>Not described on SAP&apos;s overview page</td><td>External accounts with limited scope and an end date</td></tr>
                        <tr><td><strong>Expiry alerts</strong></td><td>Not described on SAP&apos;s overview page</td><td>Email alerts ahead of the expiry date</td></tr>
                    </tbody>
                </table>
            </div>
            <p className="text-sm">
                SAP details are from the SAP Help Portal overview page, checked in December 2026. SAP may offer more than that page describes, so check its current documentation before you decide.
            </p>

            <h2>What about SAP Integration Suite security material?</h2>
            <p>
                Integration flows usually read credentials from the security material stored in the Integration Suite tenant. That is a third place where credentials live, and someone has to keep it up to date.
            </p>
            <p>CredSecure can create and update these types of security material in SAP BTP Integration Suite for you:</p>
            <ul>
                <li>User credentials</li>
                <li>OAuth2 client credentials</li>
                <li>Secure parameters</li>
            </ul>
            <p>
                A vendor can enter a credential in CredSecure, and it can be delivered to the tenant without an administrator copying it by hand. Certificates and key pairs are not part of this delivery today. See the <Link href="/use-cases#btp-security-material-provisioning">BTP security material use case</Link>.
            </p>

            <h2>Questions to ask before you choose</h2>
            <ol>
                <li>Who needs the credential: an application, a person or both?</li>
                <li>Do all the systems involved run on SAP BTP?</li>
                <li>Do vendors need to provide or use credentials?</li>
                <li>Who is warned before a credential expires?</li>
                <li>Can you show an auditor who accessed it?</li>
            </ol>
            <p>
                If your answers point only to applications on BTP, SAP&apos;s own service is the natural starting point. If they involve people, vendors or other systems, <Link href="/contact-us">talk to us</Link> about your setup.
            </p>
            <p className="text-sm">
                SAP, SAP BTP and other SAP product names are trademarks of SAP SE or its affiliates. CredSecure is an independent product of Innodhee Services Pvt. Ltd.
            </p>
        </ArticlePage>
    );
}
