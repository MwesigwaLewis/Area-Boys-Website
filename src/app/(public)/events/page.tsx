import { LoadingScreen } from '@/components/ui';
import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { EventList } from '@/components/sections';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';
import Link from 'next/link';

// Loading fallback
function Loading() {
  return <LoadingScreen message="Checking the calendar..." />;
}

// Async component
async function EventsPageContent() {
  const [eventsEnabled, performancesEnabled] = await Promise.all([
    isPublicFeatureEnabled('events'),
    isPublicFeatureEnabled('performances'),
  ]);
  if (!eventsEnabled) notFound();

  const events = await db.event.findMany({
    publicCache: true,
    where: { isPublic: true },
    include: { mainImage: true },
    orderBy: [{ startDate: 'asc' }, { orderIndex: 'asc' }],
  });

  return (
    <>
      <EventList
        events={events.map((e: any) => ({
          id: e.id,
          title: e.title,
          slug: e.slug,
          description: e.description || undefined,
          startDate: e.startDate,
          endDate: e.endDate || undefined,
          startTime: e.startTime || undefined,
          endTime: e.endTime || undefined,
          location: e.location || undefined,
          venue: e.venue || undefined,
          address: e.address || undefined,
          status: e.status,
          isFeatured: e.isFeatured,
          isPublic: e.isPublic,
          mainImage: e.mainImage || undefined,
        }))}
        title="Events"
        subtitle="Our performances and gatherings"
        showPast={true}
      />
      {performancesEnabled && (
        <div className="container mx-auto px-4 pb-12 text-center">
          <Link
            href="/performances"
            className="inline-flex items-center border-b border-ballpoint pb-1 text-ballpoint transition-colors hover:border-stamp hover:text-stamp"
          >
            Watch band performances
          </Link>
        </div>
      )}
    </>
  );
}

// Main page component
export default function EventsPage() {
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <EventsPageContent />
      </main>
    </Suspense>
  );
}
