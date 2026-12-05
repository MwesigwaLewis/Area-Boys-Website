import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { MemoryGallery } from '@/components/sections';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Flipping through the album...</p>
      </div>
    </div>
  );
}

// Async component
async function MemoriesPageContent() {
  if (!(await isPublicFeatureEnabled('memories'))) notFound();

  const memories = await db.memory.findMany({
    where: { isPublic: true },
    include: { mainImage: true },
    orderBy: [{ isFeatured: 'desc' }, { orderIndex: 'asc' }, { date: 'desc' }],
  });

  return (
    <MemoryGallery
      memories={memories.map((m: any) => ({
        id: m.id,
        title: m.title,
        slug: m.slug,
        caption: m.caption || undefined,
        description: m.description || undefined,
        date: m.date || undefined,
        location: m.location || undefined,
        mainImage: m.mainImage || undefined,
        isFeatured: m.isFeatured,
        isPublic: m.isPublic,
      }))}
      title="Memories"
      subtitle="Moments to remember"
      layout="grid"
    />
  );
}

// Main page component
export default function MemoriesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <MemoriesPageContent />
      </main>
    </Suspense>
  );
}
