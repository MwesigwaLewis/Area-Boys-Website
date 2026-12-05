'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button } from '@/components/ui';
import { formatDate, getInitials } from '@/lib/utils';
import { Eye, Image as ImageIcon, Settings, User, ChevronRight } from 'lucide-react';

function StatCard({ icon: Icon, title, value, description, href }: {
  icon: React.ElementType;
  title: string;
  value: string | number;
  description: string;
  href: string;
}) {
  return (
    <Link href={href} className="block">
      <Card className="group p-5 transition-transform hover:-translate-y-0.5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center border border-ink/25">
            <Icon className="h-5 w-5 text-ballpoint" />
          </div>
          <ChevronRight className="h-5 w-5 text-ink/35 transition-all group-hover:translate-x-1 group-hover:text-stamp" />
        </div>
        <p className="text-sm text-ink/55">{title}</p>
        <p className="font-display text-2xl text-ink">{value}</p>
        <p className="mt-1 text-sm text-ink/45">{description}</p>
      </Card>
    </Link>
  );
}

function QuickActionCard({ icon: Icon, title, href, description }: {
  icon: React.ElementType;
  title: string;
  href: string;
  description: string;
}) {
  return (
    <Link href={href} className="block">
      <Card className="group h-full p-5 transition-transform hover:-translate-y-0.5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="mb-3 flex h-9 w-9 items-center justify-center border border-ink/25">
              <Icon className="h-4 w-4 text-ballpoint" />
            </div>
            <h3 className="font-medium text-ink">{title}</h3>
            <p className="text-sm text-ink/50">{description}</p>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-ink/35 transition-all group-hover:translate-x-1 group-hover:text-stamp" />
        </div>
      </Card>
    </Link>
  );
}

export default function MemberDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [member, setMember] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/member/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'MEMBER') {
      router.push('/admin/dashboard');
    } else if (status === 'authenticated' && session?.user) {
      fetchMemberData();
    }
  }, [status, session, router]);

  const fetchMemberData = async () => {
    try {
      const response = await fetch('/api/members/me');
      if (response.ok) {
        const data = await response.json();
        setMember(data.data);
      }
    } catch (error) {
      console.error('Error fetching member data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="animate-pulse text-center">
          <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
            <span className="font-display">AB</span>
          </div>
          <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Loading Dashboard...</p>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return null;
  }

  const profileFields = [
    member?.displayName,
    member?.role,
    member?.instrument,
    member?.currentSchool,
    member?.biography,
    member?.personalDesc,
    member?.profilePhoto?.url,
  ];
  const profileCompleteness = member
    ? Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100)
    : 0;

  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="hand mb-1 text-xl text-ballpoint">member workspace</p>
          <h1 className="text-3xl text-ink md:text-4xl">
            Welcome back, {member?.displayName || session.user.username}
          </h1>
          <p className="mt-2 text-sm text-ink/55">Your profile, photos, and account settings in one place.</p>
        </header>

        {!member && (
          <Card className="mb-8 border border-stamp/30 bg-stamp/5 p-5">
            <div className="flex items-start gap-3">
              <User className="mt-0.5 h-5 w-5 shrink-0 text-stamp" />
              <div>
                <h2 className="font-medium text-ink">No member profile linked yet</h2>
                <p className="mt-1 text-sm text-ink/60">
                  Contact the site team to link your account to a band profile. You can still update your account settings.
                </p>
              </div>
            </div>
          </Card>
        )}

        <Card className="mb-8 p-5 md:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden border-2 border-ink bg-paper-white">
              {member?.profilePhoto?.url ? (
                <Image
                  src={member.profilePhoto.url}
                  alt={member.profilePhoto.altText || member.displayName}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-uniform-light">
                  <span className="font-display text-2xl text-uniform">
                    {getInitials(member?.displayName || session.user.username)}
                  </span>
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-display text-2xl text-ink">{member?.displayName || session.user.username}</p>
              <p className="text-sm text-ink/55">{member?.role || 'Member'}</p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink/60">
                {member?.instrument && <span>{member.instrument}</span>}
                {member?.currentSchool && <span>{member.currentSchool}</span>}
                {member?.createdAt && <span>Member since {formatDate(member.createdAt)}</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {member?.isPublic && member?.slug && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/band/${member.slug}`} target="_blank" rel="noopener noreferrer">View profile</Link>
                </Button>
              )}
              {member && (
                <Button size="sm" asChild>
                  <Link href="/member/profile">Edit profile</Link>
                </Button>
              )}
            </div>
          </div>
        </Card>

        <section aria-labelledby="member-overview-heading" className="mb-10">
          <h2 id="member-overview-heading" className="mb-4 text-xl text-ink">Overview</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <StatCard
              icon={ImageIcon}
              title="Additional photos"
              value={member?.additionalPhotos?.length || 0}
              description="Photos in your member gallery"
              href="/member/photos"
            />
            <StatCard
              icon={User}
              title="Profile completeness"
              value={`${profileCompleteness}%`}
              description="Add details to improve your profile"
              href="/member/profile"
            />
            <StatCard
              icon={Eye}
              title="Profile visibility"
              value={member ? (member.isPublic ? 'Public' : 'Private') : 'Not linked'}
              description="Choose who can see your profile"
              href="/member/profile"
            />
          </div>
        </section>

        <section aria-labelledby="member-actions-heading">
          <h2 id="member-actions-heading" className="mb-4 text-xl text-ink">Quick actions</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <QuickActionCard
              icon={User}
              title="Edit profile"
              href="/member/profile"
              description="Update your public details and note"
            />
            <QuickActionCard
              icon={ImageIcon}
              title="Manage photos"
              href="/member/photos"
              description="Upload and organize your gallery"
            />
            <QuickActionCard
              icon={Settings}
              title="Account settings"
              href="/member/settings"
              description="Change your password or email"
            />
          </div>
        </section>
      </div>
    </main>
  );
}
