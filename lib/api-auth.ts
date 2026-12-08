import { SignJWT, jwtVerify } from "jose";
import crypto from "crypto";

// ── API JWT SECRET VALIDATION ────────────────────────────────────────────────
// Must NOT throw at module load \u2014 Edge Runtime crash would affect all routes.
// Logs prominently and uses a random per-boot secret so every API token
// verification fails with 401 (safe degraded state) instead of 500.
function resolveApiJwtSecret(): string {
  const secret = process.env.API_JWT_SECRET || process.env.MASTER_KEY;
  if (secret) return secret;

  const isSetupMode =
    String(process.env.SETUP_MODE || '').trim().toLowerCase() === 'true';

  if (isSetupMode) {
    return 'credsecure-setup-mode-api-placeholder-not-for-production-use';
  }

  console.error(
    '\n🔴 [CredSecure] CRITICAL: API_JWT_SECRET or MASTER_KEY is not configured.\n' +
    '   All API token generation and verification will fail (401 Unauthorized).\n' +
    '   Set API_JWT_SECRET in AWS Amplify (or your local .env) and redeploy.\n'
  );
  return `credsecure-misconfigured-api-${Math.random().toString(36).slice(2)}-${Date.now()}`;
}
// ─────────────────────────────────────────────────────────────────────────────

const JWT_SECRET = resolveApiJwtSecret();
const secretKey = new TextEncoder().encode(JWT_SECRET);


export interface ApiClientContext {
  clientId: string;
  scopes: {
    applications: string[];
    environments: string[];
    credentialTypes: string[];
    accessMode: string;
  };
}

export async function generateApiJwt(client: any): Promise<string> {
  const payload = {
    clientId: client.clientId,
    scopes: typeof client.scopes === 'string' ? JSON.parse(client.scopes) : client.scopes,
  };

  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${client.tokenValiditySeconds || 300}s`)
    .sign(secretKey);

  return token;
}

export async function verifyApiJwt(token: string): Promise<ApiClientContext | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload as unknown as ApiClientContext;
  } catch (error) {
    console.error("JWT Verification failed", error);
    return null;
  }
}

export function validateApiHmacContext(reqUrl: string, signature: string, timestamp: string, clientSecret: string): boolean {
  // Check timestamp validity (e.g., within 5 minutes)
  const timeDiff = Math.abs(Date.now() - parseInt(timestamp, 10));
  if (timeDiff > 5 * 60 * 1000) return false;

  const dataToSign = `${reqUrl}:${timestamp}`;
  const expectedSignature = crypto
    .createHmac("sha256", clientSecret)
    .update(dataToSign)
    .digest("hex");

  // Time-safe comparison
  try {
    return crypto.timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expectedSignature, 'hex'));
  } catch(e) {
      return signature === expectedSignature;
  }
}

export function getApiDynamicBaseUrl(req: Request): string {
  const url = new URL(req.url);
  const protocol = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  
  if (process.env.API_BASE_URL) {
    return process.env.API_BASE_URL;
  }
  return `${protocol}://${host}`;
}

/**
 * Client-certificate (mTLS) check for SECURE and ENTERPRISE clients.
 *
 * The app never sees the TLS certificate itself. A proxy in front of it must
 * check the certificate and pass the result in x-client-verify and
 * x-client-fingerprint. Any caller can send those headers too, so they are only
 * believed when the request also carries x-mtls-proxy-secret matching the
 * MTLS_PROXY_SECRET setting, which only that proxy knows. Without that setting,
 * certificate-based clients are refused.
 */
export type ClientCertificateResult =
  | { ok: true; thumbprint: string }
  | { ok: false; status: number; error: string; reason: string };

export function checkClientCertificate(req: Request, registeredThumbprint: string | null | undefined): ClientCertificateResult {
  const proxySecret = process.env.MTLS_PROXY_SECRET?.trim();
  if (!proxySecret) {
    return { ok: false, status: 403, error: "This client requires a client certificate, but certificate checking is not set up on this server. Please contact your administrator.", reason: "MTLS_PROXY_SECRET is not configured" };
  }

  const sent = Buffer.from(req.headers.get("x-mtls-proxy-secret") || "");
  const expected = Buffer.from(proxySecret);
  if (sent.length !== expected.length || !crypto.timingSafeEqual(sent, expected)) {
    return { ok: false, status: 401, error: "Client certificate could not be verified.", reason: "Request did not come through the certificate-checking proxy" };
  }
  if (req.headers.get("x-client-verify") !== "SUCCESS") {
    return { ok: false, status: 401, error: "Client certificate could not be verified.", reason: "Proxy reported the certificate as not verified" };
  }

  const clean = (v: string | null | undefined) => (v || "").replace(/:/g, "").trim().toLowerCase();
  const thumbprint = clean(req.headers.get("x-client-fingerprint"));
  if (!thumbprint) {
    return { ok: false, status: 403, error: "Missing required client certificate.", reason: "No certificate fingerprint from proxy" };
  }
  if (!clean(registeredThumbprint)) {
    return { ok: false, status: 403, error: "This client has no registered certificate.", reason: "Client lacks a registered thumbprint" };
  }
  if (thumbprint !== clean(registeredThumbprint)) {
    return { ok: false, status: 403, error: "Invalid client certificate.", reason: "Certificate fingerprint mismatch" };
  }
  return { ok: true, thumbprint };
}
