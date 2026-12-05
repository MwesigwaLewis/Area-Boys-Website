import { NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { formatDistanceToNow } from 'date-fns';
import storage from '@/lib/db-helpers';
import type { ActivityLog } from '@/lib/storage';

export async function GET() {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const activityLogs = await storage.activityLog.findMany({
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    const formattedActivity = activityLogs.map((log: ActivityLog) => ({
      id: log.id,
      title: `${log.action} ${log.entityType}`,
      date: formatDistanceToNow(new Date(log.createdAt), { addSuffix: true }),
      href: getActivityHref(log),
      icon: getActivityIcon(log.action),
    }));

    return NextResponse.json({
      success: true,
      data: formattedActivity,
    });
  } catch (error) {
    console.error('Error fetching activity:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch activity' },
      { status: 500 }
    );
  }
}

function getActivityHref(log: ActivityLog): string {
  switch (log.entityType) {
    case 'MemberProfile':
      return `/admin/members`;
    case 'Song':
      return `/admin/content/songs`;
    case 'Album':
      return `/admin/content/albums`;
    case 'Memory':
      return `/admin/content/memories`;
    case 'Event':
      return `/admin/content/events`;
    case 'Update':
      return `/admin/content/updates`;
    case 'Media':
      return `/admin/media`;
    default:
      return `/admin/dashboard`;
  }
}

function getActivityIcon(action: string): string {
  // Return icon component names - in a real app, you'd import the actual icons
  const icons: Record<string, string> = {
    create: 'Plus',
    update: 'Edit',
    delete: 'Trash2',
    login: 'LogIn',
    logout: 'LogOut',
  };
  return icons[action.toLowerCase()] || 'FileText';
}
