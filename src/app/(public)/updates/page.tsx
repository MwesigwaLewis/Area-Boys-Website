import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { UpdateList } from '@/components/sections';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Posting to the board...</p>
      </div>
    </div>
  );
}

// Async component
async function UpdatesPageContent() {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.updates) notFound();

  const updates = await db.update.findMany({
    where: { isPublic: true },
    include: {
      mainImage: true,
      ...(featureFlags.band && featureFlags.member_profiles
        ? { author: { select: { id: true, displayName: true, slug: true } } }
        : {}),
      categories: { select: { name: true, slug: true, color: true } },
    },
    orderBy: [{ isFeatured: 'desc' }, { publishDate: 'desc' }, { orderIndex: 'asc' }],
  });

  return (
    <UpdateList
      updates={updates.map((u: any) => ({
        id: u.id,
        title: u.title,
        slug: u.slug,
        excerpt: u.excerpt || undefined,
        content: u.content,
        publishDate: u.publishDate || undefined,
        author: u.author || undefined,
        mainImage: u.mainImage || undefined,
        isFeatured: u.isFeatured,
        isPublic: u.isPublic,
        categories: u.categories || undefined,
      }))}
      title="Updates & News"
      subtitle="Latest announcements and stories from The Area Boys"
      showFeatured={true}
    />
  );
}

// Main page component
export default function UpdatesPage() {
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <UpdatesPageContent />
      </main>
    </Suspense>
  );
}
