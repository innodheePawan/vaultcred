/**
 * Updates the database during a build without ever losing data. Used instead of `prisma db push`.
 *
 * 1. Refuses to continue if a migration could lose data or break existing rows.
 * 2. A database created before migrations existed has no history. Anything it is missing compared
 *    with 0_init is added (additions only), then 0_init is recorded as applied.
 * 3. Applies the pending migrations.
 */
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { PrismaClient } from '@prisma/client';

const SCHEMA = path.join('prisma', 'schema.prisma');
const MIGRATIONS = path.join('prisma', 'migrations');
const BASELINE = '0_init';
const APPROVAL = /^-- data-loss-approved: \S.*$/m;

/** Returns the reasons why a script is not a pure addition. Anything not known to be safe is refused. */
function findUnsafeStatements(sql: string): string[] {
    if (sql.includes('/*!')) return ['contains a /*! ... */ comment, which MySQL runs as SQL'];

    // Drop comments and blank out quoted text, so neither can hide or fake a keyword
    const masked = sql.replace(
        /--(?=\s|$)[^\n]*|\/\*[\s\S]*?\*\/|'(?:[^'\\]|\\[\s\S]|'')*'|"(?:[^"\\]|\\[\s\S]|"")*"|`[^`]*`/g,
        m => m.startsWith('--') || m.startsWith('/*') ? ' ' : m.startsWith('`') ? m.replace(/[(),;]/g, '_').replace(/\s/g, '_') : "'text'"
    );

    if (masked.includes('#')) return ['contains a # comment; use -- instead'];

    const problems: string[] = [];
    for (const statement of masked.split(';').map(s => s.replace(/\s+/g, ' ').trim()).filter(Boolean)) {
        if (/^CREATE TABLE |^CREATE (UNIQUE |FULLTEXT )?INDEX |^DROP INDEX |^INSERT INTO (?!.* ON DUPLICATE KEY )/i.test(statement)) continue;

        const alter = statement.match(/^ALTER TABLE (\S+) (.+)$/i);
        if (!alter) {
            problems.push(statement);
            continue;
        }
        for (const change of splitTopLevel(alter[2])) {
            if (/^ADD (UNIQUE |FULLTEXT )?(INDEX|KEY) |^ADD (CONSTRAINT|PRIMARY KEY|FOREIGN KEY|UNIQUE) |^DROP (INDEX|FOREIGN KEY) /i.test(change)) continue;
            if (/^ADD (COLUMN )?`/i.test(change)) {
                if (!/ NOT NULL\b/i.test(change) || / DEFAULT | AUTO_INCREMENT\b/i.test(change)) continue;
                problems.push(`ALTER TABLE ${alter[1]} ${change}  <-- mandatory column without a default value`);
                continue;
            }
            problems.push(`ALTER TABLE ${alter[1]} ${change}`);
        }
    }
    return problems;
}

function splitTopLevel(text: string): string[] {
    const parts = [''];
    let depth = 0;
    for (const char of text) {
        if (char === '(') depth++;
        if (char === ')') depth--;
        if (char === ',' && depth === 0) parts.push('');
        else parts[parts.length - 1] += char;
    }
    return parts.map(p => p.trim());
}

function prisma(args: string[], capture = false): string {
    const result = spawnSync(process.execPath, [path.join('node_modules', 'prisma', 'build', 'index.js'), ...args], {
        encoding: 'utf8',
        stdio: ['ignore', capture ? 'pipe' : 'inherit', 'inherit'],
    });
    if (result.status !== 0) stop(`"prisma ${args.slice(0, 2).join(' ')}" failed. See the message above.`);
    return result.stdout || '';
}

function stop(message: string): never {
    console.error(`\n[Database] STOPPED: ${message}\n`);
    process.exit(1);
}

function checkMigrations() {
    const report: string[] = [];
    for (const entry of fs.readdirSync(MIGRATIONS, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const sql = fs.readFileSync(path.join(MIGRATIONS, entry.name, 'migration.sql'), 'utf8');
        const problems = findUnsafeStatements(sql);
        if (!problems.length) continue;
        if (APPROVAL.test(sql)) console.warn(`[Database] ${entry.name} can lose data and was approved in the file.`);
        else report.push(`${entry.name}:\n  - ${problems.join('\n  - ')}`);
    }
    if (report.length) {
        stop(`these migrations could lose customer data or break existing rows. Nothing was changed.\n${report.join('\n')}\n` +
            'Rewrite them to only add things (see DATABASE_MIGRATIONS.md).');
    }
}

async function needsBaseline(): Promise<boolean> {
    const client = new PrismaClient();
    try {
        const rows = await client.$queryRaw<{ name: string }[]>`SELECT table_name AS name FROM information_schema.tables WHERE table_schema = DATABASE()`;
        return rows.length > 0 && !rows.some(r => r.name === '_prisma_migrations');
    } finally {
        await client.$disconnect();
    }
}

function baseline() {
    console.log('[Database] Existing database without migration history. Comparing it with the first migration...');
    const sql = prisma(['migrate', 'diff', '--from-schema-datasource', SCHEMA, '--to-schema-datamodel', path.join(MIGRATIONS, BASELINE, 'schema.prisma'), '--script'], true);

    const problems = findUnsafeStatements(sql);
    if (problems.length) {
        stop(`this database differs from the code in ways that could lose data. Nothing was changed.\n  - ${problems.join('\n  - ')}`);
    }
    if (/^\s*(CREATE|ALTER|DROP)/im.test(sql)) {
        console.log(`[Database] Adding what is missing:\n${sql}`);
        const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'deploy-db-')), 'additions.sql');
        fs.writeFileSync(file, sql);
        prisma(['db', 'execute', '--schema', SCHEMA, '--file', file]);
    }
    prisma(['migrate', 'resolve', '--schema', SCHEMA, '--applied', BASELINE]);
}

async function main() {
    checkMigrations();
    if (await needsBaseline()) baseline();
    prisma(['migrate', 'deploy', '--schema', SCHEMA]);
}

main().catch(error => stop(error?.message || String(error)));
