import Image from 'next/image';
import { cn } from '@/lib/utils';

interface ProfilePhotoImageProps {
  src: string;
  alt: string;
  positionX?: number | null;
  positionY?: number | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}

export function ProfilePhotoImage({
  src,
  alt,
  positionX = 50,
  positionY = 50,
  className,
  sizes,
  priority = false,
}: ProfilePhotoImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn('object-cover', className)}
      style={{ objectPosition: `${positionX ?? 50}% ${positionY ?? 50}%` }}
    />
  );
}
