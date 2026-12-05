/**
 * Vercel Blob Storage Client
 * Handles file uploads, downloads, and deletions using Vercel Blob.
 *
 * API targets @vercel/blob ^0.24.0:
 *   - put(pathname, body, opts) -> { url, downloadUrl, pathname, contentType }
 *   - del(pathnameOrUrl | string[]) -> void
 *   - list({ prefix, limit, cursor }) -> { blobs, cursor?, hasMore }
 *   - (get was removed from @vercel/blob; use list()/blob.url instead)
 *   - This SDK version has no custom metadata support on put/list. Callers
 *     that need alt text, captions, etc. should persist that in the app's
 *     own database record (see mediaStorage) rather than on the blob itself.
 *
 * Paths use deliberate media-type prefixes (media/images/..., media/audio/...).
 */

import { put, del, list } from '@vercel/blob';

export type MediaType = 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT';

export interface BlobFile {
  id: string;
  filename: string;
  originalFilename: string;
  path: string;
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  size: number;
  mimeType: string;
  mediaType: MediaType;
  uploadDate: string; // ISO string
}

export interface UploadOptions {
  file: File | Buffer;
  filename?: string;
  contentType?: string;
}

export interface ListOptions {
  prefix?: string;
  limit?: number;
  cursor?: string;
}

export function getMediaType(mimeType: string): MediaType {
  if (mimeType.startsWith('image/')) return 'IMAGE';
  if (mimeType.startsWith('audio/')) return 'AUDIO';
  if (mimeType.startsWith('video/')) return 'VIDEO';
  return 'DOCUMENT';
}

/** Infer media type from a blob pathname's media/{images,audio,video}/... prefix. */
function getMediaTypeFromPath(pathname: string): MediaType {
  if (pathname.startsWith('media/images/')) return 'IMAGE';
  if (pathname.startsWith('media/audio/')) return 'AUDIO';
  if (pathname.startsWith('media/video/')) return 'VIDEO';
  return 'DOCUMENT';
}

function mediaPrefix(mediaType: MediaType): string {
  switch (mediaType) {
    case 'IMAGE':
      return 'media/images';
    case 'AUDIO':
      return 'media/audio';
    case 'VIDEO':
      return 'media/video';
    default:
      return 'media/documents';
  }
}

export function generateBlobFilename(originalName: string): string {
  const ext = originalName.split('.').pop()?.toLowerCase() || '';
  const base = originalName
    .split('.')
    .slice(0, -1)
    .join('.')
    .replace(/[^a-zA-Z0-9-_]/g, '-')
    .substring(0, 100) || 'file';
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${base}-${timestamp}-${random}.${ext}`;
}

export async function uploadToBlob(options: UploadOptions): Promise<BlobFile> {
  const isFileObject = options.file instanceof File;
  const buffer = isFileObject
    ? Buffer.from(await (options.file as File).arrayBuffer())
    : (options.file as Buffer);
  const originalFilename = isFileObject ? (options.file as File).name : options.filename || 'file';
  const contentType = isFileObject ? (options.file as File).type : options.contentType || 'application/octet-stream';
  const size = buffer.length;
  const mediaType = getMediaType(contentType);
  const filename = generateBlobFilename(originalFilename);
  const pathname = `${mediaPrefix(mediaType)}/${filename}`;
  const blob = await put(pathname, buffer, {
    access: 'public',
    addRandomSuffix: false,
    contentType,
  });
  return {
    id: blob.pathname,
    filename,
    originalFilename,
    path: blob.pathname,
    url: blob.url,
    size,
    mimeType: contentType,
    mediaType,
    uploadDate: new Date().toISOString(),
  };
}

export async function deleteFromBlob(pathOrUrl: string): Promise<void> {
  try { await del(pathOrUrl); } catch (error) {
    console.error('Error deleting from Blob:', error);
    throw error;
  }
}

export async function deleteMultipleFromBlob(pathsOrUrls: string[]): Promise<void> {
  try { await del(pathsOrUrls); } catch (error) {
    console.error('Error deleting multiple files from Blob:', error);
    throw error;
  }
}

export async function listBlobFiles(
  options: ListOptions & { mediaType?: MediaType } = {}
): Promise<{ files: BlobFile[]; nextCursor?: string; hasMore?: boolean }> {
  const prefix = options.prefix
    ? `media/${options.prefix}`
    : options.mediaType
      ? mediaPrefix(options.mediaType)
      : 'media';
  const result = await list({ prefix, limit: options.limit, cursor: options.cursor });
  const files: BlobFile[] = (result.blobs || []).map((blob) => ({
    id: blob.pathname,
    filename: blob.pathname.split('/').pop() || '',
    originalFilename: blob.pathname.split('/').pop() || '',
    path: blob.pathname,
    url: blob.url,
    size: blob.size,
    mimeType: 'application/octet-stream',
    mediaType: getMediaTypeFromPath(blob.pathname),
    uploadDate: blob.uploadedAt.toISOString(),
  }));
  return { files, nextCursor: result.cursor, hasMore: result.hasMore };
}

export async function getBlobStorageUsage(): Promise<{ bytes: number; fileCount: number }> {
  let bytes = 0;
  let fileCount = 0;
  let cursor: string | undefined;

  do {
    const page = await list({ limit: 1000, cursor });
    for (const blob of page.blobs) {
      bytes += blob.size;
      fileCount += 1;
    }

    if (!page.hasMore) break;
    if (!page.cursor || page.cursor === cursor) {
      throw new Error('Blob storage pagination did not return a next cursor');
    }
    cursor = page.cursor;
  } while (true);

  return { bytes, fileCount };
}

export function getPublicUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return path;
}

const blobStorage = {
  uploadToBlob, deleteFromBlob, deleteMultipleFromBlob, listBlobFiles, getBlobStorageUsage, getPublicUrl, getMediaType,
};

export default blobStorage;
