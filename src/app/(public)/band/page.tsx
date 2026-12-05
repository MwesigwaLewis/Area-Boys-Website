import db from '@/lib/db-helpers';
import { Suspense } from 'react';
import { MemberGrid } from '@/components/sections';
import { notFound } from 'next/navigation';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Calling the roll...</p>
      </div>
    </div>
  );
}

// Async component
async function BandPageContent() {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.band || !featureFlags.member_profiles) notFound();

  const members = await db.memberProfile.findMany({
    where: { isPublic: true, status: 'ACTIVE' },
    include: {
      user: true,
      profilePhoto: featureFlags.member_photos,
      socialMedia: featureFlags.social_links,
    },
    orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }, { displayName: 'asc' }],
  });

  return (
    <MemberGrid
      members={members.map((m: any) => ({
        id: m.id,
        displayName: m.displayName,
        slug: m.slug,
        instrument: m.instrument || undefined,
        role: m.role || undefined,
        currentSchool: m.currentSchool || undefined,
        biography: m.biography || undefined,
        profilePhoto: m.profilePhoto || undefined,
        socialMedia: m.socialMedia || undefined,
        isFeatured: m.featured,
      }))}
      title="The Band"
      subtitle="Meet The Area Boys"
      showFilter={true}
      showSocialLinks={featureFlags.social_links}
    />
  );
}

// Main page component
export default function BandPage() {
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <BandPageContent />
      </main>
    </Suspense>
  );
}
