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

  const storySections = await db.storySection.findMany({
    publicCache: true,
    where: { isActive: true },
    orderBy: { orderIndex: 'asc' },
    include: {
      timelineEntries: {
        where: { isActive: true },
        include: { photograph: true },
        orderBy: { date: 'asc' },
      },
    },
  });

  if (storySections.length === 0) {
    return (
      <div className="bg-paper py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">Our Story</h2>
          <p className="hand text-ballpoint text-xl">the register is still being written...</p>
        </div>
      </div>
    );
  }

  const chapters = storySections.map((chapter: any) => ({
    id: `story-${chapter.id}`,
    title: chapter.title,
  }));

  return (
    <>
      {storySections.map((storySection: any, index: number) => {
        return (
          <StoryTimeline
            key={storySection.id}
            sectionId={`story-${storySection.id}`}
            sectionNumber={index + 1}
            sectionCount={storySections.length}
            chapters={index === 0 ? chapters : undefined}
            title={storySection.title}
            description={storySection.description || undefined}
            headingLevel={index === 0 ? 1 : 2}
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
      })}
    </>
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
