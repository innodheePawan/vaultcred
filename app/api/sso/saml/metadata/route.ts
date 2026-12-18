import { NextRequest, NextResponse } from 'next/server';
import { getAppBaseUrl, getSsoConfig, getSsoUrls } from '@/lib/sso/config';
import { samlMetadata } from '@/lib/sso/saml';

export const dynamic = 'force-dynamic';

/** Service-provider metadata (entity ID + ACS URL) to upload into the identity provider. */
export async function GET(req: NextRequest) {
    const urls = getSsoUrls(getAppBaseUrl(req.headers));
    const xml = samlMetadata(await getSsoConfig(), urls);
    return new NextResponse(xml, { headers: { 'Content-Type': 'application/samlmetadata+xml' } });
}
