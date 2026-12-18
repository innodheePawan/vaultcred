import fs from 'fs';
import path from 'path';

/**
 * Reads the PGP public key from the local file system.
 * The key is stored in a static file to avoid GitHub secret scanning flags (GH013).
 * 
 * Uses multiple path resolution strategies to work across:
 *  - Local dev (process.cwd())
 *  - AWS Lambda / Amplify (__dirname relative)
 *  - Vercel serverless (process.cwd())
 */
function getLicencePublicKey(fileName = 'license-public.asc', envName = 'LICENCE_PUBLIC_KEY'): string {
    // Try multiple paths for cross-environment compatibility
    const candidates = [
        path.join(process.cwd(), 'keys', fileName),
        path.resolve(__dirname, '..', 'keys', fileName),
        path.resolve(__dirname, '..', '..', 'keys', fileName),
        path.resolve(__dirname, '..', '..', '..', 'keys', fileName),
    ];

    for (const keyPath of candidates) {
        try {
            if (fs.existsSync(keyPath)) {
                const content = fs.readFileSync(keyPath, 'utf8').trim();
                if (content.length > 0) {
                    return content;
                }
            }
        } catch {
            // Try next path
        }
    }

    // Fallback: use environment variable if file is not found
    if (process.env[envName]) {
        return process.env[envName]!.replace(/\\n/g, '\n').trim();
    }

    return '';
}

export const LICENCE_PUBLIC_KEY = getLicencePublicKey();

/** ML-DSA-65 public key (base64) for licence format 2. Empty means format 2 is not requested. */
export const LICENCE_MLDSA_PUBLIC_KEY = getLicencePublicKey('license-mldsa-public.txt', 'LICENCE_MLDSA_PUBLIC_KEY');
