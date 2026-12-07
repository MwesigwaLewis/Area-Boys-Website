import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import {
  mediaEngagementStorage,
  mediaStorage,
  memoryStorage,
  performanceStorage,
  type MediaEngagementContentType,
} from '@/lib/storage';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

function contentDisposition(filename: string) {
  const fallbackName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'media';
  const encodedName = encodeURIComponent(filename).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    const { id } = await params;
    const contentTypeParam = request.nextUrl.searchParams.get('contentType');
    const contentId = request.nextUrl.searchParams.get('contentId');
    const hasPublicContext = Boolean(contentTypeParam || contentId);
    const publicContentType: MediaEngagementContentType | null =
      contentTypeParam === 'memory' || contentTypeParam === 'performance'
        ? contentTypeParam
        : null;
    if (hasPublicContext && (!publicContentType || !contentId)) {
      return NextResponse.json(
        { success: false, error: 'The public download request is invalid.' },
        { status: 400 }
      );
    }

    if (!session?.user && !hasPublicContext) {
      return NextResponse.json(
        { success: false, error: 'You must be signed in to download media.' },
        { status: 401 }
      );
    }

    const media = await mediaStorage.findById(id);
    if (!media) {
      return NextResponse.json(
        { success: false, error: 'Media file not found.' },
        { status: 404 }
      );
    }

    if (hasPublicContext && contentId && publicContentType) {
      let isPublicContent = false;
      let itemDownloadsEnabled = false;
      let expectedMediaId: string | null | undefined;
      if (publicContentType === 'memory') {
        const item = await memoryStorage.findById(contentId);
        isPublicContent = item?.isPublic === true;
        itemDownloadsEnabled = item?.downloadsEnabled !== false;
        expectedMediaId = item?.mainImageId;
      } else {
        const item = await performanceStorage.findById(contentId);
        isPublicContent = item?.isPublic === true;
        itemDownloadsEnabled = item?.downloadsEnabled !== false;
        expectedMediaId = item?.videoId;
      }
      const featureEnabled = await isPublicFeatureEnabled(
        publicContentType === 'memory' ? 'memories' : 'events'
      );
      const downloadsEnabled = await isPublicFeatureEnabled('media_download_counts');
      if (
        !isPublicContent ||
        !itemDownloadsEnabled ||
        !featureEnabled ||
        !downloadsEnabled ||
        expectedMediaId !== id
      ) {
        return NextResponse.json(
          { success: false, error: 'This media is not available for public download.' },
          { status: 404 }
        );
      }
    } else if (
      !session?.user ||
      !['ADMIN', 'MEMBER'].includes(session.user.role) ||
      (session.user.role !== 'ADMIN' && !media.isPublic)
    ) {
      return NextResponse.json(
        { success: false, error: 'Media file not found.' },
        { status: 404 }
      );
    }

    const mediaUrl = new URL(media.url);
    if (
      mediaUrl.protocol !== 'https:' ||
      !mediaUrl.hostname.endsWith('.public.blob.vercel-storage.com')
    ) {
      return NextResponse.json(
        { success: false, error: 'This media file cannot be downloaded securely.' },
        { status: 502 }
      );
    }

    const blobResponse = await fetch(mediaUrl, {
      cache: 'no-store',
      redirect: 'error',
    });
    if (!blobResponse.ok || !blobResponse.body) {
      console.error(`Unable to download media ${id}: blob request returned ${blobResponse.status}`);
      return NextResponse.json(
        { success: false, error: 'Unable to download this media file right now.' },
        { status: 502 }
      );
    }

    if (publicContentType && contentId) {
      await mediaEngagementStorage.incrementDownloads(publicContentType, contentId);
    }

    const headers = new Headers({
      'Content-Type': media.mimeType || 'application/octet-stream',
      'Content-Disposition': contentDisposition(media.filename),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    const contentLength = blobResponse.headers.get('content-length');
    if (contentLength) headers.set('Content-Length', contentLength);

    return new NextResponse(blobResponse.body, { headers });
  } catch (error) {
    console.error('Error downloading media:', error);
    return NextResponse.json(
      { success: false, error: 'Unable to download this media file right now.' },
      { status: 500 }
    );
  }
}
