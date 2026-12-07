import { createHash } from 'crypto';
import { mediaStorage, type Media } from '@/lib/storage';

export class MediaVerificationError extends Error {}

export async function findExistingMediaByHash(
  contentHash: string,
  fileSize: number
): Promise<Media | null> {
  const indexedMedia = await mediaStorage.findByContentHash(contentHash);
  if (indexedMedia) return indexedMedia;

  const candidates = (await mediaStorage.list()).filter((media) => media.size === fileSize);

  for (const candidate of candidates) {
    if (candidate.contentHash) {
      if (candidate.contentHash === contentHash) return candidate;
      continue;
    }

    const response = await fetch(candidate.url, { cache: 'no-store' });
    if (!response.ok || !response.body) {
      console.error(`Unable to verify legacy media ${candidate.id}: blob request returned ${response.status}`);
      throw new MediaVerificationError('Unable to check for an existing copy. Please retry the upload.');
    }

    const existingHash = createHash('sha256');
    const reader = response.body.getReader();
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        existingHash.update(value);
      }
    } finally {
      reader.releaseLock();
    }

    const hash = existingHash.digest('hex');
    const indexedCandidate = await mediaStorage.update(candidate.id, { contentHash: hash });
    if (hash === contentHash) return indexedCandidate || candidate;
  }

  return null;
}
