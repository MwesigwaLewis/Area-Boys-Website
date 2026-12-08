'use client';

import { put } from '@vercel/blob/client';
import { sha256 } from '@noble/hashes/sha2';
import { bytesToHex } from '@noble/hashes/utils';
import { MEDIA_CONFIG } from '@/lib/constants';

interface MediaUploadOptions {
  altText?: string;
  isPublic?: boolean;
  onStatus?: (status: 'checking' | 'uploading') => void;
  relatedTo?: 'MemberProfile';
  relatedId?: string;
}

interface RegisteredMedia {
  id: string;
  url: string;
  mediaType: 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT';
  reused?: boolean;
}

interface ApiResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  reused?: boolean;
}

const serverUploadThreshold = 4 * 1024 * 1024;
const hashChunkSize = 4 * 1024 * 1024;

async function hashFile(file: File): Promise<string> {
  const hash = sha256.create();

  for (let offset = 0; offset < file.size; offset += hashChunkSize) {
    const chunk = await file.slice(offset, offset + hashChunkSize).arrayBuffer();
    hash.update(new Uint8Array(chunk));
  }

  return bytesToHex(hash.digest());
}

function getMediaPath(mimeType: string): string {
  if (mimeType.startsWith('image/')) return 'media/images';
  if (mimeType.startsWith('audio/')) return 'media/audio';
  if (mimeType.startsWith('video/')) return 'media/video';
  return 'media/documents';
}

async function readApiResult<T>(response: Response): Promise<ApiResult<T>> {
  try {
    return await response.json() as ApiResult<T>;
  } catch {
    return { success: false, error: `Upload service returned an unreadable response (${response.status}).` };
  }
}

async function uploadMedia(
  file: File,
  options: MediaUploadOptions,
  audience: 'ADMIN' | 'MEMBER'
): Promise<RegisteredMedia> {
  options.onStatus?.('checking');

  if (audience === 'ADMIN' && file.size <= serverUploadThreshold) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('altText', options.altText || file.name);
    formData.append('isPublic', String(options.isPublic ?? true));

    let response: Response;
    try {
      response = await fetch('/api/media', { method: 'POST', body: formData });
    } catch {
      throw new Error('Could not reach the media upload service. Check your connection and retry.');
    }

    const result = await readApiResult<RegisteredMedia>(response);
    if (!response.ok || !result.success || !result.data) {
      throw new Error(result.error || `The upload request failed (${response.status}).`);
    }
    return { ...result.data, reused: result.reused };
  }

  const id = crypto.randomUUID();
  const filename = file.name.slice(0, 255);
  const mimeType = file.type;
  const contentHash = await hashFile(file);
  const pathname = `${getMediaPath(mimeType)}/${id}`;
  const uploadTokenUrl = '/api/media/client-upload';
  const clientPayload = JSON.stringify({
    id,
    filename,
    mimeType,
    contentHash,
    size: file.size,
    altText: options.altText || filename,
    isPublic: options.isPublic ?? true,
    relatedTo: options.relatedTo,
    relatedId: options.relatedId,
  });

  let tokenResponse: Response;
  try {
    tokenResponse = await fetch(uploadTokenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'blob.generate-client-token',
        payload: {
          pathname,
          clientPayload,
        },
      }),
    });
  } catch {
    throw new Error('Could not reach the upload authorization service. Check your connection and retry.');
  }
  const tokenResult = await readApiResult<{ clientToken?: string; media?: RegisteredMedia }>(tokenResponse);
  if (!tokenResponse.ok || !tokenResult.success || !tokenResult.data) {
    throw new Error(tokenResult.error || `Could not authorize the upload (${tokenResponse.status}).`);
  }
  if (tokenResult.reused) {
    if (!tokenResult.data.media) {
      throw new Error('The duplicate check found an existing file but did not return its media record.');
    }
    return { ...tokenResult.data.media, reused: true };
  }
  if (!tokenResult.data.clientToken) {
    throw new Error('The upload authorization response did not include a client token.');
  }

  let blob: Awaited<ReturnType<typeof put>>;
  options.onStatus?.('uploading');
  try {
    blob = await put(pathname, file, {
      access: 'public',
      token: tokenResult.data.clientToken,
      contentType: mimeType,
      multipart: true,
    });
  } catch (uploadError) {
    throw new Error(
      uploadError instanceof Error
        ? `Cloud storage upload failed: ${uploadError.message}`
        : 'Cloud storage upload failed. Please retry the upload.'
    );
  }

  let registerResponse: Response;
  try {
    registerResponse = await fetch('/api/media/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        filename,
        mimeType,
        altText: options.altText || filename,
        isPublic: options.isPublic ?? true,
        contentHash,
        url: blob.url,
        pathname: blob.pathname,
        relatedTo: options.relatedTo,
        relatedId: options.relatedId,
      }),
    });
  } catch {
    throw new Error('The file reached cloud storage, but the app could not save it to the media library. Check your connection and retry.');
  }
  const registerResult = await readApiResult<RegisteredMedia>(registerResponse);
  if (!registerResponse.ok || !registerResult.success || !registerResult.data) {
    throw new Error(registerResult.error || `The upload completed but could not be added to the media library (${registerResponse.status}).`);
  }

  return { ...registerResult.data, reused: registerResult.reused };
}

export async function uploadAdminMedia(
  file: File,
  options: MediaUploadOptions = {}
): Promise<RegisteredMedia> {
  return uploadMedia(file, options, 'ADMIN');
}

export async function uploadMemberImage(
  file: File,
  options: MediaUploadOptions = {}
): Promise<RegisteredMedia> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only images can use direct member uploads.');
  }
  if (file.size > MEDIA_CONFIG.maxMemberImageSize) {
    throw new Error('Member image uploads are limited to 15 MB. Compress this image or choose a smaller one.');
  }
  if (Boolean(options.relatedTo) !== Boolean(options.relatedId)) {
    throw new Error('The member profile reference is incomplete.');
  }

  return uploadMedia(file, options, 'MEMBER');
}
