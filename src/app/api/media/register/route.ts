import { NextRequest, NextResponse } from 'next/server';
import { del, head } from '@vercel/blob';
import { auth } from '@/lib/auth';
import { mediaStorage, memberStorage } from '@/lib/storage';
import { findExistingMediaByHash } from '@/lib/media-deduplication';
import storage from '@/lib/db-helpers';
import { z } from 'zod';
import { MEDIA_CONFIG } from '@/lib/constants';
import { createHash } from 'crypto';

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
  relatedTo: z.literal('MemberProfile').optional(),
  relatedId: z.string().min(1).optional(),
}).refine(
  (metadata) => Boolean(metadata.relatedTo) === Boolean(metadata.relatedId),
  'The member profile reference is incomplete.'
);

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
    const user = session?.user;
    const isAdmin = user?.role === 'ADMIN';
    const isMember = user?.role === 'MEMBER';
    if (!isAdmin && !isMember) {
      return NextResponse.json(
        { success: false, error: 'Sign in with a member account to register an image upload.' },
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

    if (isMember) {
      if (!data.mimeType.startsWith('image/') || blob.size > MEDIA_CONFIG.maxMemberImageSize) {
        return NextResponse.json(
          { success: false, error: 'Member image uploads are limited to 15 MB.' },
          { status: 413 }
        );
      }
      if (data.relatedTo === 'MemberProfile' && data.relatedId) {
        const member = await memberStorage.findById(data.relatedId);
        if (!member || member.userId !== user?.id) {
          return NextResponse.json(
            { success: false, error: 'You can only upload photos for your own member profile.' },
            { status: 403 }
          );
        }
      }
    }

    const existing = await mediaStorage.findById(data.id);
    if (existing) {
      if (existing.url !== blob.url) {
        return NextResponse.json(
          { success: false, error: 'This upload identifier is already in use.' },
          { status: 409 }
        );
      }
      if (data.relatedTo && data.relatedId) {
        const linkedMedia = await mediaStorage.addReference(existing.id, data.relatedTo, data.relatedId);
        if (!linkedMedia) {
          throw new Error('The uploaded file exists but could not be linked to the requested profile.');
        }
        return NextResponse.json({ success: true, data: linkedMedia });
      }
      return NextResponse.json({ success: true, data: existing });
    }

    let contentHash = data.contentHash;
    if (isMember) {
      const response = await fetch(data.url, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Could not verify the uploaded image in cloud storage (${response.status}).`);
      }
      const imageBuffer = Buffer.from(await response.arrayBuffer());
      contentHash = createHash('sha256').update(imageBuffer).digest('hex');

      const duplicate = await findExistingMediaByHash(contentHash, blob.size);
      if (duplicate) {
        const linkedMedia = data.relatedTo && data.relatedId
          ? await mediaStorage.addReference(duplicate.id, data.relatedTo, data.relatedId)
          : duplicate;
        if (!linkedMedia) {
          throw new Error('The existing image could not be linked to the requested profile.');
        }
        await del(data.url);
        return NextResponse.json({
          success: true,
          data: linkedMedia,
          reused: true,
          message: 'An identical file already exists; the existing media item was reused.',
        });
      }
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
        contentHash,
        url: blob.url,
        path: blob.pathname,
        isPublic: data.isPublic,
        isFeatured: false,
        relatedTo: data.relatedTo,
        relatedId: data.relatedId,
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
