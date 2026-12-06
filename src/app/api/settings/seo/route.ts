import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { seoMetadataStorage } from '@/lib/storage';
import { revalidatePublicSiteContent } from '@/lib/public-content-cache';
import { z } from 'zod';
import { ERROR_MESSAGES } from '@/lib/constants';

const SEOSchema = z.object({
  title: z.string().min(1).max(70),
  description: z.string().min(1).max(300),
  keywords: z.string().optional(),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  ogImage: z.string().optional(),
  twitterCard: z.enum(['summary', 'summary_large_image']).optional(),
  isIndexable: z.boolean().default(true),
});

// This manages one site-wide default SEO record (pageType: 'site',
// pageId: 'default'), not per-page metadata — per-page SEO would need a
// page-type/page-id selector added to this route and its admin UI.
const DEFAULT_PAGE_TYPE = 'site';
const DEFAULT_PAGE_ID = 'default';

// GET /api/settings/seo — fetch the site-wide default SEO record
export async function GET() {
  try {
    const existing = await seoMetadataStorage.findByIndex('pageId', DEFAULT_PAGE_ID);
    return NextResponse.json({ success: true, data: existing || null });
  } catch (error) {
    console.error('Error fetching SEO settings:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch SEO settings' }, { status: 500 });
  }
}

// PUT /api/settings/seo — upsert the site-wide default SEO record
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = SEOSchema.parse(body);

    const existing = await seoMetadataStorage.findByIndex('pageId', DEFAULT_PAGE_ID);
    const record = existing
      ? await seoMetadataStorage.update(existing.id, validatedData)
      : await seoMetadataStorage.create({
          pageType: DEFAULT_PAGE_TYPE,
          pageId: DEFAULT_PAGE_ID,
          ...validatedData,
        } as any); // createdAt/updatedAt are auto-generated internally (see createGenericStorage.create) despite the stricter compile-time signature

    revalidatePublicSiteContent();
    return NextResponse.json({ success: true, data: record, message: 'SEO settings updated successfully' });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: 'Validation failed', details: error.issues }, { status: 400 });
    }
    console.error('Error updating SEO settings:', error);
    return NextResponse.json({ success: false, error: 'Failed to update SEO settings' }, { status: 500 });
  }
}
