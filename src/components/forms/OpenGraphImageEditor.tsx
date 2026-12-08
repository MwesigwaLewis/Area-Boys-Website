'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Move, Upload } from 'lucide-react';
import { uploadAdminMedia } from '@/lib/admin-media-upload';

interface OpenGraphImageEditorProps {
  value?: string;
  onChange: (mediaId: string, mediaUrl?: string) => void;
}

interface ImageSource {
  url: string;
  isObjectUrl: boolean;
}

interface CropPosition {
  x: number;
  y: number;
}

const outputWidth = 1200;
const outputHeight = 630;
const outputAspectRatio = outputWidth / outputHeight;

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function OpenGraphImageEditor({ value, onChange }: OpenGraphImageEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    position: CropPosition;
  } | null>(null);
  const [source, setSource] = useState<ImageSource | null>(() => value ? { url: value, isObjectUrl: false } : null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [position, setPosition] = useState<CropPosition>({ x: 0.5, y: 0.5 });
  const [zoom, setZoom] = useState(1);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('Preparing crop...');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSource(value ? { url: value, isObjectUrl: false } : null);
    setPosition({ x: 0.5, y: 0.5 });
    setZoom(1);
    setError(null);
  }, [value]);

  useEffect(() => {
    if (!source) {
      setImage(null);
      return;
    }

    let active = true;
    const loadedImage = new window.Image();
    if (!source.isObjectUrl) loadedImage.crossOrigin = 'anonymous';
    loadedImage.onload = () => {
      if (active) {
        setImage(loadedImage);
        setError(null);
      }
    };
    loadedImage.onerror = () => {
      if (active) setError('Could not load this image. Upload the original file to adjust its crop.');
    };
    loadedImage.src = source.url;

    return () => {
      active = false;
      if (source.isObjectUrl) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Choose an image file to create the share image.');
      return;
    }

    setError(null);
    setImage(null);
    setPosition({ x: 0.5, y: 0.5 });
    setZoom(1);
    setSource({ url: URL.createObjectURL(file), isObjectUrl: true });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!image || isUploading) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX,
      clientY: event.clientY,
      position,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !image) return;

    const frame = event.currentTarget.getBoundingClientRect();
    const imageAspectRatio = image.naturalWidth / image.naturalHeight;
    const widthRatio = Math.max(1, imageAspectRatio / outputAspectRatio) * zoom;
    const heightRatio = Math.max(1, outputAspectRatio / imageAspectRatio) * zoom;
    const horizontalTravel = frame.width * (1 - widthRatio);
    const verticalTravel = frame.height * (1 - heightRatio);

    setPosition({
      x: Math.abs(horizontalTravel) < 1 ? drag.position.x : clamp(drag.position.x + (event.clientX - drag.clientX) / horizontalTravel),
      y: Math.abs(verticalTravel) < 1 ? drag.position.y : clamp(drag.position.y + (event.clientY - drag.clientY) / verticalTravel),
    });
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const saveCrop = async () => {
    if (!image || !source) return;

    setIsUploading(true);
    setError(null);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Your browser could not prepare the cropped image.');

      context.fillStyle = '#171717';
      context.fillRect(0, 0, outputWidth, outputHeight);
      context.save();
      context.filter = 'blur(24px) brightness(0.55)';
      const backgroundScale = Math.max(outputWidth / image.naturalWidth, outputHeight / image.naturalHeight) * 1.15;
      const backgroundWidth = image.naturalWidth * backgroundScale;
      const backgroundHeight = image.naturalHeight * backgroundScale;
      context.drawImage(
        image,
        (outputWidth - backgroundWidth) / 2,
        (outputHeight - backgroundHeight) / 2,
        backgroundWidth,
        backgroundHeight
      );
      context.restore();

      const scale = Math.max(outputWidth / image.naturalWidth, outputHeight / image.naturalHeight) * zoom;
      const imageWidth = image.naturalWidth * scale;
      const imageHeight = image.naturalHeight * scale;
      context.drawImage(
        image,
        (outputWidth - imageWidth) * position.x,
        (outputHeight - imageHeight) * position.y,
        imageWidth,
        imageHeight
      );

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error('Could not export the cropped image.'));
        }, 'image/jpeg', 0.92);
      });
      const file = new File([blob], 'open-graph-share-image.jpg', { type: 'image/jpeg' });
      const media = await uploadAdminMedia(file, {
        altText: 'Site Open Graph share image',
        isPublic: true,
        onStatus: (status) => setUploadStatus(status === 'checking' ? 'Checking for duplicates...' : 'Uploading cropped image...'),
      });

      onChange(media.id, media.url);
      setSource({ url: media.url, isObjectUrl: false });
    } catch (cropError) {
      setError(
        cropError instanceof DOMException && cropError.name === 'SecurityError'
          ? 'This hosted image cannot be cropped from its current URL. Upload the original image file to continue.'
          : cropError instanceof Error
            ? cropError.message
            : 'Could not save the cropped image. Please try again.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  const imageAspectRatio = image ? image.naturalWidth / image.naturalHeight : outputAspectRatio;
  const previewWidthRatio = Math.max(1, imageAspectRatio / outputAspectRatio) * zoom;
  const previewHeightRatio = Math.max(1, outputAspectRatio / imageAspectRatio) * zoom;

  return (
    <div className="space-y-3">
      <label className="text-ink/70 text-xs font-display uppercase tracking-wider block">Share Image</label>

      {source ? (
        <div className="space-y-3">
          <div
            className={`relative w-full overflow-hidden border-2 border-ink bg-ink touch-none select-none ${image && !isUploading ? 'cursor-grab active:cursor-grabbing' : ''}`}
            style={{ aspectRatio: `${outputWidth} / ${outputHeight}` }}
            role="group"
            aria-label="Open Graph crop preview. Drag the image to reposition it."
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
          >
            {image && (
              <>
                <div
                  className="absolute -inset-[5%] scale-105 bg-cover bg-center blur-xl brightness-50"
                  style={{ backgroundImage: `url(${JSON.stringify(source.url)})` }}
                  aria-hidden="true"
                />
                <div className="absolute inset-0 bg-ink/20" aria-hidden="true" />
                <div
                  className="absolute"
                  style={{
                    backgroundImage: `url(${JSON.stringify(source.url)})`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                    width: `${previewWidthRatio * 100}%`,
                    height: `${previewHeightRatio * 100}%`,
                    left: `${(1 - previewWidthRatio) * position.x * 100}%`,
                    top: `${(1 - previewHeightRatio) * position.y * 100}%`,
                  }}
                  aria-hidden="true"
                />
                <span className="absolute bottom-2 left-2 flex items-center gap-1 bg-ink/75 px-2 py-1 text-xs text-paper-white">
                  <Move className="h-3 w-3" /> Drag to reposition
                </span>
              </>
            )}
            {!image && !error && <Loader2 className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 animate-spin text-paper-white" />}
          </div>

          {image && (
            <label className="flex items-center gap-3 text-xs text-ink/70">
              <span className="shrink-0">Zoom</span>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.01"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                disabled={isUploading}
                className="w-full accent-ballpoint"
                aria-label="Zoom share image"
              />
              <span className="w-10 text-right">{zoom.toFixed(2)}×</span>
            </label>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="inline-flex items-center gap-2 border border-ink/25 px-3 py-2 text-xs text-ink hover:border-ballpoint disabled:opacity-50"
            >
              <Upload className="h-4 w-4" /> Choose another image
            </button>
            <button
              type="button"
              onClick={() => {
                setSource(null);
                setImage(null);
                setPosition({ x: 0.5, y: 0.5 });
                onChange('', undefined);
              }}
              disabled={isUploading}
              className="border border-ink/25 px-3 py-2 text-xs text-ink hover:border-stamp disabled:opacity-50"
            >
              Remove image
            </button>
            <button
              type="button"
              onClick={saveCrop}
              disabled={!image || isUploading}
              className="ml-auto inline-flex items-center gap-2 bg-ballpoint px-3 py-2 text-xs text-paper-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isUploading ? uploadStatus : 'Save crop'}
            </button>
          </div>
          <p className="text-ink/45 text-xs">
            Drag to position the photo and zoom out to include more of it. Any uncovered edges use a blurred version of the photo.
          </p>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex flex-col items-center justify-center gap-2 border-2 border-dashed border-ink/25 p-6 text-ink/70 hover:border-ballpoint hover:bg-ballpoint-light"
        >
          <Upload className="h-6 w-6 text-ballpoint" />
          <span className="text-sm font-medium">Choose a share image</span>
        </button>
      )}

      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
      {error && (
        <p role="alert" className="flex items-center gap-1 text-xs text-stamp">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
        </p>
      )}
      {!error && <p className="text-ink/45 text-xs">The saved crop is exported at 1200×630 pixels. Save the SEO settings after saving the crop.</p>}
    </div>
  );
}
