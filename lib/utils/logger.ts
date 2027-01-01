/**
 * Minimal structured JSON logging utility for SOC 2 / SIEM compliance.
 * Errors are always printed, so the host (CloudWatch on Amplify) records them.
 * Other levels are silent unless LOG_LEVEL=debug is set in the environment.
 */

type LogLevel = 'INFO' | 'WARN' | 'ERROR' | 'AUDIT';

interface LogPayload {
    event: string;
    message?: string;
    [key: string]: any;
}

function isLoggingEnabled(): boolean {
    return process.env.LOG_LEVEL === 'debug';
}

function formatLog(level: LogLevel, payload: LogPayload) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        level,
        ...payload
    };
    return JSON.stringify(logEntry);
}

export const logger = {
    info: (payload: LogPayload) => {
        if (isLoggingEnabled()) console.log(formatLog('INFO', payload));
    },
    warn: (payload: LogPayload) => {
        if (isLoggingEnabled()) console.warn(formatLog('WARN', payload));
    },
    error: (payload: LogPayload) => {
        console.error(formatLog('ERROR', payload));
    },
    audit: (payload: LogPayload) => {
        if (isLoggingEnabled()) console.log(formatLog('AUDIT', payload));
    }
};

/**
 * Logs a caught error. Only the name, code and message are written, never the whole
 * error object, because it can carry query values or connection details.
 */
export function logError(event: string, error: any) {
    // Next.js uses errors with a digest for redirects and dynamic rendering; they are not failures
    if (typeof error?.digest === 'string') return;
    let message = String(error?.message ?? error);
    // Prisma validation errors repeat the query with its values; only the last line says what was wrong
    if (error?.name === 'PrismaClientValidationError') message = message.trim().split('\n').pop() ?? '';
    logger.error({
        event,
        name: error?.name,
        code: error?.code ?? error?.errorCode,
        message: message.replace(/:\/\/[^@\s]+@/g, '://***@').slice(0, 500)
    });
}
