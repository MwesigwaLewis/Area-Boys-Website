import { LoadingScreen } from '@/components/ui';
import db from '@/lib/db-helpers';
import { Suspense } from 'react';
import { MemberGrid } from '@/components/sections';
import { notFound } from 'next/navigation';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return <LoadingScreen message="Calling the roll..." />;
}

function getProfileCompleteness(member: any, showSocialLinks: boolean): number {
  const completedFields = [
    member.profilePhoto?.url,
    member.role?.trim(),
    member.instrument?.trim(),
    member.currentSchool?.trim(),
    member.biography?.trim(),
    showSocialLinks && member.socialMedia?.length,
    showSocialLinks && member.showEmail === true && member.user?.email,
  ];

  return completedFields.filter(Boolean).length;
}

// Async component
async function BandPageContent() {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.band || !featureFlags.member_profiles) notFound();

  const members = await db.memberProfile.findMany({
    publicCache: true,
    where: { isPublic: true, status: 'ACTIVE' },
    include: {
      profilePhoto: featureFlags.member_photos,
      ...(featureFlags.social_links
        ? { socialMedia: true, user: { select: { email: true } } }
        : {}),
    },
    orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }, { displayName: 'asc' }],
  });
  const sortedMembers = [...members].sort((first: any, second: any) => {
    const completenessDifference =
      getProfileCompleteness(second, featureFlags.social_links) -
      getProfileCompleteness(first, featureFlags.social_links);
    if (completenessDifference !== 0) return completenessDifference;
    if (first.featured !== second.featured) return first.featured ? -1 : 1;
    if (first.orderIndex !== second.orderIndex) return first.orderIndex - second.orderIndex;
    return first.displayName.localeCompare(second.displayName);
  });

  return (
    <MemberGrid
      members={sortedMembers.map((m: any) => ({
        id: m.id,
        displayName: m.displayName,
        slug: m.slug,
        instrument: m.instrument || undefined,
        role: m.role || undefined,
        currentSchool: m.currentSchool || undefined,
        biography: m.biography || undefined,
        profilePhotoPositionX: m.profilePhotoPositionX,
        profilePhotoPositionY: m.profilePhotoPositionY,
        profilePhoto: m.profilePhoto || undefined,
        socialMedia: m.socialMedia || undefined,
        publicEmail: featureFlags.social_links && m.showEmail === true ? m.user?.email || undefined : undefined,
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
