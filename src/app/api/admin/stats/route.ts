import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import storage from '@/lib/db-helpers';
import { getBlobStorageUsage, getLastDatabaseBackup, getRedisDataUsage } from '@/lib/storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      totalMembers,
      activeMembers,
      newMembersThisMonth,
      totalSongs,
      newSongsThisMonth,
      totalMemories,
      newMemoriesThisMonth,
      totalEvents,
      upcomingEvents,
      totalAlbums,
      totalUpdates,
      totalMedia,
      siteSettings,
    ] = await Promise.all([
      storage.memberProfile.count(),
      storage.memberProfile.findMany({
        where: { status: 'ACTIVE' },
        include: { user: { select: { lastLogin: true } } },
      }).then((members: Array<{ user?: { lastLogin?: string | null } | null }>) =>
        members.filter((member) => member.user?.lastLogin).length
      ),
      storage.memberProfile.count({
        where: {
          createdAt: { gte: startOfMonth },
        },
      }),
      storage.song.count(),
      storage.song.count({
        where: {
          createdAt: { gte: startOfMonth },
        },
      }),
      storage.memory.count(),
      storage.memory.count({
        where: {
          createdAt: { gte: startOfMonth },
        },
      }),
      storage.event.count(),
      storage.event.count({
        where: { status: 'UPCOMING', startDate: { gte: startOfToday } },
      }),
      storage.album.count(),
      storage.update.count(),
      storage.media.count(),
      storage.siteSettings.findFirst({ where: { id: 'default' } }),
    ]);

    const [redisUsageResult, blobUsageResult, backupResult] = await Promise.allSettled([
      getRedisDataUsage(),
      getBlobStorageUsage(),
      getLastDatabaseBackup(),
    ]);

    if (redisUsageResult.status === 'rejected') {
      console.error('Failed to calculate Redis data usage:', redisUsageResult.reason);
    }
    if (blobUsageResult.status === 'rejected') {
      console.error('Failed to calculate Blob storage usage:', blobUsageResult.reason);
    }
    if (backupResult.status === 'rejected') {
      console.error('Failed to load the latest database backup:', backupResult.reason);
    }

    const redisUsage = redisUsageResult.status === 'fulfilled' ? redisUsageResult.value : null;
    const blobUsage = blobUsageResult.status === 'fulfilled' ? blobUsageResult.value : null;
    const lastBackup = backupResult.status === 'fulfilled' ? backupResult.value : null;

    return NextResponse.json({
      success: true,
      data: {
        totalMembers,
        activeMembers,
        newMembersThisMonth,
        totalSongs,
        newSongsThisMonth,
        totalMemories,
        newMemoriesThisMonth,
        totalEvents,
        upcomingEvents,
        totalAlbums,
        totalUpdates,
        totalMedia,
        siteName: siteSettings?.siteName || 'The Area Boys',
        lastBackup: lastBackup?.createdAt ?? null,
        lastBackupKeyCount: lastBackup?.keyCount ?? null,
        lastBackupError: backupResult.status === 'rejected',
        storageUsedBytes: blobUsage?.bytes ?? null,
        storageFileCount: blobUsage?.fileCount ?? null,
        storageError: blobUsageResult.status === 'rejected',
        databaseSizeBytes: redisUsage?.bytes ?? null,
        databaseKeyCount: redisUsage?.keyCount ?? null,
        databaseSizeError: redisUsageResult.status === 'rejected',
      },
    }, {
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch statistics' },
      { status: 500 }
    );
  }
}
