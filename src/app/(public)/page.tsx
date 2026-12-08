import { LoadingScreen } from '@/components/ui';
import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { HeroSection, GroupPhotoSection, FeaturedContent } from '@/components/sections';
import { getPublicSiteConfig, isPublicFeatureEnabled } from '@/lib/public-site-config';
import { SITE_CONFIG } from '@/lib/constants';

// Loading fallback
function Loading() {
  return <LoadingScreen message="Marking the register..." />;
}

// Async components
async function HomePageContent() {
  const { featureFlags, siteSettings } = await getPublicSiteConfig();
  const siteName = siteSettings?.siteName || SITE_CONFIG.name;
  const websiteStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: new URL('/', SITE_CONFIG.url).toString(),
  };
  const [heroSection, featuredMembers, featuredSongs, featuredMemories, upcomingEvents] = await Promise.all([
    db.heroSection.findFirst({ publicCache: true, include: { backgroundImage: true } }),
    featureFlags.band && featureFlags.member_profiles ? db.memberProfile.findMany({
      publicCache: true,
      where: { isPublic: true, status: 'ACTIVE', featured: true },
      include: { profilePhoto: featureFlags.member_photos },
      orderBy: { orderIndex: 'asc' },
      take: 6,
    }) : Promise.resolve([]),
    featureFlags.music ? db.song.findMany({
      publicCache: true,
      where: { isPublic: true, isFeatured: true },
      include: { artwork: true, album: true },
      orderBy: { orderIndex: 'asc' },
      take: 6,
    }) : Promise.resolve([]),
    featureFlags.memories ? db.memory.findMany({
      publicCache: true,
      where: { isPublic: true, isFeatured: true },
      include: { mainImage: true },
      orderBy: { orderIndex: 'asc' },
      take: 6,
    }) : Promise.resolve([]),
    featureFlags.events ? db.event.findMany({
      publicCache: true,
      where: { isPublic: true, status: 'UPCOMING' },
      include: { mainImage: true },
      orderBy: { startDate: 'asc' },
      take: 4,
    }) : Promise.resolve([]),
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteStructuredData).replace(/</g, '\\u003c') }}
      />
      {/* Hero Section */}
      {heroSection?.isActive !== false && (
        <HeroSection
          hero={{
            ...heroSection,
            backgroundImageId: heroSection?.backgroundImageId,
            backgroundImage: heroSection?.backgroundImage,
            featuredMembers,
          }}
          siteSettings={siteSettings ? {
            siteName: siteSettings.siteName,
            siteTagline: siteSettings.siteTagline,
          } : undefined}
          featureFlags={featureFlags}
        />
      )}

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
