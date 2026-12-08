import { MEDIA_CONFIG } from '@/lib/constants';

const compressibleImageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const compressionQualities = [0.9, 0.82, 0.74, 0.66, 0.58, 0.5, 0.42, 0.34];
const maxImageDimension = 4096;

function canvasToWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Your browser could not compress this image. Choose a different image and try again.'));
      } else if (blob.type !== 'image/webp') {
        reject(new Error('Your browser does not support WebP image compression. Choose a different image and try again.'));
      } else {
        resolve(blob);
      }
    }, 'image/webp', quality);
  });
}

async function compressMemberImage(file: File): Promise<File> {
  if (typeof createImageBitmap !== 'function') {
    throw new Error('Your browser cannot compress this image. Choose a smaller image and try again.');
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This image could not be opened for compression. Choose a different image and try again.');
  }

  try {
    const scale = Math.min(1, maxImageDimension / Math.max(bitmap.width, bitmap.height));
    let width = Math.max(1, Math.round(bitmap.width * scale));
    let height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    if (!context) {
      throw new Error('Your browser could not prepare this image for compression. Choose a different image and try again.');
    }

    for (let resizeAttempt = 0; resizeAttempt < 8; resizeAttempt += 1) {
      canvas.width = width;
      canvas.height = height;
      context.drawImage(bitmap, 0, 0, width, height);

      for (const quality of compressionQualities) {
        const compressedBlob = await canvasToWebp(canvas, quality);
        if (compressedBlob.size <= MEDIA_CONFIG.maxMemberImageSize) {
          const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
          return new File([compressedBlob], `${baseName}-compressed.webp`, {
            type: 'image/webp',
            lastModified: file.lastModified,
          });
        }
      }

      width = Math.max(1, Math.floor(width * 0.8));
      height = Math.max(1, Math.floor(height * 0.8));
    }
  } finally {
    bitmap.close();
  }

  throw new Error('This image could not be compressed below 15 MB. Choose a smaller image and try again.');
}

export async function prepareMemberMediaFile(
  file: File,
  onCompressionStart?: () => void
): Promise<File | null> {
  if (!file.type.startsWith('image/')) {
    if (file.size > MEDIA_CONFIG.maxFileSize) {
      throw new Error('Member audio and video uploads are limited to 10 MB per file.');
    }
    return file;
  }

  if (file.size <= MEDIA_CONFIG.maxMemberImageSize) return file;
  if (file.type === 'image/gif') {
    throw new Error('Animated GIFs cannot be compressed without losing animation. Choose a smaller image instead.');
  }
  if (!compressibleImageTypes.has(file.type)) {
    throw new Error('This image format cannot be compressed in the browser. Choose a smaller JPEG, PNG, or WebP image instead.');
  }

  const fileSizeMb = (file.size / (1024 * 1024)).toFixed(1);
  const shouldCompress = window.confirm(
    `This image is ${fileSizeMb} MB, above the 15 MB upload limit. Compress it to WebP and upload it? Compression may slightly reduce image quality. Choose Cancel to skip it and select another image.`
  );
  if (!shouldCompress) return null;

  onCompressionStart?.();
  return compressMemberImage(file);
}
