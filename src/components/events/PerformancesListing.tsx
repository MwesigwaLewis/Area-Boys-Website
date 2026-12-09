'use client';

import { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, MapPin, Video } from 'lucide-react';
import Link from 'next/link';
import { Button, Card, MediaEngagementBar, MediaPreview, YouTubePlayer } from '@/components/ui';
import type { PreviewableMedia } from '@/components/ui';
import { PAGINATION_CONFIG } from '@/lib/constants';
import { formatDate } from '@/lib/utils';

interface PerformanceListingItem {
  id: string;
  title: string;
  date?: string | null;
  location?: string | null;
  description?: string | null;
  youtubeVideoId?: string | null;
  video?: (PreviewableMedia & { id: string }) | null;
  event?: { slug: string; title: string } | null;
  likesEnabled?: boolean;
  downloadsEnabled?: boolean;
}

interface PerformancesListingProps {
  performances: PerformanceListingItem[];
  eventsEnabled: boolean;
  likesGloballyEnabled: boolean;
  downloadsGloballyEnabled: boolean;
}

function getRequestedPage(): number {
  const value = Number(new URLSearchParams(window.location.search).get('page'));
  return Number.isSafeInteger(value) && value > 0 ? value : 1;
}

export function PerformancesListing({
  performances,
  eventsEnabled,
  likesGloballyEnabled,
  downloadsGloballyEnabled,
}: PerformancesListingProps) {
  const pageSize = PAGINATION_CONFIG.defaultLimit;
  const totalPages = Math.ceil(performances.length / pageSize);
  const lastPage = Math.max(totalPages, 1);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const syncPageFromUrl = () => {
      setCurrentPage(Math.min(getRequestedPage(), lastPage));
    };

    syncPageFromUrl();
    window.addEventListener('popstate', syncPageFromUrl);
    return () => window.removeEventListener('popstate', syncPageFromUrl);
  }, [lastPage]);

  const pageHref = (page: number) => page === 1 ? '/performances' : `/performances?page=${page}`;
  const changePage = (page: number) => {
    const nextPage = Math.max(1, Math.min(page, lastPage));
    window.history.pushState(null, '', pageHref(nextPage));
    setCurrentPage(nextPage);
  };
  const pagePerformances = performances.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <main className="min-h-screen bg-paper">
      <section className="section ruled-page">
        <div className="container mx-auto px-4">
          <header className="mb-12 max-w-3xl">
            <p className="hand mb-1 text-xl text-ballpoint">the stage &amp; the stories</p>
            <h1 className="text-4xl text-ink md:text-6xl">Performances</h1>
            <p className="mt-4 text-lg text-ink/60">
              Watch the band bring the music to life at schools, gatherings, and special events.
            </p>
          </header>

          {pagePerformances.length ? (
            <div className="grid gap-8 md:grid-cols-2">
              {pagePerformances.map((performance) => (
                <Card key={performance.id} className="overflow-hidden">
                  <div className="aspect-video bg-ink">
                    {performance.video?.url ? (
                      <MediaPreview
                        media={performance.video}
                        alt={performance.title}
                        controls
                        preload="metadata"
                      />
                    ) : performance.youtubeVideoId ? (
                      <YouTubePlayer videoId={performance.youtubeVideoId} title={performance.title} />
                    ) : null}
                  </div>
                  <div className="p-5">
                    <h2 className="font-display text-2xl text-ink">{performance.title}</h2>
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink/55">
                      {performance.date && (
                        <span className="inline-flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-ballpoint" />
                          {formatDate(performance.date)}
                        </span>
                      )}
                      {performance.location && (
                        <span className="inline-flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-ballpoint" />
                          {performance.location}
                        </span>
                      )}
                    </div>
                    {performance.description && (
                      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-ink/70">
                        {performance.description}
                      </p>
                    )}
                    {eventsEnabled && performance.event && (
                      <Link
                        href={`/events/${performance.event.slug}`}
                        className="mt-5 inline-flex items-center gap-2 text-sm text-ballpoint underline underline-offset-4 hover:text-stamp"
                      >
                        <Video className="h-4 w-4" />
                        Event details: {performance.event.title}
                      </Link>
                    )}
                    {(likesGloballyEnabled || downloadsGloballyEnabled) && (
                      <MediaEngagementBar
                        contentType="performance"
                        contentId={performance.id}
                        contentLabel="performance"
                        likesEnabled={likesGloballyEnabled && performance.likesEnabled !== false}
                        downloadsEnabled={downloadsGloballyEnabled && performance.downloadsEnabled !== false}
                        downloadMediaId={performance.video?.id}
                        className="mt-4 border-t border-ink/10 pt-3"
                      />
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="p-8 text-center">
              <Video className="mx-auto mb-4 h-10 w-10 text-ballpoint" />
              <p className="text-ink/60">Performance videos will appear here as they are shared.</p>
            </Card>
          )}

          {totalPages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Performance pages">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage === 1}
                onClick={() => changePage(currentPage - 1)}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <span className="text-sm text-ink/60" aria-current="page">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={currentPage === totalPages}
                onClick={() => changePage(currentPage + 1)}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </nav>
          )}
        </div>
      </section>
    </main>
  );
}
