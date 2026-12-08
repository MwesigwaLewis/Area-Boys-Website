import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  deleteFromBlob,
  albumStorage,
  eventStorage,
  heroStorage,
  memberStorage,
  memoryStorage,
  mediaStorage,
  seoMetadataStorage,
  siteSettingsStorage,
  songStorage,
  timelineStorage,
  updateStorage,
} from '@/lib/storage';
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
const OPEN_GRAPH_IMAGE_FILENAME = 'open-graph-share-image.jpg';
const OPEN_GRAPH_IMAGE_ALT_TEXT = 'Site Open Graph share image';

async function removeUnusedOpenGraphImages(currentUrl: string | undefined): Promise<string | undefined> {
  try {
    const mediaItems = await mediaStorage.list({ mediaType: 'IMAGE' });
    const unusedCandidates = mediaItems.filter((media) =>
      media.url !== currentUrl &&
      !media.isFeatured &&
      media.filename.toLowerCase() === OPEN_GRAPH_IMAGE_FILENAME &&
      media.altText === OPEN_GRAPH_IMAGE_ALT_TEXT
    );
    if (!unusedCandidates.length) return;

    const [
      siteSettings,
      hero,
      seoRecords,
      members,
      timelines,
      songs,
      albums,
      memories,
      events,
      updates,
    ] = await Promise.all([
      siteSettingsStorage.get(),
      heroStorage.get(),
      seoMetadataStorage.list(),
      memberStorage.listAll(),
      timelineStorage.list(),
      songStorage.list(),
      albumStorage.list(),
      memoryStorage.list(),
      eventStorage.list(),
      updateStorage.list(),
    ]);
    const contentRecords: object[] = [...members, ...timelines, ...songs, ...albums, ...memories, ...events, ...updates];
    let cleanupFailed = false;
    let retainedInUse = false;

    for (const media of unusedCandidates) {
      const references = [...(media.relatedReferences || [])];
      if (media.relatedTo && media.relatedId) {
        references.push({ relatedTo: media.relatedTo, relatedId: media.relatedId });
      }
      const isUsedBySiteSettings =
        siteSettings?.logoUrl === media.url || siteSettings?.faviconUrl === media.url;
      const isUsedByHero = hero?.backgroundImageId === media.id;
      const isUsedBySeo = seoRecords.some(
        (record) =>
          record.ogImage === media.url ||
          record.twitterImage === media.url ||
          (record.schemaData && JSON.stringify(record.schemaData).includes(media.url))
      );
      const isUsedByContent = contentRecords.some((record) => {
        const serializedRecord = JSON.stringify(record);
        return serializedRecord.includes(media.id) || serializedRecord.includes(media.url);
      });

      if (references.length > 0 || isUsedBySiteSettings || isUsedByHero || isUsedBySeo || isUsedByContent) {
        retainedInUse = true;
        continue;
      }

      try {
        await mediaStorage.delete(media.id);
        await deleteFromBlob(media.path);
        if (media.thumbnailUrl) await deleteFromBlob(media.thumbnailUrl);
      } catch (error) {
        cleanupFailed = true;
        console.error(`Failed to delete unused Open Graph media ${media.id}:`, error);
      }
    }

    if (cleanupFailed) {
      return 'SEO settings were saved, but one or more unused crops could not be fully removed. Check the media library and server logs.';
    }
    return retainedInUse ? 'Some older crops were kept because they are still referenced elsewhere.' : undefined;
  } catch (error) {
    console.error('Failed to find unused Open Graph crops for cleanup:', error);
    return 'SEO settings were saved, but unused crops could not be checked for safe removal.';
  }
}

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

    if (!record) throw new Error('SEO settings could not be saved.');
    const cleanupWarning = await removeUnusedOpenGraphImages(record.ogImage);

    revalidatePublicSiteContent();
    return NextResponse.json({
      success: true,
      data: record,
      message: 'SEO settings updated successfully',
      ...(cleanupWarning ? { cleanupWarning } : {}),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: 'Validation failed', details: error.issues }, { status: 400 });
    }
    console.error('Error updating SEO settings:', error);
    return NextResponse.json({ success: false, error: 'Failed to update SEO settings' }, { status: 500 });
  }
}
