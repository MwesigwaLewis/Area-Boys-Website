'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Badge, LoadingScreen } from '@/components/ui';
import { formatBytes, formatDate } from '@/lib/utils';
import {
  Users,
  Music,
  Image as ImageIcon,
  Calendar,
  FileText,
  Settings,
  Disc3,
  BookOpen,
  Link2,
  MessageSquareText,
  ChevronRight,
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut as LogOutIcon,
} from 'lucide-react';

// The activity API returns icon names as plain strings (e.g. "Plus",
// "Trash2") rather than component references — this maps them back to real
// Lucide icons. Previously this prop was typed `any` and fed a raw string
// straight into `<Icon />`, which doesn't render anything meaningful.
const ACTIVITY_ICONS: Record<string, React.ElementType> = {
  Plus, Edit, Trash2, LogIn, LogOut: LogOutIcon, FileText,
};

function StatCard({
  icon: Icon,
  title,
  value,
  change,
  href,
}: {
  icon: React.ElementType;
  title: string;
  value: string | number;
  change?: string;
  href: string;
}) {
  return (
    <Link href={href}>
      <Card variant="default" className="p-6 group hover:-translate-y-0.5 transition-transform">
        <div className="flex items-center justify-between mb-4">
          <div className="w-11 h-11 border-2 border-ink flex items-center justify-center">
            <Icon className="w-5 h-5 text-ink" />
          </div>
          {change && (
            <span className="stamp text-uniform text-[0.55rem] px-1.5 py-0.5">+{change} this month</span>
          )}
        </div>
        <p className="text-ink/55 text-sm">{title}</p>
        <p className="text-ink font-display text-3xl">{value}</p>
      </Card>
    </Link>
  );
}

function QuickActionCard({
  icon: Icon,
  title,
  href,
  description,
}: {
  icon: React.ElementType;
  title: string;
  href: string;
  description: string;
}) {
  return (
    <Link href={href} className="block">
      <Card variant="default" className="p-5 group hover:-translate-y-0.5 transition-transform">
        <div className="flex items-center justify-between">
          <div>
            <div className="w-9 h-9 border border-ink/25 flex items-center justify-center mb-3">
              <Icon className="w-4 h-4 text-ballpoint" />
            </div>
            <h3 className="text-ink font-medium">{title}</h3>
            <p className="text-ink/50 text-sm">{description}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-ink/30 group-hover:text-stamp group-hover:translate-x-1 transition-all shrink-0" />
        </div>
      </Card>
    </Link>
  );
}

function RecentActivityItem({
  iconName,
  title,
  date,
  href,
}: {
  iconName?: string;
  title: string;
  date: string;
  href: string;
}) {
  const Icon = (iconName && ACTIVITY_ICONS[iconName]) || FileText;
  return (
    <Link href={href} className="register-row group">
      <span className="register-no">
        <Icon className="w-4 h-4" />
      </span>
      <div className="flex items-center justify-between min-w-0 flex-1">
        <span className="text-ink truncate group-hover:text-stamp transition-colors">{title}</span>
        <span className="text-ink/40 text-xs whitespace-nowrap ml-4">{date}</span>
      </div>
    </Link>
  );
}

export default function AdminDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [activityError, setActivityError] = useState<string | null>(null);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchDashboardData();
    }
  }, [status, session, router]);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, activityRes] = await Promise.all([
        fetch('/api/admin/stats'),
        fetch('/api/admin/activity'),
      ]);

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        if (!statsData.success) {
          throw new Error(statsData.error || 'Failed to load dashboard statistics');
        }
        setStats(statsData.data);
      } else {
        setStatsError('Dashboard statistics are unavailable.');
      }

      if (activityRes.ok) {
        const activityData = await activityRes.json();
        if (activityData.success) {
          setRecentActivity(activityData.data);
        } else {
          setActivityError('Recent activity is unavailable.');
        }
      } else {
        setActivityError('Recent activity is unavailable.');
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setStatsError('Dashboard statistics are unavailable.');
      setActivityError('Recent activity is unavailable.');
    } finally {
      setIsLoading(false);
    }
  };

  const createBackup = async () => {
    setIsCreatingBackup(true);
    setBackupMessage(null);

    try {
      const response = await fetch('/api/admin/backup', { method: 'POST' });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to create database backup');
      }

      setBackupMessage({ type: 'success', text: 'Database backup created.' });
      await fetchDashboardData();
    } catch (error) {
      console.error('Error creating database backup:', error);
      setBackupMessage({
        type: 'error',
        text: error instanceof Error ? error.message : 'Failed to create database backup',
      });
    } finally {
      setIsCreatingBackup(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Opening the register..." />;
  }

  if (!session?.user || session.user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Welcome Section */}
        <div className="mb-10">
          <p className="hand text-ballpoint text-xl mb-1">welcome back</p>
          <h1 className="text-3xl md:text-4xl text-ink">{stats?.siteName || 'The Area Boys'} — Site Desk</h1>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4 mb-10">
          <StatCard icon={Users} title="Total Members" value={stats?.totalMembers ?? '—'} change={stats?.newMembersThisMonth?.toString()} href="/admin/members" />
          <StatCard icon={Music} title="Songs" value={stats?.totalSongs ?? '—'} change={stats?.newSongsThisMonth?.toString()} href="/admin/content/songs" />
          <StatCard icon={ImageIcon} title="Memories" value={stats?.totalMemories ?? '—'} change={stats?.newMemoriesThisMonth?.toString()} href="/admin/content/memories" />
          <StatCard icon={Calendar} title="Events" value={stats?.totalEvents ?? '—'} href="/admin/content/events" />
        </div>
        {statsError && <p role="status" className="mb-6 text-sm text-stamp">{statsError}</p>}

        {/* Quick Actions */}
        <div className="mb-10">
          <h2 className="text-xl text-ink mb-5">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <QuickActionCard icon={Users} title="Add Member" href="/admin/members/add" description="Add a new member to the band" />
            <QuickActionCard icon={Music} title="Add Song" href="/admin/content/songs/add" description="Upload a new song" />
            <QuickActionCard icon={Disc3} title="Add Album" href="/admin/content/albums/add" description="Create an album and add its artwork" />
            <QuickActionCard icon={ImageIcon} title="Add Memory" href="/admin/content/memories/add" description="Create a new memory" />
            <QuickActionCard icon={Calendar} title="Add Event" href="/admin/content/events/add" description="Schedule a new event" />
            <QuickActionCard icon={FileText} title="Add Update" href="/admin/content/updates/add" description="Post a news update" />
            <QuickActionCard icon={BookOpen} title="Edit Story" href="/admin/content/story" description="Update the story and timeline" />
            <QuickActionCard icon={ImageIcon} title="Edit Homepage Hero" href="/admin/settings/hero" description="Change the homepage hero image and visibility" />
            <QuickActionCard icon={Link2} title="Edit Navigation" href="/admin/settings/navigation" description="Manage the main and footer links" />
            <QuickActionCard icon={MessageSquareText} title="Moderate Guestbook" href="/admin/guestbook" description="Approve messages and reply to visitors" />
            <QuickActionCard icon={Settings} title="Site Settings" href="/admin/settings" description="Configure website settings" />
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-6 md:grid-cols-2 mb-10">
          <Card variant="default" className="p-6">
            <h2 className="text-lg text-ink mb-4 pb-3 border-b-2 border-ink">Content Overview</h2>
            <div className="space-y-1">
              <div className="flex justify-between items-center py-2.5 border-b border-ink/15">
                <div className="flex items-center gap-3">
                  <Disc3 className="w-4 h-4 text-ballpoint" />
                  <span className="text-ink/70 text-sm">Albums</span>
                </div>
                <span className="text-ink font-medium">{stats?.totalAlbums ?? '—'}</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-ink/15">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-ballpoint" />
                  <span className="text-ink/70 text-sm">Updates</span>
                </div>
                <span className="text-ink font-medium">{stats?.totalUpdates ?? '—'}</span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-ink/15">
                <div className="flex items-center gap-3">
                  <ImageIcon className="w-4 h-4 text-ballpoint" />
                  <span className="text-ink/70 text-sm">Media Files</span>
                </div>
                <span className="text-ink font-medium">{stats?.totalMedia ?? '—'}</span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <div className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-ballpoint" />
                  <span className="text-ink/70 text-sm">Active Members</span>
                </div>
                <span className="text-ink font-medium">{stats?.activeMembers ?? '—'}</span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-ballpoint" />
                  <span className="text-ink/70 text-sm">Upcoming Events</span>
                </div>
                <span className="text-ink font-medium">{stats?.upcomingEvents ?? '—'}</span>
              </div>
            </div>
          </Card>

          <Card variant="default" className="p-6">
            <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b-2 border-ink">
              <h2 className="text-lg text-ink">Site Status</h2>
              <Button size="sm" onClick={createBackup} disabled={isCreatingBackup}>
                {isCreatingBackup ? 'Creating...' : 'Create Backup'}
              </Button>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between items-center py-2.5 border-b border-ink/15">
                <span className="text-ink/70 text-sm">Website Status</span>
                <Badge variant="glass" className="text-uniform border-uniform">Online</Badge>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-ink/15">
                <span className="text-ink/70 text-sm">Last Backup</span>
                <span className="text-ink font-medium">
                  {stats?.lastBackup
                    ? formatDate(stats.lastBackup, { month: 'short', hour: 'numeric', minute: '2-digit' })
                    : stats?.lastBackupError ? 'Error loading backup status' : 'Never'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5 border-b border-ink/15">
                <span className="text-ink/70 text-sm">Storage Used</span>
                <span className="text-ink font-medium">
                  {typeof stats?.storageUsedBytes === 'number'
                    ? `${formatBytes(stats.storageUsedBytes)} · ${stats.storageFileCount} files`
                    : stats?.storageError ? 'Error loading storage usage' : '—'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2.5">
                <span className="text-ink/70 text-sm">Database Size</span>
                <span className="text-ink font-medium">
                  {typeof stats?.databaseSizeBytes === 'number'
                    ? `${formatBytes(stats.databaseSizeBytes)} · ${stats.databaseKeyCount} keys`
                    : stats?.databaseSizeError ? 'Error loading database size' : '—'}
                </span>
              </div>
            </div>
            <p className="mt-1 text-xs text-ink/45">Logical Redis key/value size; excludes provider and search-index overhead.</p>
            {stats?.lastBackup && (
              <div className="mt-3 flex justify-between items-center">
                <span className="text-xs text-ink/50">{stats.lastBackupKeyCount} keys backed up</span>
                <Button asChild size="sm" variant="link">
                  <a href="/api/admin/backup">Download latest backup</a>
                </Button>
              </div>
            )}
            {backupMessage && (
              <p
                role={backupMessage.type === 'error' ? 'alert' : 'status'}
                className={`mt-3 text-sm ${backupMessage.type === 'error' ? 'text-stamp' : 'text-uniform'}`}
              >
                {backupMessage.text}
              </p>
            )}
          </Card>
        </div>

        {/* Recent Activity */}
        <div>
          <h2 className="text-xl text-ink mb-5">Recent Activity</h2>
          {activityError ? (
            <Card variant="default" className="p-8 text-center">
              <p role="status" className="text-ink/50 text-sm">{activityError}</p>
            </Card>
          ) : recentActivity.length > 0 ? (
            <Card variant="default" className="p-4 md:p-6">
              {recentActivity.map((activity, index) => (
                <RecentActivityItem
                  key={index}
                  iconName={activity.icon}
                  title={activity.title}
                  date={activity.date}
                  href={activity.href}
                />
              ))}
            </Card>
          ) : (
            <Card variant="default" className="p-8 text-center">
              <p className="text-ink/40 text-sm">No recent activity</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
