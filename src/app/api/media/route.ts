import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { mediaStorage, memberStorage, uploadToBlob } from '@/lib/storage';
import type { Media } from '@/lib/storage';
import sharp from 'sharp';
import { createHash } from 'crypto';

// Next.js's App Router patches the global fetch() and caches calls by
// default unless a route opts out of static rendering. @upstash/redis's
// HTTP client makes its own internal fetch() calls, which Next.js was
// silently caching too — so this route kept serving a stale (often empty)
// snapshot from whenever it was first hit, no matter what actually changed
// in Redis afterward. Confirmed by testing the same storage call in
// isolation outside of Next.js, where it worked correctly every time.
export const dynamic = 'force-dynamic';
import { MEDIA_CONFIG, ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { randomUUID } from 'crypto';
import storage from '@/lib/db-helpers';

class MediaVerificationError extends Error {}

// Helper to process and upload a file to Vercel Blob storage.
// Files are stored on Blob (not local disk) because the app runs on Vercel's
// serverless platform, where the filesystem is ephemeral and read-only outside
// of /tmp — writes to public/uploads would silently vanish (or fail) in production.
async function processUploadedFile(file: File, buffer: Buffer): Promise<{
  id: string;
  filename: string;
  path: string;
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  size: number;
  mimeType: string;
}> {
  const blob = await uploadToBlob({ file: buffer, filename: file.name, contentType: file.type });

  let width: number | undefined;
  let height: number | undefined;
  let thumbnailUrl: string | undefined;

  if (file.type.startsWith('image/')) {
    try {
      const image = sharp(buffer);
      const meta = await image.metadata();
      width = meta.width;
      height = meta.height;

      const thumbBuffer = await image
        .resize(320, 320, { fit: 'cover' })
        .webp({ quality: MEDIA_CONFIG.quality })
        .toBuffer();

      const thumbBlob = await uploadToBlob({
        file: thumbBuffer,
        filename: `thumb-${file.name}.webp`,
        contentType: 'image/webp',
      });
      thumbnailUrl = thumbBlob.url;
    } catch (error) {
      console.error('Error processing image:', error);
    }
  }

  return {
    id: randomUUID(),
    filename: file.name,
    path: blob.path,
    url: blob.url,
    thumbnailUrl,
    width,
    height,
    size: buffer.length,
    mimeType: file.type,
  };
}

async function findExistingMedia(contentHash: string, buffer: Buffer) {
  const indexedMedia = await mediaStorage.findByContentHash(contentHash);
  if (indexedMedia) return indexedMedia;

  const candidates = (await mediaStorage.list()).filter(
    (media) => media.size === buffer.length
  );

  for (const candidate of candidates) {
    if (candidate.contentHash) {
      if (candidate.contentHash === contentHash) return candidate;
      continue;
    }

    const response = await fetch(candidate.url, { cache: 'no-store' });
    if (!response.ok) {
      console.error(`Unable to verify legacy media ${candidate.id}: blob request returned ${response.status}`);
      throw new MediaVerificationError('Unable to check for an existing copy. Please retry the upload.');
    }

    const existingBuffer = Buffer.from(await response.arrayBuffer());
    const existingHash = createHash('sha256').update(existingBuffer).digest('hex');
    const indexedCandidate = await mediaStorage.update(candidate.id, { contentHash: existingHash });
    if (existingHash === contentHash) return indexedCandidate || candidate;
  }

  return null;
}

async function removeDuplicateMedia(media: Media[]): Promise<Media[]> {
  const mediaBySize = new Map<number, Media[]>();
  for (const item of media) {
    const sameSize = mediaBySize.get(item.size) || [];
    sameSize.push(item);
    mediaBySize.set(item.size, sameSize);
  }

  const legacyCandidates = [...mediaBySize.values()]
    .filter((items) => items.length > 1)
    .flat()
    .filter((item) => !item.contentHash);

  for (let offset = 0; offset < legacyCandidates.length; offset += 8) {
    await Promise.all(legacyCandidates.slice(offset, offset + 8).map(async (item) => {
      const response = await fetch(item.url, { cache: 'no-store' });
      if (!response.ok) {
        throw new MediaVerificationError(
          `Unable to verify duplicates in the media library (media ${item.id}, status ${response.status}).`
        );
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      const contentHash = createHash('sha256').update(buffer).digest('hex');
      const indexedItem = await mediaStorage.update(item.id, { contentHash });
      if (!indexedItem) {
        throw new MediaVerificationError(
          `Unable to index media ${item.id} while checking for duplicates.`
        );
      }
      item.contentHash = contentHash;
    }));
  }

  const seenHashes = new Set<string>();
  const seenUrls = new Set<string>();
  return media.filter((item) => {
    if (item.contentHash && seenHashes.has(item.contentHash)) return false;
    if (item.url && seenUrls.has(item.url)) return false;

    if (item.contentHash) seenHashes.add(item.contentHash);
    if (item.url) seenUrls.add(item.url);
    return true;
  });
}

// POST /api/media - Upload media
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 401 }
      );
    }
    
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const relatedTo = formData.get('relatedTo') as string | null;
    const relatedId = formData.get('relatedId') as string | null;
    const altText = formData.get('altText') as string | null;
    const caption = formData.get('caption') as string | null;
    const description = formData.get('description') as string | null;
    const isPublic = formData.get('isPublic') === 'true';
    const isFeatured = formData.get('isFeatured') === 'true';
    
    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No file uploaded' },
        { status: 400 }
      );
    }
    
    // Validate file size
    if (file.size > MEDIA_CONFIG.maxFileSize) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.VALIDATION.FILE_TOO_LARGE },
        { status: 400 }
      );
    }
    
    // Validate file type
    const allowedTypes = [
      ...MEDIA_CONFIG.allowedImageTypes,
      ...MEDIA_CONFIG.allowedAudioTypes,
      ...MEDIA_CONFIG.allowedVideoTypes,
    ];
    
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.VALIDATION.INVALID_FILE_TYPE },
        { status: 400 }
      );
    }
    
    // Determine media type
    let mediaType: 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT' = 'DOCUMENT';
    if (file.type.startsWith('image/')) mediaType = 'IMAGE';
    else if (file.type.startsWith('audio/')) mediaType = 'AUDIO';
    else if (file.type.startsWith('video/')) mediaType = 'VIDEO';
    
    // Check permissions for related content
    if (relatedTo === 'MemberProfile' && relatedId) {
      if (session.user.role !== 'ADMIN') {
        const member = await memberStorage.findById(relatedId);
        if (!member || member.userId !== session.user.id) {
          return NextResponse.json(
            { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
            { status: 403 }
          );
        }
      }
    }
    
    const buffer = Buffer.from(await file.arrayBuffer());
    const contentHash = createHash('sha256').update(buffer).digest('hex');
    const existingMedia = await findExistingMedia(contentHash, buffer);

    if (existingMedia) {
      const media = relatedTo && relatedId
        ? await mediaStorage.addReference(existingMedia.id, relatedTo, relatedId)
        : existingMedia;
      if (!media) throw new Error('Existing media record was not found while linking it to this section.');

      return NextResponse.json({
        success: true,
        data: media,
        reused: true,
        message: 'An identical file already exists; the existing media item was reused.',
      });
    }

    // Process and upload the file to Blob storage
    const processedFile = await processUploadedFile(file, buffer);
    
    // Save to database
    const media = await storage.media.create({
      data: {
        id: processedFile.id,
        filename: processedFile.filename,
        slug: `${processedFile.id}-${Date.now()}`,
        altText: altText || undefined,
        caption: caption || undefined,
        description: description || undefined,
        mediaType,
        mimeType: processedFile.mimeType,
        size: processedFile.size,
        width: processedFile.width,
        height: processedFile.height,
        url: processedFile.url,
        thumbnailUrl: processedFile.thumbnailUrl,
        path: processedFile.path,
        isPublic,
        isFeatured,
        relatedTo,
        relatedId,
        contentHash,
      },
    });
    
    return NextResponse.json({
      success: true,
      data: media,
      reused: false,
      message: SUCCESS_MESSAGES.MEDIA.UPLOADED,
    });
  } catch (error) {
    console.error('Error uploading media:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof MediaVerificationError
          ? error.message
          : 'Failed to upload media',
      },
      { status: 500 }
    );
  }
}

// GET /api/media - Get all media
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const { searchParams } = new URL(request.url);
    
    // Only filter by a field when the caller actually asked for it.
    // URLSearchParams.get() returns null (not undefined) for a missing
    // param — and matchesWhere's "skip unset filters" check only treats
    // undefined as unset, not null. So `mediaType: searchParams.get(...)`
    // was passing a literal null into the where clause whenever the param
    // was omitted, which matchesWhere then required an *exact* match
    // against — excluding every real record (mediaType is never actually
    // null) rather than skipping the filter. This is why the media library
    // showed nothing despite uploads genuinely succeeding: every list
    // request silently filtered out everything. Converting each absent
    // param to undefined (not left as null) fixes all four fields at once.
    const isPublicParam = searchParams.get('isPublic');
    const filters = {
      mediaType: searchParams.get('mediaType') ?? undefined,
      isPublic: isPublicParam === null ? undefined : isPublicParam === 'true',
      relatedTo: searchParams.get('relatedTo') ?? undefined,
      relatedId: searchParams.get('relatedId') ?? undefined,
    };
    
    // If not admin, force public-only regardless of query param (security boundary).
    if (!session?.user || session.user.role !== 'ADMIN') {
      filters.isPublic = true;
    }
    
    let media = await storage.media.findMany({
      where: {
        mediaType: filters.mediaType,
        isPublic: filters.isPublic,
      },
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'desc' }],
    });

    if (filters.relatedTo || filters.relatedId) {
      media = media.filter((item: {
        relatedTo?: string;
        relatedId?: string;
        relatedReferences?: { relatedTo: string; relatedId: string }[];
      }) => {
        const references = [...(item.relatedReferences || [])];
        if (item.relatedTo && item.relatedId) {
          references.push({ relatedTo: item.relatedTo, relatedId: item.relatedId });
        }
        return references.some((reference) =>
          (!filters.relatedTo || reference.relatedTo === filters.relatedTo) &&
          (!filters.relatedId || reference.relatedId === filters.relatedId)
        );
      });
    }

    media = await removeDuplicateMedia(media);
    
    return NextResponse.json({
      success: true,
      data: media,
    });
  } catch (error) {
    console.error('Error fetching media:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof MediaVerificationError
          ? error.message
          : 'Failed to fetch media',
      },
      { status: 500 }
    );
  }
}
