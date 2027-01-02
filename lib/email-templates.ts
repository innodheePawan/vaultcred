/**
 * Branded HTML email templates for CredSecure.
 * Uses inline styles for maximum email client compatibility.
 */

/**
 * Escapes user-controlled strings before embedding them in HTML.
 * Prevents HTML injection / stored XSS in email bodies.
 */
function escapeHtml(value: string | null | undefined): string {
    if (value == null) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

interface InviteTemplateProps {
    appName: string;
    logoUrl: string | null;
    inviterName: string;
    activationLink: string;
    email: string;
}

interface PasswordResetTemplateProps {
    appName: string;
    logoUrl: string | null;
    resetLink: string;
    email: string;
}

function getLogoHtml(logoUrl: string | null, appName: string): string {
    const safeName = escapeHtml(appName);
    if (logoUrl && !logoUrl.startsWith('data:')) {
        // logoUrl is admin-set (not user-supplied), but still escape the alt attribute value
        return `<img src="${escapeHtml(logoUrl)}" alt="${safeName}" style="max-height: 48px; max-width: 200px;" />`;
    }
    return `<h1 style="color: #4F46E5; margin: 0; font-size: 24px;">${safeName}</h1>`;
}

function getBaseStyles(): string {
    return `
        body { margin: 0; padding: 0; background-color: #F3F4F6; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background-color: #FFFFFF; border-radius: 12px; padding: 40px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .header { text-align: center; padding-bottom: 24px; border-bottom: 1px solid #E5E7EB; margin-bottom: 24px; }
        .btn { display: inline-block; padding: 14px 32px; background-color: #4F46E5; color: #FFFFFF; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px; }
        .btn:hover { background-color: #4338CA; }
        .footer { text-align: center; padding-top: 24px; border-top: 1px solid #E5E7EB; margin-top: 24px; color: #9CA3AF; font-size: 12px; }
        .muted { color: #6B7280; font-size: 14px; }
    `;
}

export function getInviteEmailTemplate(props: InviteTemplateProps): string {
    const { appName, logoUrl, inviterName, activationLink, email } = props;
    // Escape all user-supplied values before embedding in HTML
    const safeInviterName = escapeHtml(inviterName);
    const safeEmail = escapeHtml(email);
    const safeAppName = escapeHtml(appName);

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #111827; margin-top: 0;">You've been invited!</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                <strong>${safeInviterName}</strong> has invited you to join <strong>${safeAppName}</strong>.
            </p>
            
            <p style="color: #374151; line-height: 1.6;">
                Click the button below to set up your account and get started.
                Your email <strong>${safeEmail}</strong> has been pre-verified.
            </p>
            
            <div style="text-align: center; padding: 24px 0;">
                <a href="${activationLink}" class="btn" style="color: #0d5df5; background-color: #0edd08b5;">Accept Invitation</a>
            </div>
            
            <p class="muted">
                If the button doesn't work, copy and paste this link into your browser:
            </p>
            <p style="word-break: break-all; color: #4F46E5; font-size: 13px;">
                ${activationLink}
            </p>
            
            <div class="footer">
                <p>This invitation expires in 72 hours.</p>
                <p>If you didn't expect this invitation, you can safely ignore this email.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

export function getPasswordResetEmailTemplate(props: PasswordResetTemplateProps): string {
    const { appName, logoUrl, resetLink, email } = props;
    const safeEmail = escapeHtml(email);
    const safeAppName = escapeHtml(appName);

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #111827; margin-top: 0;">Password Reset Request</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                We received a request to reset the password for the account associated with
                <strong>${safeEmail}</strong>.
            </p>
            
            <p style="color: #374151; line-height: 1.6;">
                Click the button below to set a new password.
                If you have Two-Factor Authentication enabled, you will need your authenticator app.
            </p>
            
            <div style="text-align: center; padding: 24px 0;">
                <a href="${resetLink}" class="btn">Reset Password</a>
            </div>
            
            <p class="muted">
                If the button doesn't work, copy and paste this link into your browser:
            </p>
            <p style="word-break: break-all; color: #4F46E5; font-size: 13px;">
                ${resetLink}
            </p>
            
            <div style="text-align: left; background-color: #FEF3C7; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <p style="color: #92400E; margin: 0; font-size: 14px;">
                    ⚠️ <strong>Security Notice:</strong> This link expires in 1 hour and can only be used once.
                    If you did not request a password reset, please ignore this email or contact your administrator.
                </p>
            </div>
            
            <div class="footer">
                <p>This link expires in 1 hour.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

interface TwoFactorReconfigureTemplateProps {
    appName: string;
    logoUrl: string | null;
    reconfigureLink: string;
    email: string;
}

export function getTwoFactorReconfigureEmailTemplate(props: TwoFactorReconfigureTemplateProps): string {
    const { appName, logoUrl, reconfigureLink, email } = props;
    const safeEmail = escapeHtml(email);
    const safeAppName = escapeHtml(appName);

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #111827; margin-top: 0;">2FA Reconfiguration Request</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                We received a request to reconfigure Two-Factor Authentication for your account associated with
                <strong>${safeEmail}</strong>.
            </p>
            
            <p style="color: #374151; line-height: 1.6;">
                Click the button below to reset your current 2FA settings and set up a new authenticator device.
            </p>
            
            <div style="text-align: center; padding: 24px 0;">
                <a href="${reconfigureLink}" class="btn">Reconfigure 2FA</a>
            </div>
            
            <p class="muted">
                If the button doesn't work, copy and paste this link into your browser:
            </p>
            <p style="word-break: break-all; color: #4F46E5; font-size: 13px;">
                ${reconfigureLink}
            </p>
            
            <div style="text-align: left; background-color: #FEF3C7; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <p style="color: #92400E; margin: 0; font-size: 14px;">
                    ⚠️ <strong>Security Notice:</strong> Using this link will immediately disable your current 2FA setup once verified. 
                    This link expires in 30 minutes and can only be used once.
                </p>
            </div>
            
            <div class="footer">
                <p>This link expires in 30 minutes.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

interface OneTimeSecretTemplateProps {
    appName: string;
    logoUrl: string | null;
    secretLink: string;
    email: string; // Recipient
    senderName?: string;
    message?: string;
    expiresAt: string;
    viewLimit: number;
}

export function getOneTimeSecretEmailTemplate(props: OneTimeSecretTemplateProps): string {
    const { appName, logoUrl, secretLink, email, senderName, message, expiresAt, viewLimit } = props;
    // senderName comes from an authenticated user's display name — still escape it
    const safeSenderName = escapeHtml(senderName);
    // message is user-provided free text — must be escaped
    const safeMessage = escapeHtml(message);
    const safeAppName = escapeHtml(appName);

    const senderDisplay = safeSenderName ? `<strong>${safeSenderName}</strong>` : 'A user';

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #111827; margin-top: 0;">Secure Secret Shared</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                ${senderDisplay} has shared a secure One-Time Secret with you.
            </p>

            ${safeMessage ? `
            <div style="background-color: #F3F4F6; padding: 16px; border-radius: 8px; margin: 16px 0; font-style: italic; color: #4B5563;">
                &ldquo;${safeMessage}&rdquo;
            </div>
            ` : ''}
            
            <p style="color: #374151; line-height: 1.6;">
                Click the button below to view the secret. 
            </p>
            
            <div style="text-align: center; padding: 24px 0;">
                <a href="${secretLink}" class="btn">View Secret</a>
            </div>
            
            <p class="muted">
                If the button doesn't work, copy and paste this link into your browser:
            </p>
            <p style="word-break: break-all; color: #4F46E5; font-size: 13px;">
                ${secretLink}
            </p>
            
            <div style="text-align: left; background-color: #FEF3C7; border-radius: 8px; padding: 16px; margin: 16px 0;">
                <p style="color: #92400E; margin: 0; font-size: 14px;">
                    ⚠️ <strong>Security Notice:</strong> 
                    This link will expire on <strong>${expiresAt}</strong> or after <strong>${viewLimit} view(s)</strong>, whichever comes first.
                </p>
            </div>
            
            <div class="footer">
                <p>This is an automated message. Please do not reply.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

interface DemoRequestConfirmationTemplateProps {
    appName: string;
    logoUrl: string | null;
    name: string;
    email: string;
    company: string;
    role: string;
    useCase: string;
}

export function getDemoRequestConfirmationEmailTemplate(props: DemoRequestConfirmationTemplateProps): string {
    const { appName, logoUrl, name, email, company, role, useCase } = props;
    // Escape all user-supplied fields — this is the reported vulnerability vector
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeCompany = escapeHtml(company);
    const safeRole = escapeHtml(role);
    const safeUseCase = escapeHtml(useCase);
    const safeAppName = escapeHtml(appName);

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #111827; margin-top: 0;">Demo Request Received</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                Hi <strong>${safeName}</strong>,
            </p>
            
            <p style="color: #374151; line-height: 1.6;">
                Thank you for your interest in <strong>${safeAppName}</strong>. We have received your request for a personalized product demo. Here is a summary of your submission:
            </p>
            
            <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 24px 0;">
                <p style="margin: 0 0 12px 0; color: #111827; font-size: 14px; font-weight: 600;">Request Summary</p>
                <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #4B5563; font-size: 13px; width: 120px;">Name</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 13px; font-weight: 500;">${safeName}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #4B5563; font-size: 13px;">Email</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 13px; font-weight: 500;">${safeEmail}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #4B5563; font-size: 13px;">Company</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 13px; font-weight: 500;">${safeCompany}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #4B5563; font-size: 13px;">Role</td>
                        <td style="padding: 8px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 13px; font-weight: 500;">${safeRole}</td>
                    </tr>
                    <tr>
                        <td style="padding: 8px 0 0 0; color: #4B5563; font-size: 13px;">Use Case</td>
                        <td style="padding: 8px 0 0 0; color: #111827; font-size: 13px; font-weight: 500;">${safeUseCase}</td>
                    </tr>
                </table>
            </div>
            
            <p style="color: #374151; line-height: 1.6;">
                A member of our product engineering and solutions team will reach out to you within 2 business days to schedule a session tailored to your operational environment.
            </p>
            
            <div class="footer">
                <p>This is an automated confirmation of your request.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

interface DemoRequestAdminNotificationTemplateProps {
    appName: string;
    logoUrl: string | null;
    name: string;
    email: string;
    company: string;
    role: string;
    useCase: string;
}

export function getDemoRequestAdminNotificationEmailTemplate(props: DemoRequestAdminNotificationTemplateProps): string {
    const { appName, logoUrl, name, email, company, role, useCase } = props;
    // Escape ALL user-supplied values — admin sees these in email; HTML injection here is the exact reported vulnerability
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeCompany = escapeHtml(company);
    const safeRole = escapeHtml(role);
    const safeUseCase = escapeHtml(useCase);
    const safeAppName = escapeHtml(appName);

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #4F46E5; margin-top: 0;">New Demo Request</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                A new request for a product demo has been submitted.
            </p>
            
            <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px; width: 120px;">Name</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safeName}</td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Email</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">
                        <a href="mailto:${safeEmail}" style="color: #4F46E5; text-decoration: none;">${safeEmail}</a>
                    </td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Company</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safeCompany}</td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Role</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safeRole}</td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Use Case</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safeUseCase}</td>
                </tr>
            </table>
            
            <div style="text-align: center; padding-top: 16px;">
                <a href="mailto:${safeEmail}?subject=CredSecure Demo Inquiry" class="btn" style="color: #ffffff;">Reply to Lead</a>
            </div>
            
            <div class="footer">
                <p>This is an automated notification from ${safeAppName}.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

interface ContactUsConfirmationTemplateProps {
    appName: string;
    logoUrl: string | null;
    name: string;
    subject: string;
}

export function getContactUsConfirmationEmailTemplate(props: ContactUsConfirmationTemplateProps): string {
    const { appName, logoUrl, name, subject } = props;
    const safeName = escapeHtml(name);
    const safeSubject = escapeHtml(subject);
    const safeAppName = escapeHtml(appName);

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #111827; margin-top: 0;">Message Received</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                Hi <strong>${safeName}</strong>,
            </p>
            
            <p style="color: #374151; line-height: 1.6;">
                Thank you for reaching out to <strong>${safeAppName}</strong>. We have received your message regarding &ldquo;<strong>${safeSubject}</strong>&rdquo;.
            </p>
            
            <p style="color: #374151; line-height: 1.6;">
                Our customer support and engineering team will review your inquiry and get back to you within 1 business day.
            </p>
            
            <div class="footer">
                <p>This is an automated confirmation of your contact submission.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

interface ContactUsAdminNotificationTemplateProps {
    appName: string;
    logoUrl: string | null;
    name: string;
    email: string;
    phone?: string;
    company?: string;
    subject: string;
    message: string;
}

export function getContactUsAdminNotificationEmailTemplate(props: ContactUsAdminNotificationTemplateProps): string {
    const { appName, logoUrl, name, email, phone, company, subject, message } = props;
    // Escape every user-supplied field before embedding in HTML
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safePhone = escapeHtml(phone);
    const safeCompany = escapeHtml(company);
    const safeSubject = escapeHtml(subject);
    const safeMessage = escapeHtml(message);
    const safeAppName = escapeHtml(appName);

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container">
        <div class="card">
            <div class="header">
                ${getLogoHtml(logoUrl, appName)}
            </div>
            
            <h2 style="color: #4F46E5; margin-top: 0;">New Contact Inquiry</h2>
            
            <p style="color: #374151; line-height: 1.6;">
                A new contact submission has been received from the website.
            </p>
            
            <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px; width: 120px;">Name</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safeName}</td>
                </tr>
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Email</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">
                        <a href="mailto:${safeEmail}" style="color: #4F46E5; text-decoration: none;">${safeEmail}</a>
                    </td>
                </tr>
                ${safePhone ? `
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Phone</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safePhone}</td>
                </tr>
                ` : ''}
                ${safeCompany ? `
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Company</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safeCompany}</td>
                </tr>
                ` : ''}
                <tr>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #6B7280; font-size: 14px;">Topic</td>
                    <td style="padding: 10px 0; border-bottom: 1px solid #E5E7EB; color: #111827; font-size: 14px; font-weight: 500;">${safeSubject}</td>
                </tr>
            </table>
            
            <div style="background-color: #F3F4F6; padding: 16px; border-radius: 8px; margin: 16px 0; color: #374151; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">
                ${safeMessage}
            </div>
            
            <div style="text-align: center; padding-top: 16px;">
                <a href="mailto:${safeEmail}?subject=RE: ${encodeURIComponent(subject)}" class="btn" style="color: #ffffff;">Reply to Contact</a>
            </div>
            
            <div class="footer">
                <p>This is an automated notification from ${safeAppName}.</p>
                <p>&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}

export interface ExpiryCredentialItem {
    id: string;
    name: string;
    type: string;
    category?: string | null;
    environment?: string | null;
    expiryDate: string;
    daysRemaining: number;
    actionUrl: string;
}

export interface ExpiryAlertDigestTemplateProps {
    appName: string;
    logoUrl: string | null;
    recipientName: string;
    recipientRole: string;
    tier: number; // 1 = Info, 2 = Warning, 3 = Urgent
    tierDays: number;
    credentials: ExpiryCredentialItem[];
    canEdit: boolean;
    dashboardUrl: string;
}

export function getExpiryAlertDigestEmailTemplate(props: ExpiryAlertDigestTemplateProps): string {
    const { appName, logoUrl, recipientName, recipientRole, tier, tierDays, credentials, canEdit, dashboardUrl } = props;

    const safeAppName = escapeHtml(appName);
    const safeRecipientName = escapeHtml(recipientName || 'Team Member');
    const safeRole = escapeHtml(recipientRole);

    // Visual theme selection based on tier
    let bannerColor = '#2563EB'; // Blue (Info)
    let bannerBg = '#EFF6FF';
    let bannerBorder = '#BFDBFE';
    let tierTitle = 'Informational Expiry Notice';
    let tierBadgeText = `Tier 1: ${tierDays} Days Remaining`;

    if (tier === 2) {
        bannerColor = '#D97706'; // Amber (Warning)
        bannerBg = '#FFFBEB';
        bannerBorder = '#FDE68A';
        tierTitle = 'Credential Expiry Warning';
        tierBadgeText = `Tier 2: ${tierDays} Days Remaining`;
    } else if (tier === 3) {
        bannerColor = '#DC2626'; // Red (Urgent)
        bannerBg = '#FEF2F2';
        bannerBorder = '#FECACA';
        tierTitle = 'Urgent Expiration Action Required';
        tierBadgeText = `Tier 3: ${tierDays} Days Remaining`;
    }

    const tableRows = credentials.map((cred) => {
        const safeCredName = escapeHtml(cred.name);
        const safeCredType = escapeHtml(cred.type.replace(/_/g, ' '));
        const scopeText = cred.category || cred.environment 
            ? `${cred.category || 'Any'} / ${cred.environment || 'Any'}` 
            : 'Personal Vault';
        const safeScope = escapeHtml(scopeText);
        const safeExpiryDate = escapeHtml(cred.expiryDate);

        const ctaBtnText = canEdit ? 'Update Credential' : 'View in CredSecure';
        const ctaBtnBg = canEdit ? bannerColor : '#4B5563';

        return `
            <tr style="border-bottom: 1px solid #E5E7EB;">
                <td style="padding: 12px 10px; font-weight: 600; color: #111827; font-size: 14px;">
                    ${safeCredName}
                    <div style="font-size: 11px; font-weight: normal; color: #6B7280; margin-top: 2px;">
                        ${safeCredType}
                    </div>
                </td>
                <td style="padding: 12px 10px; color: #4B5563; font-size: 13px;">
                    ${safeScope}
                </td>
                <td style="padding: 12px 10px; color: #111827; font-size: 13px; white-space: nowrap;">
                    ${safeExpiryDate}
                    <div style="font-size: 11px; color: ${bannerColor}; font-weight: 600;">
                        ${cred.daysRemaining} days left
                    </div>
                </td>
                <td style="padding: 12px 10px; text-align: right; white-space: nowrap;">
                    <a href="${cred.actionUrl}" 
                       style="display: inline-block; padding: 7px 14px; background-color: ${ctaBtnBg}; color: #ffffff; text-decoration: none; border-radius: 6px; font-size: 12px; font-weight: 600;">
                        ${ctaBtnText} &rarr;
                    </a>
                </td>
            </tr>
        `;
    }).join('');

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>${getBaseStyles()}</style>
</head>
<body>
    <div class="container" style="max-width: 680px;">
        <div class="card" style="padding: 32px;">
            <div class="header" style="padding-bottom: 20px; margin-bottom: 20px;">
                ${getLogoHtml(logoUrl, appName)}
            </div>

            <!-- Severity Header Banner -->
            <div style="background-color: ${bannerBg}; border: 1px solid ${bannerBorder}; border-left: 6px solid ${bannerColor}; border-radius: 8px; padding: 16px 20px; margin-bottom: 24px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                    <span style="font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; color: ${bannerColor};">
                        ${tierBadgeText}
                    </span>
                    <span style="font-size: 12px; color: #6B7280;">
                        Role: <strong>${safeRole}</strong>
                    </span>
                </div>
                <h2 style="color: ${bannerColor}; margin: 4px 0 6px 0; font-size: 20px; font-weight: 700;">
                    ${tierTitle}
                </h2>
                <p style="margin: 0; color: #374151; font-size: 14px; line-height: 1.5;">
                    The credentials detailed below expire on the exact targeted lifecycle date. Please review and take appropriate lifecycle action to prevent unintended service interruptions.
                </p>
            </div>

            <p style="color: #374151; font-size: 15px; margin-bottom: 16px;">
                Hello <strong>${safeRecipientName}</strong>,
            </p>

            ${!canEdit ? `
            <div style="background-color: #F9FAFB; border: 1px solid #E5E7EB; border-radius: 6px; padding: 12px 16px; margin-bottom: 20px;">
                <p style="color: #4B5563; font-size: 13px; margin: 0; line-height: 1.5;">
                    ℹ️ <strong>Read-Only Notice:</strong> Credentials you rely on are expiring soon. Ensure the relevant owners update these credentials before the expiration date.
                </p>
            </div>
            ` : ''}

            <!-- Credentials Table -->
            <div style="overflow-x: auto; margin: 20px 0;">
                <table style="width: 100%; border-collapse: collapse; text-align: left;">
                    <thead>
                        <tr style="background-color: #F9FAFB; border-bottom: 2px solid #E5E7EB;">
                            <th style="padding: 10px; font-size: 12px; font-weight: 700; color: #4B5563; text-transform: uppercase;">Credential</th>
                            <th style="padding: 10px; font-size: 12px; font-weight: 700; color: #4B5563; text-transform: uppercase;">Category / Env</th>
                            <th style="padding: 10px; font-size: 12px; font-weight: 700; color: #4B5563; text-transform: uppercase;">Expiry Date</th>
                            <th style="padding: 10px; font-size: 12px; font-weight: 700; color: #4B5563; text-transform: uppercase; text-align: right;">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${tableRows}
                    </tbody>
                </table>
            </div>

            <!-- Global Portal Deep Link Button -->
            <div style="text-align: center; padding: 24px 0 12px 0;">
                <a href="${dashboardUrl}" class="btn" style="background-color: ${bannerColor};">
                    Open ${safeAppName} Vault
                </a>
            </div>

            <p class="muted" style="text-align: center; font-size: 12px; margin-top: 16px;">
                This digest was automatically compiled based strictly on your assigned role permissions and category/environment scopes.
            </p>

            <div class="footer" style="padding-top: 20px; margin-top: 20px;">
                <p style="margin: 4px 0;">Automated Credential Lifecycle & Expiry System &bull; ${safeAppName}</p>
                <p style="margin: 4px 0;">&copy; ${new Date().getFullYear()} ${safeAppName}. All rights reserved.</p>
            </div>
        </div>
    </div>
</body>
</html>
    `.trim();
}



