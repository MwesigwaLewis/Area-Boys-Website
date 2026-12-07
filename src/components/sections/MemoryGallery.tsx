'use client';

import { Button, MediaEngagementBar, MediaPreview } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import { Image as ImageIcon, Calendar, MapPin, Play, X } from 'lucide-react';
import { useState } from 'react';

interface Memory {
  id: string;
  title: string;
  slug: string;
  caption?: string | null;
  description?: string | null;
  date?: Date | null;
  location?: string | null;
  imagePositionX?: number;
  imagePositionY?: number;
  likesEnabled?: boolean;
  downloadsEnabled?: boolean;
  mainImage?: {
    id?: string;
    url?: string;
    altText?: string;
    mediaType?: string;
    mimeType?: string;
    thumbnailUrl?: string;
  } | null;
  isFeatured: boolean;
  isPublic: boolean;
}

interface MemoryGalleryProps {
  memories: Memory[];
  title?: string;
  subtitle?: string;
  layout?: 'grid' | 'masonry';
  likesGloballyEnabled?: boolean;
  downloadsGloballyEnabled?: boolean;
}

const ROTATIONS = ['-rotate-2', 'rotate-1', '-rotate-1', 'rotate-2', 'rotate-0', '-rotate-1'];
const ITEMS_PER_PAGE = 12;

export default function MemoryGallery({
  memories,
  title = 'Memories',
  subtitle = "Moments to remember",
  layout = 'grid',
  likesGloballyEnabled = true,
  downloadsGloballyEnabled = true,
}: MemoryGalleryProps) {
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(memories.length / ITEMS_PER_PAGE);
  const paginatedMemories = memories.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );
  const firstImageIndex = paginatedMemories.findIndex((memory) =>
    memory.mainImage?.url &&
    memory.mainImage.mediaType !== 'VIDEO' &&
    !memory.mainImage.mimeType?.startsWith('video/')
  );

  if (memories.length === 0) {
    return (
      <section className="section bg-paper">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">{title}</h2>
          <p className="hand text-ballpoint text-xl">{subtitle}</p>
          <p className="text-ink/40 mt-8 text-sm">No memories pinned up yet.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-14 max-w-2xl">
          <p className="hand text-ballpoint text-xl mb-1">the scrapbook</p>
          <h1 className="text-4xl md:text-6xl text-ink">{title}</h1>
          <p className="text-ink/60 text-lg mt-3">{subtitle}</p>
        </div>

        {/* Scrapbook grid */}
        <div className={cn('grid gap-x-6 gap-y-10', layout === 'masonry' ? 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3')}>
          {paginatedMemories.map((memory, i) => (
            <div
              key={memory.id}
              className={cn('group text-left', ROTATIONS[i % ROTATIONS.length], 'hover:rotate-0 transition-transform')}
            >
              <div className="bg-paper-white border border-ink/15 p-3 pb-4 shadow-[0_10px_24px_-14px_rgba(42,36,25,0.4)]">
                <button
                  type="button"
                  onClick={() => setSelectedMemory(memory)}
                  className="block w-full text-left"
                >
                  <div className="relative w-full h-56 overflow-hidden bg-ballpoint-light">
                    {memory.mainImage?.url ? (
                      <MediaPreview
                        media={memory.mainImage as { url: string; mediaType?: string; mimeType?: string; thumbnailUrl?: string }}
                        alt={memory.mainImage.altText || memory.title}
                        muted
                        objectPosition={`${memory.imagePositionX ?? 50}% ${memory.imagePositionY ?? 50}%`}
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                        priority={i === firstImageIndex}
                        className="grayscale-[10%] group-hover:grayscale-0 transition-all duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="w-10 h-10 text-ballpoint" />
                      </div>
                    )}
                    {(memory.mainImage?.mediaType === 'VIDEO' || memory.mainImage?.mimeType?.startsWith('video/')) && (
                      <span className="absolute bottom-3 right-3 w-9 h-9 rounded-full bg-ink/75 text-paper-white flex items-center justify-center">
                        <Play className="w-4 h-4 fill-current" />
                      </span>
                    )}
                    {memory.isFeatured && (
                      <div className="absolute top-2 left-2 stamp text-stamp text-[0.6rem] bg-paper-white px-1.5 py-0.5">
                        Featured
                      </div>
                    )}
                  </div>
                  {/* Caption written under the photo, like a real album */}
                  <p className="hand text-ink text-xl mt-3 leading-tight">{memory.title}</p>
                  <div className="flex gap-3 mt-1 text-ink/45 text-xs">
                    {memory.date && (
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDate(memory.date)}
                      </span>
                    )}
                    {memory.location && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {memory.location}
                      </span>
                    )}
                  </div>
                </button>
                {(likesGloballyEnabled || downloadsGloballyEnabled) && (
                  <MediaEngagementBar
                    contentType="memory"
                    contentId={memory.id}
                    contentLabel="memory"
                    likesEnabled={likesGloballyEnabled && memory.likesEnabled !== false}
                    downloadsEnabled={downloadsGloballyEnabled && memory.downloadsEnabled !== false}
                    downloadMediaId={memory.mainImage?.id}
                    className="mt-3 border-t border-ink/10 pt-2"
                  />
                )}
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <nav aria-label="Memory pages" className="mt-10 flex items-center justify-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-ink/55">Page {currentPage} of {totalPages}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              disabled={currentPage === totalPages}
            >
              Next
            </Button>
          </nav>
        )}

        {/* Modal — album page detail */}
        {selectedMemory && (
          <div
            className="fixed inset-0 z-50 bg-ink/70 flex items-center justify-center p-4"
            onClick={() => setSelectedMemory(null)}
          >
            <div
              className="max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-paper-white border-2 border-ink p-6 md:p-8 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setSelectedMemory(null)}
                className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center border border-ink/30 text-ink/60 hover:text-stamp hover:border-stamp transition-colors"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

              <h2 className="text-3xl md:text-4xl text-ink pr-10">{selectedMemory.title}</h2>
              <div className="flex gap-4 mt-2 text-ink/55 text-sm">
                {selectedMemory.date && (
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" /> {formatDate(selectedMemory.date)}
                  </span>
                )}
                {selectedMemory.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" /> {selectedMemory.location}
                  </span>
                )}
              </div>

              {selectedMemory.mainImage?.url && (
                <div className="relative w-full h-80 md:h-96 overflow-hidden mt-6 border border-ink/15">
                  <MediaPreview
                    media={selectedMemory.mainImage as { url: string; mediaType?: string; mimeType?: string; thumbnailUrl?: string }}
                    alt={selectedMemory.mainImage.altText || selectedMemory.title}
                    controls
                    objectPosition={`${selectedMemory.imagePositionX ?? 50}% ${selectedMemory.imagePositionY ?? 50}%`}
                  />
                </div>
              )}

              {selectedMemory.caption && (
                <p className="hand text-ballpoint text-2xl mt-6">{selectedMemory.caption}</p>
              )}

              {selectedMemory.description && (
                <p className="text-ink/70 whitespace-pre-wrap leading-relaxed mt-4">{selectedMemory.description}</p>
              )}

              <div className="mt-8 flex justify-end">
                <Button variant="outline" onClick={() => setSelectedMemory(null)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
