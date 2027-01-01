import NextAuth from "next-auth"
import { authConfig } from "./auth.config"
import Credentials from "next-auth/providers/credentials"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { verifyPassword } from "@/lib/utils/password"
import { User } from "@prisma/client"
import { OTP } from 'otplib';
import { decrypt } from '@/lib/crypto';
import { logLoginActivity } from "@/lib/actions/login-activity";
import { headers } from "next/headers";
import { getSecurityState, recordFailure } from "@/lib/security";
import { getClientIp } from "@/lib/utils/ip";
import { isPasswordLoginAllowed, openPayload } from "@/lib/sso/config";
import { logError } from '@/lib/utils/logger';

// OTP instance for verification
const otp = new OTP();

// Extend NextAuth types
declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            email: string;
            name?: string | null;
            role: string;
            twoFactorEnabled: boolean;
            isExternal: boolean;
            accessExpiresAt: string | null;
            vendorName: string | null;
            externalAccessType: string | null;
            isActive?: boolean;
            sso?: boolean;
            rbac?: {
                featurePermissions: Record<string, string>;
                allowedCategories: string[];
                allowedEnvironments: string[];
                version: number;
            };
        }
    }
}

declare module "@auth/core/jwt" {
    interface JWT {
        role: string;
        id: string;
        twoFactorEnabled: boolean;
        isExternal: boolean;
        accessExpiresAt: string | null;
        vendorName: string | null;
        externalAccessType: string | null;
        isActive?: boolean;
        sso?: boolean;
        rbac?: any;
    }
}

// Function to fetch user
async function getUser(email: string): Promise<User | null> {
    if (!process.env.DATABASE_URL) return null;
    try {
        const user = await prisma.user.findUnique({
            where: { email },
        });
        return user;
    } catch (error) {
        logError('auth.getUser', error);

        return null;
    }
}

export const { auth, signIn, signOut, handlers } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({ email: z.string().email(), password: z.string().min(1) })
                    .safeParse(credentials);

                if (parsedCredentials.success) {
                    const { password } = parsedCredentials.data;
                    const email = parsedCredentials.data.email.toLowerCase();

                    // Lockout is enforced here, not only in the login form, because this
                    // also runs for requests sent straight to /api/auth/callback/credentials.
                    const ip = await getClientIp();
                    const security = await getSecurityState(email, ip);
                    if (security.isIpPermanentBlocked || security.isIpBlocked || security.isUserLocked) {
                        await logLoginActivity({
                            email,
                            outcome: 'BLOCKED',
                            category: 'AUTHENTICATION',
                            reasonCode: security.isUserLocked ? 'AUTH_USER_LOCKED' : 'AUTH_IP_TEMPORARY_BLOCKED',
                            reasonMessage: security.isUserLocked
                                ? 'Access denied: User account is temporarily locked.'
                                : 'Authentication blocked: IP is blocked.',
                            authMethod: 'CREDENTIALS',
                            ipAddress: ip
                        });
                        return null;
                    }

                    const user = await getUser(email);

                    if (!user) {
                        await recordFailure(email, ip);
                        await logLoginActivity({
                            email,
                            outcome: 'FAILURE',
                            category: 'AUTHENTICATION',
                            reasonCode: 'AUTH_USER_NOT_FOUND',
                            reasonMessage: 'Authentication failed: No user found with this email.',
                            authMethod: 'CREDENTIALS'
                        });
                        return null;
                    }



                    if (user.status !== 'ACTIVE') {
                        await recordFailure(email, ip);
                        await logLoginActivity({
                            email,
                            outcome: 'BLOCKED',
                            category: 'ACCOUNT_STATUS',
                            reasonCode: 'AUTH_USER_INACTIVE',
                            reasonMessage: 'Access denied: User account is inactive.',
                            authMethod: 'CREDENTIALS'
                        });
                        return null;
                    }

                    if (!user.passwordHash) {
                        await recordFailure(email, ip);
                        return null;
                    }

                    const passwordsMatch = await verifyPassword(password, user.passwordHash);
                    if (!passwordsMatch) {
                        await recordFailure(email, ip);
                        await logLoginActivity({
                            email,
                            outcome: 'FAILURE',
                            category: 'AUTHENTICATION',
                            reasonCode: 'AUTH_INVALID_PASSWORD',
                            reasonMessage: 'Authentication failed: Invalid password.',
                            authMethod: 'CREDENTIALS'
                        });
                        return null;
                    }



                    // Users whose login method is SSO must sign in through the identity provider
                    if (!(await isPasswordLoginAllowed(user))) {
                        await logLoginActivity({
                            email,
                            outcome: 'BLOCKED',
                            category: 'AUTHENTICATION',
                            reasonCode: 'AUTH_SSO_REQUIRED',
                            reasonMessage: 'Password sign-in refused: single sign-on is required.',
                            authMethod: 'CREDENTIALS'
                        });
                        return null;
                    }

                    // 2FA Verification
                    // @ts-ignore - Prisma types may be stale
                    if (user.twoFactorEnabled) {
                        const twoFactorCode = (credentials as any).code as string | undefined;

                        if (!twoFactorCode) {
                            // No code provided — reject (frontend should have prompted)
                            await recordFailure(email, ip);
                            await logLoginActivity({
                                email,
                                outcome: 'FAILURE',
                                category: 'MFA',
                                reasonCode: 'AUTH_MFA_REQUIRED',
                                reasonMessage: 'MFA required but not provided.',
                                authMethod: '2FA_TOTP'
                            });
                            return null;
                        }

                        // @ts-ignore
                        if (!user.twoFactorSecret) return null;
                        // @ts-ignore
                        const secret = decrypt(user.twoFactorSecret);

                        try {
                            const result = await otp.verify({
                                token: twoFactorCode,
                                secret,
                            });
                            // otplib verify returns boolean directly, but some wrappers return { valid: boolean }
                            const isValid = typeof result === 'boolean' ? result : (result && (result as any).valid);
                            if (!isValid) {
                                await recordFailure(email, ip);
                                await logLoginActivity({
                                    email,
                                    outcome: 'FAILURE',
                                    category: 'MFA',
                                    reasonCode: 'AUTH_INVALID_MFA',
                                    reasonMessage: 'MFA verification failed: Invalid code.',
                                    authMethod: '2FA_TOTP'
                                });
                                return null;
                            }
                        } catch (error) {
                            // otplib throws on malformed codes
                            await recordFailure(email, ip);
                            return null;
                        }
                    }

                    await logLoginActivity({
                        email,
                        outcome: 'SUCCESS',
                        category: 'AUTHENTICATION',
                        reasonCode: 'AUTH_SUCCESS',
                        reasonMessage: 'Login successful.',
                        authMethod: user.twoFactorEnabled ? '2FA_TOTP' : 'CREDENTIALS'
                    });

                    return {
                        ...user,
                        // @ts-ignore
                        twoFactorEnabled: user.twoFactorEnabled,
                        // @ts-ignore
                        isExternal: user.isExternal,
                        // @ts-ignore
                        accessExpiresAt: user.accessExpiresAt?.toISOString() || null,
                        // @ts-ignore
                        vendorName: user.vendorName,
                        // @ts-ignore
                        externalAccessType: user.externalAccessType,
                    };
                }

                return null;
            },
        }),
        // Completes a single sign-on login. The ticket is created by lib/sso/complete.ts after the
        // identity provider's answer has been verified, and is sealed with MASTER_KEY.
        Credentials({
            id: "sso",
            name: "Single Sign-On",
            credentials: { ticket: {} },
            async authorize(credentials) {
                const ticket = openPayload<{ uid: string; protocol: string }>((credentials as any)?.ticket);
                if (!ticket?.uid) return null;
                const user = await prisma.user.findUnique({ where: { id: ticket.uid } });
                if (!user || user.status !== 'ACTIVE') return null;
                return {
                    ...user,
                    sso: true,
                    accessExpiresAt: user.accessExpiresAt?.toISOString() || null,
                } as any;
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user, trigger }) {
            // Use the shared JWT logic from authConfig which handles DB refresh
            if (authConfig.callbacks?.jwt) {
                const refreshedToken = await authConfig.callbacks.jwt({ token, user, trigger } as any);
                if (refreshedToken === null) return null; // Destroys the session in Auth.js v5
                token = refreshedToken;
            }
            return token;
        },
        async session({ session, token }) {
            // Apply common session enrichment from authConfig
            if (authConfig.callbacks?.session) {
                session = await (authConfig.callbacks.session as any)({ session, token });
            }
            return session;
        },
        async redirect({ url, baseUrl }) {
            let dynamicBaseUrl = baseUrl;
            try {
                const headersList = await headers();
                const host = headersList.get('host');
                const proto = headersList.get('x-forwarded-proto') || 'https';
                if (host) {
                    const protocol = host.includes('localhost') || host.includes('127.0.0.1') ? 'http' : proto;
                    dynamicBaseUrl = `${protocol}://${host}`;
                }
            } catch (e) {
                // Fallback to default baseUrl
            }

            if (url.startsWith("/")) return `${dynamicBaseUrl}${url}`;
            try {
                const urlObj = new URL(url);
                const baseUrlObj = new URL(dynamicBaseUrl);
                if (urlObj.origin === baseUrlObj.origin) return url;
            } catch (e) { }
            return dynamicBaseUrl;
        }
    },
    session: {
        strategy: "jwt",
        maxAge: 86400, // 24 hours (Client Idle Timer handles the 15m inactivity logout)
    },
});
