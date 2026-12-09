import { NextResponse } from 'next/server';
import storage from '@/lib/db-helpers';
import { getPublicSiteConfig } from '@/lib/public-site-config';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// GET /api/featured - Get featured content for homepage
export async function GET() {
  try {
    const disabledResponse = await getFeatureNotFoundResponse('homepage', false);
    if (disabledResponse) return disabledResponse;
    const { featureFlags } = await getPublicSiteConfig();
    const [featuredMembers, featuredSongs, featuredMemories, featuredEvents] = await Promise.all([
      featureFlags.band && featureFlags.member_profiles ? storage.memberProfile.findMany({
        publicCache: true,
        where: { isPublic: true, status: 'ACTIVE', featured: true },
        include: { profilePhoto: featureFlags.member_photos },
        orderBy: { orderIndex: 'asc' },
        take: 6,
      }) : Promise.resolve([]),
      featureFlags.music ? storage.song.findMany({
        publicCache: true,
        where: { isPublic: true, isFeatured: true },
        include: { artwork: true, album: true },
        orderBy: { orderIndex: 'asc' },
        take: 6,
      }) : Promise.resolve([]),
      featureFlags.memories ? storage.memory.findMany({
        publicCache: true,
        where: { isPublic: true, isFeatured: true },
        include: { mainImage: true },
        orderBy: { orderIndex: 'asc' },
        take: 6,
      }) : Promise.resolve([]),
      featureFlags.events ? storage.event.findMany({
        publicCache: true,
        where: { isPublic: true, status: 'UPCOMING', isFeatured: true },
        include: { mainImage: true },
        orderBy: { startDate: 'asc' },
        take: 4,
      }) : Promise.resolve([]),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        members: featuredMembers,
        songs: featuredSongs,
        memories: featuredMemories,
        events: featuredEvents,
      },
    });
  } catch (error) {
    console.error('Error fetching featured content:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch featured content' },
      { status: 500 }
    );
  }
}
