'use client';

import Image from 'next/image';
import { cn } from '@/lib/utils';
import { VideoPlayer } from './VideoPlayer';

export interface PreviewableMedia {
  url: string;
  mediaType?: string;
  mimeType?: string;
  thumbnailUrl?: string | null;
  altText?: string | null;
}

interface MediaPreviewProps {
  media: PreviewableMedia;
  alt: string;
  className?: string;
  controls?: boolean;
  controlsOnHover?: boolean;
  muted?: boolean;
  preload?: 'none' | 'metadata' | 'auto';
  priority?: boolean;
  sizes?: string;
  objectPosition?: string;
}

export function MediaPreview({
  media,
  alt,
  className,
  controls = false,
  controlsOnHover = false,
  muted = false,
  preload = 'metadata',
  priority = false,
  sizes,
  objectPosition,
}: MediaPreviewProps) {
  const isVideo = media.mediaType === 'VIDEO' || media.mimeType?.startsWith('video/');

  if (isVideo) {
    if (controls) {
      return (
        <VideoPlayer
          src={media.url}
          poster={media.thumbnailUrl || undefined}
          alt={alt}
          muted={muted}
          preload={preload}
          controlsOnHover={controlsOnHover}
          className={className}
          objectPosition={objectPosition}
        />
      );
    }

    return (
      <video
        src={media.url}
        poster={media.thumbnailUrl || undefined}
        controls={false}
        muted={muted}
        playsInline
        preload={preload}
        aria-label={alt}
        className={cn('w-full h-full object-contain', className)}
        style={objectPosition ? { objectPosition } : undefined}
      />
    );
  }

  return (
    <Image
      src={media.url}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn('object-cover', className)}
      style={objectPosition ? { objectPosition } : undefined}
    />
  );
}
