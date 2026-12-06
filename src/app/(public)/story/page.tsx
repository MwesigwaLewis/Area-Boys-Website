import { LoadingScreen } from '@/components/ui';
import db from '@/lib/db-helpers';
import { Suspense } from 'react';
import { StoryTimeline } from '@/components/sections';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';
import { notFound } from 'next/navigation';

// Loading fallback
function Loading() {
  return <LoadingScreen message="Turning the page..." />;
}

// Async component
async function StoryPageContent() {
  if (!(await isPublicFeatureEnabled('story'))) notFound();

  const storySection = await db.storySection.findFirst({
    publicCache: true,
    where: { isActive: true },
    include: {
      timelineEntries: {
        where: { isActive: true },
        include: { photograph: true },
        orderBy: { date: 'asc' },
      },
    },
  });

  if (!storySection) {
    return (
      <div className="section bg-paper">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">Our Story</h2>
          <p className="hand text-ballpoint text-xl">the register is still being written...</p>
        </div>
      </div>
    );
  }

  return (
    <StoryTimeline
      title={storySection.title}
      description={storySection.description || undefined}
      entries={storySection.timelineEntries.map((entry: any) => ({
        id: entry.id,
        date: entry.date,
        title: entry.title,
        description: entry.description,
        location: entry.location || undefined,
        photograph: entry.photograph || undefined,
      }))}
    />
  );
}

// Main page component
export default function StoryPage() {
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <StoryPageContent />
      </main>
    </Suspense>
  );
}
