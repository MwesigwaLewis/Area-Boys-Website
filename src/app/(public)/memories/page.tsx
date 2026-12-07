import { LoadingScreen } from '@/components/ui';
import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { MemoryGallery } from '@/components/sections';
import { getPublicSiteConfig, isPublicFeatureEnabled } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return <LoadingScreen message="Flipping through the album..." />;
}

// Async component
async function MemoriesPageContent() {
  if (!(await isPublicFeatureEnabled('memories'))) notFound();
  const { featureFlags } = await getPublicSiteConfig();

  const memories = await db.memory.findMany({
    publicCache: true,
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
        imagePositionX: m.imagePositionX ?? 50,
        imagePositionY: m.imagePositionY ?? 50,
        mainImage: m.mainImage || undefined,
        likesEnabled: m.likesEnabled !== false,
        downloadsEnabled: m.downloadsEnabled !== false,
        isFeatured: m.isFeatured,
        isPublic: m.isPublic,
      }))}
      title="Memories"
      subtitle="Moments to remember"
      layout="grid"
      likesGloballyEnabled={featureFlags.media_likes}
      downloadsGloballyEnabled={featureFlags.media_download_counts}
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
