import { NextRequest, NextResponse } from 'next/server';
import { head } from '@vercel/blob';
import { auth } from '@/lib/auth';
import { mediaStorage } from '@/lib/storage';
import storage from '@/lib/db-helpers';
import { z } from 'zod';
import { MEDIA_CONFIG } from '@/lib/constants';

const allowedContentTypes = [
  ...MEDIA_CONFIG.allowedImageTypes,
  ...MEDIA_CONFIG.allowedAudioTypes,
  ...MEDIA_CONFIG.allowedVideoTypes,
];

const RegisterMediaSchema = z.object({
  id: z.string().uuid(),
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().refine((value) => allowedContentTypes.includes(value), 'Unsupported file type'),
  contentHash: z.string().regex(/^[a-f0-9]{64}$/i),
  altText: z.string().max(500).optional(),
  isPublic: z.boolean().default(true),
  url: z.string().url(),
  pathname: z.string().min(1),
});

function getMediaPath(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'media/images';
  if (mimeType.startsWith('audio/')) return 'media/audio';
  if (mimeType.startsWith('video/')) return 'media/video';
  return 'media/documents';
}

function getMediaType(mimeType: string): 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT' {
  if (mimeType.startsWith('image/')) return 'IMAGE';
  if (mimeType.startsWith('audio/')) return 'AUDIO';
  if (mimeType.startsWith('video/')) return 'VIDEO';
  return 'DOCUMENT';
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Administrator access is required to register this upload.' },
        { status: 403 }
      );
    }

    const data = RegisterMediaSchema.parse(await request.json());
    const expectedPath = `${getMediaPath(data.mimeType)}/${data.id}`;
    let url: URL;
    try {
      url = new URL(data.url);
    } catch {
      return NextResponse.json(
        { success: false, error: 'The uploaded file URL is invalid.' },
        { status: 400 }
      );
    }

    if (
      url.protocol !== 'https:' ||
      !url.hostname.endsWith('.public.blob.vercel-storage.com') ||
      decodeURIComponent(url.pathname.slice(1)) !== expectedPath ||
      data.pathname !== expectedPath
    ) {
      return NextResponse.json(
        { success: false, error: 'The uploaded file could not be verified in cloud storage.' },
        { status: 400 }
      );
    }

    const blob = await head(data.url);
    if (blob.pathname !== expectedPath || blob.contentType !== data.mimeType) {
      return NextResponse.json(
        { success: false, error: 'The uploaded file details did not match the selected file.' },
        { status: 400 }
      );
    }

    const existing = await mediaStorage.findById(data.id);
    if (existing) {
      if (existing.url !== blob.url) {
        return NextResponse.json(
          { success: false, error: 'This upload identifier is already in use.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: true, data: existing });
    }

    const media = await storage.media.create({
      data: {
        id: data.id,
        filename: data.filename,
        slug: `${data.id}-${Date.now()}`,
        altText: data.altText,
        mediaType: getMediaType(blob.contentType || data.mimeType),
        mimeType: blob.contentType || data.mimeType,
        size: blob.size,
        contentHash: data.contentHash,
        url: blob.url,
        path: blob.pathname,
        isPublic: data.isPublic,
        isFeatured: false,
      },
    });

    return NextResponse.json({ success: true, data: media });
  } catch (error) {
    console.error('Error registering direct media upload:', error);
    const message = error instanceof z.ZodError
      ? error.issues[0]?.message || 'The uploaded file details are invalid.'
      : error instanceof Error
        ? `Could not finish saving the uploaded file: ${error.message}`
        : 'Could not finish saving the uploaded file. Please retry or contact an administrator.';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
