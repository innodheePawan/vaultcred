import { canAccess, UserAccessContext } from '@/lib/iam/permissions';

// ----------------------------------------------------------------------
// Record-level access control for credentials.
//
// Mirrors the visibility rules used by getCredentials() (the list view) so
// that opening, editing or deleting a credential by ID can never reach a
// record the user could not see in the list:
//   - personal credentials        → owner only
//   - shared credentials          → admins, explicit share (view only), or
//                                   internal users whose RBAC scope covers
//                                   the record's category AND environment
//   - external users              → own records + explicitly shared (view)
// ----------------------------------------------------------------------

export type CredentialAccessAction = 'VIEW' | 'EDIT' | 'DELETE';

export interface CredentialAccessRecord {
    id: string;
    createdById: string | null;
    isPersonal: boolean;
    category: string | null;
    environment: string | null;
}

export function isAdminRole(ctx: UserAccessContext): boolean {
    return ctx.role === 'ADMIN' || ctx.role === 'SUPER_ADMIN';
}

export function isInCredentialScope(ctx: UserAccessContext, category: string | null, environment: string | null): boolean {
    const cats = ctx.allowedCategories || [];
    const envs = ctx.allowedEnvironments || [];
    const catOk = cats.includes('*') || (!!category && cats.includes(category));
    const envOk = envs.includes('*') || (!!environment && envs.includes(environment));
    return catOk && envOk;
}

export function canActOnCredential(
    ctx: UserAccessContext,
    userId: string,
    credential: CredentialAccessRecord,
    action: CredentialAccessAction
): boolean {
    // Owners always have full control over their own records.
    if (credential.createdById === userId) return true;

    // Personal credentials are strictly private to their creator.
    if (credential.isPersonal) return false;

    // Admins manage all shared credentials.
    if (isAdminRole(ctx)) return true;

    // Granular sharing grants read access only.
    if (action === 'VIEW' && (ctx.allowedCredentialIds || []).includes(credential.id)) return true;

    // External users only reach what was explicitly shared with them.
    if (ctx.isExternal) return false;

    if (!canAccess(ctx, 'CREDENTIALS', action)) return false;

    // Global permission covers every shared credential; anything else is scoped.
    if (ctx.featurePermissions?.['CREDENTIALS'] === 'ALL') return true;
    return isInCredentialScope(ctx, credential.category, credential.environment);
}
