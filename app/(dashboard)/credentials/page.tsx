import { getCredentials } from '@/lib/actions/credentials';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Plus, Folder, Key, Lock, Terminal, FileText, ArrowUp, ArrowDown, Edit, Eye } from 'lucide-react';
import { formatDate } from '@/lib/utils';
import { Suspense } from 'react';
import CredentialFilters from '@/components/credentials/CredentialFilters';
import { PaginationControls } from '@/components/ui/PaginationControls';
import { auth } from '@/lib/auth';
import { getUserAccessContext, canAccess } from '@/lib/iam/permissions';
import ForceLogout from '@/components/auth/ForceLogout';

export const dynamic = 'force-dynamic';

function getIconForType(type: string) {
    switch (type) {
        case 'PASSWORD': return <Lock className="w-4 h-4" />;
        case 'API_OAUTH': return <Key className="w-4 h-4" />;
        case 'KEY_CERT': return <FileText className="w-4 h-4" />;
        case 'TOKEN': return <Terminal className="w-4 h-4" />;
        case 'FILE': return <Folder className="w-4 h-4" />;
        case 'SECURE_NOTE': return <FileText className="w-4 h-4" />;
        default: return <Folder className="w-4 h-4" />;
    }
}

type SortOrder = 'asc' | 'desc';

function SortableHeader({
    column,
    label,
    currentSort,
    currentOrder,
    searchParams
}: {
    column: string,
    label: string,
    currentSort?: string,
    currentOrder?: string,
    searchParams: any
}) {
    const isSorted = currentSort === column;
    const nextOrder = isSorted && currentOrder === 'asc' ? 'desc' : 'asc';

    // Construct URL Params manually to keep other filters
    const params = new URLSearchParams(searchParams);
    params.set('sort', column);
    params.set('order', nextOrder);

    return (
        <Link href={`/credentials?${params.toString()}`} className="group flex items-center gap-1 hover:text-gray-900 dark:hover:text-white">
            {label}
            <span className="text-gray-400 group-hover:text-gray-600 dark:group-hover:text-gray-200">
                {isSorted ? (
                    currentOrder === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />
                ) : (
                    <ArrowDown className="w-3 h-3 opacity-0 group-hover:opacity-50" />
                )}
            </span>
        </Link>
    );
}

export default async function CredentialsPage(props: {
    searchParams: Promise<{
        q?: string,
        type?: string,
        category?: string,
        environment?: string,
        expiry?: string,
        scope?: string,
        sort?: string,
        order?: 'asc' | 'desc',
        page?: string,
        limit?: string
    }>
}) {
    const session = await auth();
    // Middleware sends /login back here while the cookie is still there, so redirecting would loop
    if (!session?.user) return <ForceLogout />;

    const searchParams = await props.searchParams;
    const { q, type, category, environment, sort, order, page, limit } = searchParams;

    const accessContext = await getUserAccessContext(session.user.id!);

    const pageNum = page ? parseInt(page, 10) : 1;
    const limitNum = limit ? parseInt(limit, 10) : 10;

    const { data: credentials, total, totalPages, page: currentPage } = await getCredentials({
        query: q,
        type,
        category,
        environment,
        expiry: searchParams.expiry,
        scope: searchParams.scope,
        sort,
        order,
        page: pageNum,
        limit: limitNum
    });

    const createLink = type ? `/credentials/create?type=${type}` : '/credentials/create';

    // Strict External Vendor Check
    // If they are External and their type is 'VIEW', they cannot create, period.
    // regardless of granular permissions (which might be leftover or misconfigured).
    const isExternal = (session.user as any).isExternal;
    const isExternalViewOnly = isExternal && (session.user as any).externalAccessType === 'VIEW';

    let canCreate = false;

    if (isExternalViewOnly) {
        canCreate = false;
    } else if (accessContext.role === 'ADMIN' || accessContext.role === 'SUPER_ADMIN') {
        canCreate = true;
    } else {
        // Use new feature-based permission check
        canCreate = canAccess(accessContext, 'FEATURE:CREDENTIALS', 'CREATE');
    }

    return (
        <div className="max-w-6xl mx-auto py-8 px-4">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h2 className="text-2xl font-bold leading-7 text-gray-900 dark:text-white sm:truncate sm:text-3xl sm:tracking-tight">
                        Credentials
                    </h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Manage your secure passwords, keys, and tokens.
                    </p>
                </div>
                {canCreate && (
                    <Link href={createLink}>
                        <Button>
                            <Plus className="w-4 h-4 mr-2" />
                            Add New
                        </Button>
                    </Link>
                )}
            </div>

            <Suspense fallback={<div>Loading filters...</div>}>
                <CredentialFilters />
            </Suspense>

            <div className="bg-white dark:bg-gray-800 shadow rounded-lg overflow-hidden">
                {credentials.length === 0 ? (
                    <div className="p-12 text-center text-gray-500 dark:text-gray-400">
                        <p>No credentials found matching your filters.</p>
                        {(q || type || category || environment) && (
                            <Link href="/credentials" className="text-indigo-600 hover:underline mt-2 inline-block">
                                Clear all filters
                            </Link>
                        )}
                    </div>
                ) : (
                    <>
                        {/* Desktop Table View */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-700">
                                    <tr>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                            <SortableHeader column="name" label="Name" currentSort={sort} currentOrder={order} searchParams={searchParams} />
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                            <SortableHeader column="type" label="Type" currentSort={sort} currentOrder={order} searchParams={searchParams} />
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                            <SortableHeader column="category" label="Category" currentSort={sort} currentOrder={order} searchParams={searchParams} />
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                            <SortableHeader column="environment" label="Env" currentSort={sort} currentOrder={order} searchParams={searchParams} />
                                        </th>
                                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                                            <SortableHeader column="lastModifiedOn" label="Last Modified" currentSort={sort} currentOrder={order} searchParams={searchParams} />
                                        </th>
                                        <th scope="col" className="relative px-6 py-3">
                                            <span className="sr-only">Actions</span>
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {credentials.map((cred: any) => {
                                        const hasReadPerm = accessContext.role === 'ADMIN' || accessContext.role === 'SUPER_ADMIN' || cred.createdById === session.user?.id || canAccess(accessContext, 'FEATURE:CREDENTIALS', 'UNMASK');
                                        const canEditCred = session.user?.role === 'ADMIN' || session.user?.role === 'SUPER_ADMIN' || cred.createdById === session.user?.id || canAccess(accessContext, 'FEATURE:CREDENTIALS', 'EDIT');

                                        return (
                                            <tr key={cred.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-600 dark:text-indigo-300">
                                                            {getIconForType(cred.type)}
                                                        </div>
                                                        <div className="ml-4">
                                                            <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                                {hasReadPerm ? (
                                                                    <Link href={`/credentials/${cred.id}`} className="hover:underline">
                                                                        {cred.name}
                                                                    </Link>
                                                                ) : (
                                                                    <span className="text-gray-500 cursor-not-allowed" title="Auditor view (No detail access)">
                                                                        {cred.name}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex gap-1 mt-1">
                                                                {cred.isPersonal && (
                                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200 border border-purple-200 dark:border-purple-800">
                                                                        Personal
                                                                    </span>
                                                                )}
                                                                {cred.expiryDate && new Date(cred.expiryDate) < new Date() && (
                                                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border border-red-200 dark:border-red-800">
                                                                        Expired
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                                        {cred.type}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                                    {cred.category || '-'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${cred.environment === 'Prod' ? 'bg-red-100 text-red-800' :
                                                        cred.environment === 'QA' ? 'bg-yellow-100 text-yellow-800' :
                                                            'bg-gray-100 text-gray-800'
                                                        }`}>
                                                        {cred.environment || '-'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                                                    {cred.lastModifiedOn ? formatDate(cred.lastModifiedOn) : '-'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    <div className="flex justify-end items-center space-x-3">
                                                        {hasReadPerm ? (
                                                            <Link href={`/credentials/${cred.id}`} className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300" title="View">
                                                                <Eye className="w-5 h-5" />
                                                            </Link>
                                                        ) : (
                                                            <span className="text-gray-400 italic">Audit only</span>
                                                        )}
                                                        {canEditCred && (
                                                            <Link href={`/credentials/${cred.id}/edit`} className="text-emerald-600 hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300" title="Edit">
                                                                <Edit className="w-5 h-5" />
                                                            </Link>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card List View */}
                        <div className="block md:hidden divide-y divide-gray-100 dark:divide-gray-700/50">
                            {credentials.map((cred: any) => {
                                const hasReadPerm = accessContext.role === 'ADMIN' || accessContext.role === 'SUPER_ADMIN' || cred.createdById === session.user?.id || canAccess(accessContext, 'FEATURE:CREDENTIALS', 'UNMASK');
                                const canEditCred = session.user?.role === 'ADMIN' || session.user?.role === 'SUPER_ADMIN' || cred.createdById === session.user?.id || canAccess(accessContext, 'FEATURE:CREDENTIALS', 'EDIT');

                                return (
                                    <div key={cred.id} className="p-4 flex flex-col gap-3 hover:bg-gray-50 dark:hover:bg-gray-700/20 transition-colors">
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 rounded-full bg-indigo-50 dark:bg-indigo-905/30 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                                    {getIconForType(cred.type)}
                                                </div>
                                                <div>
                                                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                                                        {hasReadPerm ? (
                                                            <Link href={`/credentials/${cred.id}`} className="hover:underline">
                                                                {cred.name}
                                                            </Link>
                                                        ) : (
                                                            <span className="text-gray-500 cursor-not-allowed" title="Auditor view (No detail access)">
                                                                {cred.name}
                                                            </span>
                                                        )}
                                                    </h3>
                                                    <div className="flex gap-1 mt-0.5">
                                                        {cred.isPersonal && (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                                                Personal
                                                            </span>
                                                        )}
                                                        {cred.expiryDate && new Date(cred.expiryDate) < new Date() && (
                                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300 border border-red-200 dark:border-red-850">
                                                                Expired
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {hasReadPerm ? (
                                                    <Link href={`/credentials/${cred.id}`} className="p-1.5 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400" title="View">
                                                        <Eye className="w-4 h-4" />
                                                    </Link>
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic">Audit only</span>
                                                )}
                                                {canEditCred && (
                                                    <Link href={`/credentials/${cred.id}/edit`} className="p-1.5 text-gray-400 hover:text-emerald-600 dark:hover:text-emerald-400" title="Edit">
                                                        <Edit className="w-4 h-4" />
                                                    </Link>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[11px] mt-1 border-t border-gray-100 dark:border-gray-700/40 pt-2">
                                            <div>
                                                <span className="text-gray-400 dark:text-gray-500 block font-medium">Type</span>
                                                <span className="inline-flex mt-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
                                                    {cred.type}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-gray-400 dark:text-gray-500 block font-medium">Env</span>
                                                <span className={`inline-flex mt-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-bold ${cred.environment === 'Prod' ? 'bg-red-105 text-red-800 dark:bg-red-900/40 dark:text-red-350' :
                                                    cred.environment === 'QA' ? 'bg-yellow-105 text-yellow-805 dark:bg-yellow-900/40 dark:text-yellow-350' :
                                                        'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
                                                    }`}>
                                                    {cred.environment || '-'}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-gray-400 dark:text-gray-500 block font-medium">Category</span>
                                                <span className="text-gray-700 dark:text-gray-300 font-medium">{cred.category || '-'}</span>
                                            </div>
                                            <div>
                                                <span className="text-gray-400 dark:text-gray-500 block font-medium">Last Modified</span>
                                                <span className="text-gray-700 dark:text-gray-300 font-medium">
                                                    {cred.lastModifiedOn ? formatDate(cred.lastModifiedOn) : '-'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </>
                )}
            </div>
            
            <PaginationControls 
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={total}
                currentLimit={limitNum}
            />
        </div>
    );
}

