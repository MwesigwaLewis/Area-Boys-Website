import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { EventList } from '@/components/sections';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Checking the calendar...</p>
      </div>
    </div>
  );
}

// Async component
async function EventsPageContent() {
  if (!(await isPublicFeatureEnabled('events'))) notFound();

  const events = await db.event.findMany({
    where: { isPublic: true },
    include: { mainImage: true },
    orderBy: [{ startDate: 'asc' }, { orderIndex: 'asc' }],
  });

  return (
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
