import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import storage from '@/lib/db-helpers';

function contentDisposition(filename: string) {
  const fallbackName = filename.replace(/[^a-zA-Z0-9._-]/g, '_') || 'media';
  const encodedName = encodeURIComponent(filename).replace(/[!'()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodedName}`;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user || !['ADMIN', 'MEMBER'].includes(session.user.role)) {
      return NextResponse.json(
        { success: false, error: 'You must be signed in to download media.' },
        { status: 401 }
      );
    }

    const { id } = await params;
    const media = await storage.media.findUnique({ where: { id } });
    if (!media || (session.user.role !== 'ADMIN' && !media.isPublic)) {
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
