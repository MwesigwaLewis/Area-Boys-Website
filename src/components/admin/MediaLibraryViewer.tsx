'use client';

import { useEffect, useRef } from 'react';
import { ExternalLink, FileText, Music, X } from 'lucide-react';
import { Button, MediaPreview } from '@/components/ui';
import SongPlayer from '@/components/sections/SongPlayer';

export interface MediaLibraryItem {
  id: string;
  filename: string;
  title?: string | null;
  altText?: string | null;
  description?: string | null;
  mediaType: 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT';
  mimeType: string;
  url: string;
  thumbnailUrl?: string | null;
}

interface MediaLibraryViewerProps {
  media: MediaLibraryItem;
  onClose: () => void;
}

export default function MediaLibraryViewer({ media, onClose }: MediaLibraryViewerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const title = media.title || media.filename;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-ink/80 p-3 sm:p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-viewer-title"
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden border-2 border-ink bg-paper-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between gap-4 border-b border-ink/15 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.18em] text-ballpoint">
              {media.mediaType}
            </p>
            <h2 id="media-viewer-title" className="truncate font-display text-lg text-ink sm:text-xl">
              {title}
            </h2>
          </div>
          <Button
            ref={closeButtonRef}
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close media viewer"
            title="Close media viewer"
          >
            <X className="h-5 w-5" />
          </Button>
        </header>

        <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto bg-ink p-3 sm:p-6">
          {media.mediaType === 'IMAGE' && (
            <div className="relative h-[70vh] max-h-[800px] min-h-[220px] w-full">
              <MediaPreview
                media={media}
                alt={media.altText || title}
                sizes="(min-width: 1024px) 900px, 100vw"
                className="object-contain"
              />
            </div>
          )}

          {media.mediaType === 'VIDEO' && (
            <div className="aspect-video max-h-[70vh] w-full">
              <MediaPreview
                media={media}
                alt={media.altText || title}
                controls
                preload="auto"
              />
            </div>
          )}

          {media.mediaType === 'AUDIO' && (
            <div className="w-full max-w-2xl border-2 border-ink bg-paper-white p-5 sm:p-8">
              <div className="mb-5 flex items-center gap-3">
                <Music className="h-8 w-8 text-ballpoint" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-medium text-ink">{title}</p>
                  <p className="text-xs uppercase tracking-wider text-ink/50">{media.mimeType}</p>
                </div>
              </div>
              <SongPlayer audioUrl={media.url} title={title} />
            </div>
          )}

          {media.mediaType === 'DOCUMENT' && media.mimeType === 'application/pdf' && (
            <div className="flex h-[75vh] w-full flex-col gap-3">
              <iframe
                src={media.url}
                title={title}
                className="min-h-0 flex-1 bg-white"
              />
              <Button asChild variant="secondary" className="self-end">
                <a href={media.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open PDF
                </a>
              </Button>
            </div>
          )}

          {media.mediaType === 'DOCUMENT' && media.mimeType !== 'application/pdf' && (
            <div className="max-w-md text-center text-paper-white">
              <FileText className="mx-auto mb-4 h-12 w-12" aria-hidden="true" />
              <p className="font-display text-xl">{title}</p>
              <p className="mt-2 text-sm text-paper-white/70">
                This file type can’t be previewed here. Open or download the file to view it.
              </p>
              <Button asChild variant="secondary" className="mt-5">
                <a href={media.url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Open file
                </a>
              </Button>
            </div>
          )}
        </div>

        {media.description && (
          <p className="border-t border-ink/15 px-4 py-3 text-sm text-ink/65 sm:px-6">
            {media.description}
          </p>
        )}
      </section>
    </div>
  );
}
