import path from 'path';
import { spawn } from 'child_process';
import { updateTaskStatus, appendTaskLog, clearTaskStatus } from '@/lib/setup-task';

/**
 * Internal (non-action) database schema sync used by server boot
 * (instrumentation.ts) and by the admin-authorized syncDatabaseAction.
 * This module is intentionally NOT a 'use server' file, so it cannot be
 * invoked directly from the browser as a Server Action.
 * Moved verbatim from lib/actions/setup.ts#syncDatabase.
 */
export async function runDatabaseSync() {
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) return { error: 'DATABASE_URL not configured' };

    // Clear previous status before starting
    await clearTaskStatus();
    await updateTaskStatus({
        status: 'RUNNING',
        logs: ['[ASYNC] Starting Database Schema Synchronization...'],
        startTime: new Date().toISOString()
    });

    try {
        const fsPromises = await import('fs/promises');
        const os = await import('os');

        // 1. Force Next.js NFT trace to bundle the Prisma CLI natively for AWS Amplify by statically analyzing require.resolve.
        // 2. However, Next.js forcefully transpiles require.resolve at build time which yields bad paths locally. 
        // We dynamically verify the actual path existence, prioritizing the explicit node_modules path.
        const explicitNodeModulesPath = path.join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');
        let resolvedPrismaPath = explicitNodeModulesPath;

        // Similarly, explicitly locate schema.prisma dynamically across possible AWS serverless extraction paths.
        // We removed require.resolve() because Next.js Webpack attempts to parse .prisma files as JS and crashes.
        let resolvedSchemaPath = '';
        const possibleSchemaPaths = [
            path.join(process.cwd(), 'prisma', 'schema.prisma'), // Standard local path
            path.join(process.cwd(), 'node_modules', '.prisma', 'client', 'schema.prisma'), // Next.js Traced Prisma Client copy (highly reliable on AWS)
            path.join(process.cwd(), '..', 'prisma', 'schema.prisma'), // Hoisted Next.js monorepo root
            path.join(process.cwd(), '.next', 'server', 'prisma', 'schema.prisma'), // Internal Next.js bundle output
            path.join(process.cwd(), '..', 'node_modules', '.prisma', 'client', 'schema.prisma') // Hoisted client bundle
        ];

        for (const sp of possibleSchemaPaths) {
            const exists = await fsPromises.access(sp).then(() => true).catch(() => false);
            if (exists) {
                resolvedSchemaPath = sp;
                break;
            }
        }

        // Final fallback just in case all traces fail, passing the default argument prevents immediate command failure
        if (!resolvedSchemaPath) {
            resolvedSchemaPath = path.join(process.cwd(), 'prisma', 'schema.prisma');
        }

        try {
            // This line MUST exist syntactically for @vercel/nft tracing so AWS Amplify doesn't prune the CLI.
            const nftTraceHintPath = require.resolve('prisma/build/index.js');

            // Check if the explicit path doesn't exist (e.g., if hoisted by a cloud provider)
            const exists = await fsPromises.access(explicitNodeModulesPath).then(() => true).catch(() => false);
            if (!exists) {
                resolvedPrismaPath = nftTraceHintPath;
            }
        } catch (e) {
            // Fallback 
        }

        const proxyScriptContent = `
const { execSync } = require('child_process');
const path = require('path');
const os = require('os');
function runPrisma() {
    const args = process.argv.slice(2);
    const safeEnv = Object.assign({}, process.env);
    delete safeEnv.NODE_OPTIONS;
    Object.keys(safeEnv).forEach(key => {
        if (key.startsWith('AWS_') || key.startsWith('AMPLIFY_')) delete safeEnv[key];
    });
    safeEnv.HOME = os.tmpdir();
    safeEnv.npm_config_cache = path.join(os.tmpdir(), '.npm');
    safeEnv.PRISMA_TELEMETRY_DISABLED = '1';
    safeEnv.CHECKPOINT_DISABLE = '1';

    // AWS Amplify Next.js mounts node_modules as read-only. We must recreate the .bin 
    // symlink structure inside the writable /tmp directory to satisfy Prisma's internal calls.
    const fs = require('fs');
    const binDir = path.join(os.tmpdir(), '.bin');
    const prismaBin = path.join(binDir, 'prisma');
    const prismaCli = ${JSON.stringify(resolvedPrismaPath)};

    if (!fs.existsSync(binDir)) {
        fs.mkdirSync(binDir, { recursive: true });
    }
    if (!fs.existsSync(prismaBin)) {
        const scriptContent = '#!/usr/bin/env node\\nrequire("' + prismaCli.replace(/\\\\/g, '/') + '");';
        fs.writeFileSync(prismaBin, scriptContent, { mode: 0o755 });
    }

    // Prepend our writable /tmp/.bin to the PATH so Prisma finds it instead of the missing one
    const pathKey = Object.keys(safeEnv).find(k => k.toLowerCase() === 'path') || 'PATH';
    safeEnv[pathKey] = binDir + path.delimiter + (safeEnv[pathKey] || '');

    const command = \`node "\${prismaCli}" \${args.join(' ')}\`;
    try {
        execSync(command, { env: safeEnv, cwd: process.cwd(), stdio: 'inherit' });
        process.exit(0);
    } catch (error) {
        process.exit(error.status || 1);
    }
}
runPrisma();
`;
        const proxyScriptPath = path.join(os.tmpdir(), 'prisma-proxy-v2.js');
        await fsPromises.writeFile(proxyScriptPath, proxyScriptContent, 'utf8');
        const nodeCommand = 'node';

        // Execute synchronously to prevent serverless freeze
        const spawnPromise = new Promise<{ code: number | null, stdout: string, stderr: string }>((resolve, reject) => {
            const child = spawn(nodeCommand, [proxyScriptPath, 'db', 'push', '--schema', resolvedSchemaPath, '--accept-data-loss', '--skip-generate'], {
                env: Object.assign({}, process.env, { DATABASE_URL: dbUrl }),
                cwd: process.cwd(),
                shell: process.platform === 'win32'
            });

            let stdout = "";
            let stderr = "";

            child.stdout.on('data', (data) => {
                const chunk = data.toString();
                stdout += chunk;
                appendTaskLog(chunk.trim());
            });

            child.stderr.on('data', (data) => {
                const chunk = data.toString();
                stderr += chunk;
                appendTaskLog(`[ERROR] ${chunk.trim()}`);
            });

            child.on('error', (err) => reject(err));
            child.on('close', (code) => resolve({ code, stdout, stderr }));
        });

        const { code, stdout, stderr } = await spawnPromise;

        if (code === 0) {
            await updateTaskStatus({ status: 'SUCCESS', endTime: new Date().toISOString() });
            return { success: true, status: 'SUCCESS' };
        } else {

            await updateTaskStatus({ status: 'FAILED', endTime: new Date().toISOString(), error: `Exit code ${code}` });
            return { error: `Prisma db push failed with exit code ${code}. ${stderr.substring(0, 500)}` };
        }

    } catch (error: any) {

        await updateTaskStatus({ status: 'FAILED', error: String(error.message) });
        return {
            error: String(error.message || 'Unknown spawn error')
        };
    }
}
