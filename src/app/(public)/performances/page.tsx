import { Calendar, ChevronLeft, ChevronRight, MapPin, Video } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Button, Card, MediaEngagementBar, MediaPreview, YouTubePlayer } from '@/components/ui';
import { PAGINATION_CONFIG } from '@/lib/constants';
import db from '@/lib/db-helpers';
import { formatDate } from '@/lib/utils';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';
import { getYouTubeVideoId } from '@/lib/youtube';

type PerformancesPageProps = {
  searchParams: Promise<{ page?: string | string[] }>;
};

export default async function PerformancesPage({ searchParams }: PerformancesPageProps) {
  const [performancesEnabled, eventsEnabled, likesGloballyEnabled, downloadsGloballyEnabled] = await Promise.all([
    isPublicFeatureEnabled('performances'),
    isPublicFeatureEnabled('events'),
    isPublicFeatureEnabled('media_likes'),
    isPublicFeatureEnabled('media_download_counts'),
  ]);
  if (!performancesEnabled) notFound();

  const { page: rawPage } = await searchParams;
  const pageValue = Array.isArray(rawPage) ? rawPage[0] : rawPage;
  const parsedPage = pageValue ? Number(pageValue) : 1;
  const requestedPage = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const performances = await db.performance.findMany({
    publicCache: true,
    where: { isPublic: true },
    include: { video: true, ...(eventsEnabled ? { event: true } : {}) },
    orderBy: [{ date: 'desc' }, { orderIndex: 'asc' }],
  });
  const playablePerformances = performances
    .map((performance: any) => ({
      ...performance,
      youtubeVideoId: getYouTubeVideoId(performance.youtubeUrl),
    }))
    .filter((performance: any) => performance.video?.url || performance.youtubeVideoId);
  const pageSize = PAGINATION_CONFIG.defaultLimit;
  const totalPages = Math.ceil(playablePerformances.length / pageSize);
  const currentPage = Math.min(requestedPage, Math.max(totalPages, 1));
  const pagePerformances = playablePerformances.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const pageHref = (page: number) => page === 1 ? '/performances' : `/performances?page=${page}`;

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
              {pagePerformances.map((performance: any) => (
                <Card key={performance.id} className="overflow-hidden">
                  <div className="aspect-video bg-ink">
                    {performance.video?.url ? (
                      <MediaPreview
                        media={performance.video}
                        alt={performance.title}
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <YouTubePlayer videoId={performance.youtubeVideoId} title={performance.title} />
                    )}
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
              {currentPage > 1 ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={pageHref(currentPage - 1)}>
                    <ChevronLeft className="mr-1 h-4 w-4" />
                    Previous
                  </Link>
                </Button>
              ) : (
                <Button type="button" variant="outline" size="sm" disabled>
                  <ChevronLeft className="mr-1 h-4 w-4" />
                  Previous
                </Button>
              )}
              <span className="text-sm text-ink/60" aria-current="page">
                Page {currentPage} of {totalPages}
              </span>
              {currentPage < totalPages ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={pageHref(currentPage + 1)}>
                    Next
                    <ChevronRight className="ml-1 h-4 w-4" />
                  </Link>
                </Button>
              ) : (
                <Button type="button" variant="outline" size="sm" disabled>
                  Next
                  <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              )}
            </nav>
          )}
        </div>
      </section>
    </main>
  );
}
