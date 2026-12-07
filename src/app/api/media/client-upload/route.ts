import { NextRequest, NextResponse } from 'next/server';
import { generateClientTokenFromReadWriteToken } from '@vercel/blob/client';
import { auth } from '@/lib/auth';
import { MEDIA_CONFIG } from '@/lib/constants';
import { findExistingMediaByHash } from '@/lib/media-deduplication';
import { z } from 'zod';

const allowedContentTypes = [
  ...MEDIA_CONFIG.allowedImageTypes,
  ...MEDIA_CONFIG.allowedAudioTypes,
  ...MEDIA_CONFIG.allowedVideoTypes,
];

const ClientUploadMetadataSchema = z.object({
  id: z.string().uuid(),
  filename: z.string().trim().min(1).max(255),
  mimeType: z.string().refine((value) => allowedContentTypes.includes(value), 'Unsupported file type'),
  altText: z.string().max(500).optional(),
  isPublic: z.boolean().default(true),
  contentHash: z.string().regex(/^[a-f0-9]{64}$/i),
  size: z.number().int().nonnegative(),
});

const UploadTokenRequestSchema = z.object({
  type: z.literal('blob.generate-client-token'),
  payload: z.object({
    pathname: z.string().min(1),
    clientPayload: z.string().min(1),
  }),
});

function getMediaPath(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'media/images';
  if (mimeType.startsWith('audio/')) return 'media/audio';
  if (mimeType.startsWith('video/')) return 'media/video';
  return 'media/documents';
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Administrator access is required for large uploads.' },
        { status: 403 }
      );
    }

    const requestData = UploadTokenRequestSchema.parse(await request.json());
    const metadata = ClientUploadMetadataSchema.parse(
      JSON.parse(requestData.payload.clientPayload)
    );
    const expectedPath = `${getMediaPath(metadata.mimeType)}/${metadata.id}`;
    if (requestData.payload.pathname !== expectedPath) {
      return NextResponse.json(
        { success: false, error: 'The requested upload path is not valid.' },
        { status: 400 }
      );
    }

    const existingMedia = await findExistingMediaByHash(metadata.contentHash, metadata.size);
    if (existingMedia) {
      return NextResponse.json({
        success: true,
        data: { media: existingMedia },
        reused: true,
        message: 'An identical file already exists; the existing media item was reused.',
      });
    }

    const clientToken = await generateClientTokenFromReadWriteToken({
      pathname: expectedPath,
      allowedContentTypes: [metadata.mimeType],
      addRandomSuffix: false,
      validUntil: Date.now() + 6 * 60 * 60 * 1000,
      // Intentionally omit maximumSizeInBytes for admin-only large uploads.
    });

    return NextResponse.json({ success: true, data: { clientToken } });
  } catch (error) {
    console.error('Error authorizing direct media upload:', error);
    const message = error instanceof z.ZodError
      ? error.issues[0]?.message || 'The upload details are invalid.'
      : error instanceof Error && /token|blob storage/i.test(error.message)
        ? 'Cloud storage is not configured for direct uploads. Please contact an administrator.'
        : error instanceof Error
          ? error.message
          : 'Cloud storage could not authorize this upload.';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
