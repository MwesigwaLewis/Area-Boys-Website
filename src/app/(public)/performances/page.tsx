import { notFound } from 'next/navigation';
import { PerformancesListing } from '@/components/events/PerformancesListing';
import db from '@/lib/db-helpers';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';
import type { Event, Media, Performance } from '@/lib/storage/redis';
import { getYouTubeVideoId } from '@/lib/youtube';

type PerformanceWithMedia = Omit<Performance, 'date'> & {
  date?: string | Date | null;
  video?: Media | null;
  event?: Pick<Event, 'slug' | 'title'> | null;
};

export default async function PerformancesPage() {
  const [performancesEnabled, eventsEnabled, likesGloballyEnabled, downloadsGloballyEnabled] = await Promise.all([
    isPublicFeatureEnabled('performances'),
    isPublicFeatureEnabled('events'),
    isPublicFeatureEnabled('media_likes'),
    isPublicFeatureEnabled('media_download_counts'),
  ]);
  if (!performancesEnabled) notFound();

  const performances: PerformanceWithMedia[] = await db.performance.findMany({
    publicCache: true,
    where: { isPublic: true },
    include: { video: true, ...(eventsEnabled ? { event: true } : {}) },
    orderBy: [{ date: 'desc' }, { orderIndex: 'asc' }],
  });

  const playablePerformances = performances
    .map((performance) => ({
      ...performance,
      date: performance.date instanceof Date
        ? performance.date.toISOString()
        : performance.date ?? null,
      youtubeVideoId: getYouTubeVideoId(performance.youtubeUrl),
    }))
    .filter((performance) => performance.video?.url || performance.youtubeVideoId);

  return (
    <PerformancesListing
      performances={playablePerformances}
      eventsEnabled={eventsEnabled}
      likesGloballyEnabled={likesGloballyEnabled}
      downloadsGloballyEnabled={downloadsGloballyEnabled}
    />
  );
}
