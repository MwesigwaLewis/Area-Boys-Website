import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { HeroSection, GroupPhotoSection, FeaturedContent } from '@/components/sections';
import { getPublicSiteConfig, isPublicFeatureEnabled } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Marking the register...</p>
      </div>
    </div>
  );
}

// Async components
async function HomePageContent() {
  const { featureFlags, siteSettings } = await getPublicSiteConfig();
  const [heroSection, featuredMembers, featuredSongs, featuredMemories, upcomingEvents] = await Promise.all([
    db.heroSection.findFirst({ include: { backgroundImage: true } }),
    featureFlags.band && featureFlags.member_profiles ? db.memberProfile.findMany({
      where: { isPublic: true, status: 'ACTIVE', featured: true },
      include: { profilePhoto: featureFlags.member_photos },
      orderBy: { orderIndex: 'asc' },
      take: 6,
    }) : Promise.resolve([]),
    featureFlags.music ? db.song.findMany({
      where: { isPublic: true, isFeatured: true },
      include: { artwork: true, album: true },
      orderBy: { orderIndex: 'asc' },
      take: 6,
    }) : Promise.resolve([]),
    featureFlags.memories ? db.memory.findMany({
      where: { isPublic: true, isFeatured: true },
      include: { mainImage: true },
      orderBy: { orderIndex: 'asc' },
      take: 6,
    }) : Promise.resolve([]),
    featureFlags.events ? db.event.findMany({
      where: { isPublic: true, status: 'UPCOMING' },
      include: { mainImage: true },
      orderBy: { startDate: 'asc' },
      take: 4,
    }) : Promise.resolve([]),
  ]);

  return (
    <>
      {/* Hero Section */}
      <HeroSection
        hero={{
          ...heroSection,
          backgroundImageId: heroSection?.backgroundImageId,
          featuredMembers,
        }}
        siteSettings={siteSettings ? {
          siteName: siteSettings.siteName,
          siteTagline: siteSettings.siteTagline,
        } : undefined}
        featureFlags={featureFlags}
      />

      {/* Group Photo */}
      {featureFlags.band && featureFlags.member_profiles && featureFlags.member_photos && <GroupPhotoSection />}

      {/* Featured Content */}
      <FeaturedContent
        songs={featuredSongs}
        memories={featuredMemories}
        members={featuredMembers}
        events={upcomingEvents}
        featureFlags={featureFlags}
      />
    </>
  );
}

// Main page component
export default async function Home() {
  if (!(await isPublicFeatureEnabled('homepage'))) notFound();

  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <HomePageContent />
      </main>
    </Suspense>
  );
}
