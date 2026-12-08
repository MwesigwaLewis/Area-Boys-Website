'use client';

import { ImagePositionPicker } from '@/components/forms/ImagePositionPicker';
import { MediaUploadField } from '@/components/forms/MediaUploadField';

interface ProfilePhotoUploadFieldProps {
  value: string;
  previewUrl?: string;
  positionX: number;
  positionY: number;
  onMediaChange: (mediaId: string, mediaUrl?: string) => void;
  onPositionChange: (x: number, y: number) => void;
}

export function ProfilePhotoUploadField({
  value,
  previewUrl,
  positionX,
  positionY,
  onMediaChange,
  onPositionChange,
}: ProfilePhotoUploadFieldProps) {
  return (
    <div className="w-full space-y-4">
      <MediaUploadField
        label="Profile Photo"
        value={value}
        previewUrl={previewUrl}
        onChange={onMediaChange}
        accept="image/*"
        kind="image"
      />
      {value && previewUrl && (
        <ImagePositionPicker
          src={previewUrl}
          alt="Profile photo framing preview"
          x={positionX}
          y={positionY}
          onChange={onPositionChange}
          aspectRatio={1}
          previewCaption="Profile photo"
        />
      )}
    </div>
  );
}
