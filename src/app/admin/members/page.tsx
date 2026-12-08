'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Select, SelectItem, Badge, Avatar, LoadingScreen, ProfilePhotoImage, Switch } from '@/components/ui';
import { cn, formatRelativeDate, getInitials } from '@/lib/utils';
import { MEMBER_PRESENCE_ADMIN_REFRESH_INTERVAL_MS } from '@/lib/member-presence';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit, 
  Trash2,
  Eye,
  EyeOff,
  ChevronLeft,
  ChevronRight,
  ArrowLeft
} from 'lucide-react';

function isLastSeenMap(value: unknown): value is Record<string, string | null> {
  return typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    Object.values(value).every((lastSeen) => lastSeen === null || typeof lastSeen === 'string');
}

export default function AdminMembersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [members, setMembers] = useState<any[]>([]);
  const [unlinkedAccounts, setUnlinkedAccounts] = useState<Array<{
    id: string;
    username: string;
    email?: string | null;
    canUploadMemories: boolean;
    isSignedIn: boolean;
    lastSeen: string | null;
  }>>([]);
  const [isDeletingUnlinkedAccounts, setIsDeletingUnlinkedAccounts] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [presenceLastUpdated, setPresenceLastUpdated] = useState<number | null>(null);
  const [isPresenceRefreshEnabled, setIsPresenceRefreshEnabled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchMembers();
    }
  }, [status, session, router]);

  useEffect(() => {
    if (
      status !== 'authenticated' ||
      session?.user?.role !== 'ADMIN' ||
      !isPresenceRefreshEnabled
    ) return;

    let requestInFlight = false;
    const refreshPresence = async () => {
      if (document.visibilityState !== 'visible' || requestInFlight) return;

      requestInFlight = true;
      try {
        const response = await fetch('/api/members/presence', { cache: 'no-store' });
        if (!response.ok) throw new Error('Failed to refresh member sign-in status');
        const data: {
          success?: boolean;
          error?: string;
          data?: {
            activeUserIds?: unknown;
            lastSeenByUserId?: unknown;
          };
        } = await response.json();
        const presenceData = data.data;
        if (
          !data.success ||
          !presenceData ||
          !Array.isArray(presenceData.activeUserIds) ||
          !presenceData.activeUserIds.every((userId): userId is string => typeof userId === 'string') ||
          !isLastSeenMap(presenceData.lastSeenByUserId)
        ) {
          throw new Error(data.error || 'The presence response was invalid');
        }

        const activeUserIds = new Set(presenceData.activeUserIds);
        const lastSeenByUserId = presenceData.lastSeenByUserId;
        setMembers((currentMembers) => currentMembers.map((member) => {
          const isSignedIn = activeUserIds.has(member.userId);
          return {
            ...member,
            isSignedIn,
            lastSeen: lastSeenByUserId[member.userId] ?? null,
          };
        }));
        setUnlinkedAccounts((currentAccounts) => currentAccounts.map((account) => {
          const isSignedIn = activeUserIds.has(account.id);
          return {
            ...account,
            isSignedIn,
            lastSeen: lastSeenByUserId[account.id] ?? null,
          };
        }));
        setPresenceLastUpdated(Date.now());
      } catch (error) {
        console.error('Error refreshing member sign-in status:', error);
      } finally {
        requestInFlight = false;
      }
    };

    void refreshPresence();
    const intervalId = window.setInterval(
      () => void refreshPresence(),
      MEMBER_PRESENCE_ADMIN_REFRESH_INTERVAL_MS
    );
    document.addEventListener('visibilitychange', refreshPresence);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', refreshPresence);
    };
  }, [status, session?.user?.role, isPresenceRefreshEnabled]);

  const fetchMembers = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/members', { cache: 'no-store' });
      if (response.ok) {
        const data = await response.json();
        setMembers(data.data);
        setUnlinkedAccounts(data.unlinkedAccounts || []);
        setPresenceLastUpdated(Date.now());
      }
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleUnlinkedMemoryUploads = async (accountId: string, canUploadMemories: boolean) => {
    try {
      const response = await fetch('/api/members', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: accountId, canUploadMemories: !canUploadMemories }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to update memory upload permission');
      }
      setUnlinkedAccounts((accounts) => accounts.map((account) => (
        account.id === accountId
          ? { ...account, canUploadMemories: result.data.canUploadMemories }
          : account
      )));
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to update memory upload permission');
    }
  };

  const handleDeleteUnlinkedAccounts = async () => {
    if (unlinkedAccounts.length === 0) return;
    const confirmed = confirm(
      `Permanently delete all ${unlinkedAccounts.length} unlinked member login accounts? This cannot be undone. Stored content is not deleted, and existing login sessions may remain valid until they expire.`
    );
    if (!confirmed) return;

    setIsDeletingUnlinkedAccounts(true);
    try {
      const response = await fetch('/api/members/unlinked', { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to delete unlinked member accounts');
      }
      alert(`Deleted ${result.data.deletedCount} unlinked account(s).`);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Failed to delete unlinked member accounts');
    } finally {
      await fetchMembers();
      setIsDeletingUnlinkedAccounts(false);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to delete this member? This action cannot be undone.')) return;

    try {
      const response = await fetch(`/api/members/${memberId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchMembers();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete member');
      }
    } catch (error) {
      console.error('Error deleting member:', error);
      alert('An error occurred while deleting the member');
    }
  };

  const handleToggleVisibility = async (memberId: string, currentVisibility: boolean) => {
    try {
      const response = await fetch(`/api/members/${memberId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !currentVisibility }),
      });

      if (response.ok) {
        fetchMembers();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update visibility');
      }
    } catch (error) {
      console.error('Error toggling visibility:', error);
      alert('An error occurred while updating visibility');
    }
  };

  const handleToggleStatus = async (memberId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      const response = await fetch(`/api/members/${memberId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        fetchMembers();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error toggling status:', error);
      alert('An error occurred while updating status');
    }
  };

  // Filter members based on search and filters
  const filteredMembers = members.filter((member) => {
    const matchesSearch = 
      member.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.user.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (member.instrument && member.instrument.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (member.currentSchool && member.currentSchool.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
    const matchesVisibility = visibilityFilter === 'all' || 
      (visibilityFilter === 'public' && member.isPublic) || 
      (visibilityFilter === 'private' && !member.isPublic);

    return matchesSearch && matchesStatus && matchesVisibility;
  });

  // Pagination
  const totalPages = Math.ceil(filteredMembers.length / itemsPerPage);
  const paginatedMembers = filteredMembers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );
  const signedInMembers = members.filter((member) => member.isSignedIn);
  const signedInUnlinkedAccounts = unlinkedAccounts.filter((account) => account.isSignedIn);

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading Members..." />;
  }

  if (!session?.user || session.user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="py-10 px-4 md:px-8">
        <div className="container mx-auto px-4">
          {/* Back Button */}
          <Button variant="glass" size="sm" asChild className="mb-8">
            <Link href="/admin/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-ink mb-2">Members</h1>
              <p className="text-ink/55">
                Manage band members and their profiles
              </p>
            </div>
            <div className="mt-4 flex flex-wrap gap-3 md:mt-0">
              <Button variant="glass" asChild>
                <Link href="/admin/members/bulk">
                  <Users className="mr-2 h-5 w-5" />
                  Bulk Add
                </Link>
              </Button>
              <Button variant="default" asChild>
                <Link href="/admin/members/add">
                  <Plus className="mr-2 h-5 w-5" />
                  Add Member
                </Link>
              </Button>
            </div>
          </div>

          <section aria-labelledby="currently-signed-in-heading" className="mb-8">
            <Card variant="glass" className="p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 id="currently-signed-in-heading" className="text-xl font-semibold text-ink">
                    Active now
                  </h2>
                  <p className="mt-1 text-sm text-ink/55">
                    Seen in the last 2 minutes.{' '}
                    {isPresenceRefreshEnabled
                      ? `Auto-refresh is on (${MEMBER_PRESENCE_ADMIN_REFRESH_INTERVAL_MS / 1000}s).`
                      : 'Auto-refresh is off.'}
                    {presenceLastUpdated
                      ? ` · updated ${new Date(presenceLastUpdated).toLocaleTimeString()}`
                      : ''}
                    .
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-ink">Auto-refresh</span>
                    <Switch
                      checked={isPresenceRefreshEnabled}
                      onCheckedChange={setIsPresenceRefreshEnabled}
                      aria-label="Automatically refresh member sign-in status"
                    />
                  </div>
                  <Badge variant="subtle" className="rotate-0">
                    {signedInMembers.length + signedInUnlinkedAccounts.length} active
                  </Badge>
                </div>
              </div>
              {signedInMembers.length + signedInUnlinkedAccounts.length > 0 ? (
                <ul className="flex flex-wrap gap-3">
                  {signedInMembers.map((member) => (
                    <li
                      key={member.userId}
                      className="flex items-center gap-2 border border-ink/15 bg-paper-white/60 px-3 py-2"
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-green-500" aria-hidden="true" />
                      <span className="text-sm font-medium text-ink">{member.displayName}</span>
                      <span className="text-sm text-ink/55">@{member.user.username}</span>
                    </li>
                  ))}
                  {signedInUnlinkedAccounts.map((account) => (
                    <li
                      key={account.id}
                      className="flex items-center gap-2 border border-ink/15 bg-paper-white/60 px-3 py-2"
                    >
                      <span className="h-2.5 w-2.5 rounded-full bg-green-500" aria-hidden="true" />
                      <span className="text-sm font-medium text-ink">@{account.username}</span>
                      <span className="text-xs text-ink/50">No profile</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink/55">No members are currently signed in.</p>
              )}
            </Card>
          </section>

          {unlinkedAccounts.length > 0 && (
            <section aria-labelledby="unlinked-accounts-heading" className="mb-8">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
                <h2 id="unlinked-accounts-heading" className="text-xl font-semibold text-ink">
                  Unlinked member accounts
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDeleteUnlinkedAccounts}
                  disabled={isDeletingUnlinkedAccounts}
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  {isDeletingUnlinkedAccounts ? 'Deleting...' : `Delete all (${unlinkedAccounts.length})`}
                </Button>
              </div>
              <p className="mb-4 text-sm text-ink/55">
                These accounts do not have a public member profile. Their memory upload permission can still be managed here.
              </p>
              <div className="space-y-3">
                {unlinkedAccounts.map((account) => (
                  <Card key={account.id} variant="glass" className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-ink">@{account.username}</p>
                      {account.email && <p className="text-sm text-ink/50">{account.email}</p>}
                      <p className="mt-1 text-xs text-ink/50">
                        Last seen: {account.lastSeen ? formatRelativeDate(account.lastSeen) : 'Never'}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={account.canUploadMemories ? 'glass' : 'outline'}
                      aria-pressed={account.canUploadMemories}
                      onClick={() => handleToggleUnlinkedMemoryUploads(account.id, account.canUploadMemories)}
                    >
                      Memory uploads: {account.canUploadMemories ? 'Allowed' : 'Revoked'}
                    </Button>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* Filters */}
          <Card variant="glass" className="p-6 mb-8">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/55" />
                <Input
                  type="text"
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                />
              </div>
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="ACTIVE">Active</SelectItem>
                <SelectItem value="INACTIVE">Inactive</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="SUSPENDED">Suspended</SelectItem>
              </Select>
              <Select
                value={visibilityFilter}
                onChange={(e) => {
                  setVisibilityFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <SelectItem value="all">All Visibilities</SelectItem>
                <SelectItem value="public">Public</SelectItem>
                <SelectItem value="private">Private</SelectItem>
              </Select>
            </div>
          </Card>

          {/* Results Count */}
          <p className="text-ink/55 text-sm mb-6">
            Showing {paginatedMembers.length} of {filteredMembers.length} members
          </p>

          {/* Members Table */}
          <div className="space-y-4">
            {paginatedMembers.length > 0 ? (
              paginatedMembers.map((member) => (
                <Card
                  key={member.id}
                  variant="glass"
                  className="p-4 flex flex-col md:flex-row md:items-center gap-4 hover:border-ink/25 transition-all"
                >
                  {/* Profile Photo */}
                  <div className="flex-shrink-0">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden">
                      {member.profilePhoto?.url ? (
                        <ProfilePhotoImage
                          src={member.profilePhoto.url}
                          alt={member.profilePhoto.altText || member.displayName}
                          positionX={member.profilePhotoPositionX}
                          positionY={member.profilePhotoPositionY}
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                          <span className="text-lg font-bold text-ink">
                            {getInitials(member.displayName)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col md:flex-row md:items-center gap-2">
                      <h3 className="text-ink font-semibold">{member.displayName}</h3>
                      <span className="text-ink/55 text-sm">@{member.user.username}</span>
                    </div>
                    <p className="mt-1 text-xs text-ink/50">
                      Last seen: {member.lastSeen ? formatRelativeDate(member.lastSeen) : 'Never'}
                    </p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {member.instrument && (
                        <Badge variant="glass">
                          <span className="text-ink/80 text-xs">{member.instrument}</span>
                        </Badge>
                      )}
                      {member.role && (
                        <Badge variant="glass">
                          <span className="text-ink/80 text-xs">{member.role}</span>
                        </Badge>
                      )}
                      {member.currentSchool && (
                        <Badge variant="glass">
                          <span className="text-ink/80 text-xs">{member.currentSchool}</span>
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Status */}
                  <div className="flex-shrink-0">
                    <Badge 
                      variant={member.status === 'ACTIVE' ? 'default' : 'subtle'}
                      className={member.status === 'ACTIVE' ? 'bg-green-500 text-black' : 'bg-yellow-500 text-black'}
                    >
                      {member.status}
                    </Badge>
                  </div>

                  {/* Visibility */}
                  <div className="flex-shrink-0">
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleToggleVisibility(member.id, member.isPublic)}
                    >
                      {member.isPublic ? (
                        <>
                          <Eye className="w-4 h-4 mr-2" />
                          Public
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4 mr-2" />
                          Private
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Actions */}
                  <div className="flex-shrink-0 flex gap-2">
                    <Button variant="glass" size="sm" asChild>
                      <Link href={`/admin/members/edit/${member.id}`}>
                        <Edit className="w-4 h-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleToggleStatus(member.id, member.status)}
                    >
                      {member.status === 'ACTIVE' ? (
                        <>
                          <EyeOff className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          <Eye className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleDeleteMember(member.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <Card variant="glass" className="p-8 text-center">
                <p className="text-ink/55 mb-4">No members found</p>
                <Button variant="glass" asChild>
                  <Link href="/admin/members/add">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Member
                  </Link>
                </Button>
              </Card>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <Button
                variant="glass"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <span className="text-ink/55 text-sm">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="glass"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
  );
}
