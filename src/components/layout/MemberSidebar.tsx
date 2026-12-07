'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  ExternalLink,
  BookOpen,
  Image as ImageIcon,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Settings,
  User,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/member/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/member/profile', label: 'Edit Profile', icon: User },
  { href: '/member/memories', label: 'Published Memories', icon: BookOpen },
  { href: '/member/photos', label: 'Manage Photos', icon: ImageIcon },
  { href: '/member/media', label: 'Media Library', icon: Library },
  { href: '/member/settings', label: 'Account Settings', icon: Settings },
];

export function MemberSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname === '/member/change-password') return null;

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.push('/member/login');
    router.refresh();
  };

  const content = (
    <div className="flex h-full flex-col">
      <div className="border-b-2 border-ink p-5">
        <Link href="/member/dashboard" className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="The Area Boys"
            width={1080}
            height={589}
            priority
            className="h-10 w-[72px] shrink-0 object-contain"
          />
          <div className="min-w-0 leading-tight">
            <p className="font-display text-sm uppercase tracking-wide text-ink">The Register</p>
            <p className="hand -mt-1 text-base text-ballpoint">member desk</p>
          </div>
        </Link>
      </div>

      <nav aria-label="Member workspace" className="flex-1 space-y-1 overflow-y-auto p-4">
        <p className="mb-3 px-2 font-display text-[0.65rem] uppercase tracking-[0.15em] text-ink/40">
          My workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 border-l-2 px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4 focus-visible:decoration-ballpoint',
                active
                  ? 'border-stamp bg-stamp-light font-medium text-stamp'
                  : 'border-transparent text-ink/65 hover:bg-ink/5 hover:text-ink'
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-3 border-t-2 border-ink p-4">
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-2 text-xs text-ballpoint transition-colors hover:text-stamp"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          View public site
        </Link>
        <div className="flex items-center justify-between gap-2 px-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">{session?.user?.username}</p>
            <p className="text-xs text-ink/45">Member account</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex h-8 w-8 shrink-0 items-center justify-center border border-ink/20 text-ink/60 transition-colors hover:border-stamp hover:text-stamp"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b-2 border-ink bg-paper-light px-4 lg:hidden">
        <Link href="/member/dashboard" className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="The Area Boys"
            width={1080}
            height={589}
            priority
            className="h-8 w-12 shrink-0 object-contain"
          />
          <span className="font-display text-sm uppercase text-ink">Member desk</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex h-9 w-9 items-center justify-center border border-ink/20 text-ink"
          aria-label="Open member menu"
          aria-expanded={mobileOpen}
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <aside className="relative w-72 max-w-[85vw] border-r-2 border-ink bg-paper-light">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center border border-ink/20 text-ink/60"
              aria-label="Close member menu"
            >
              <X className="h-4 w-4" />
            </button>
            {content}
          </aside>
          <button
            type="button"
            className="flex-1 bg-ink/50"
            onClick={() => setMobileOpen(false)}
            aria-label="Close member menu"
          />
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r-2 border-ink bg-paper-light lg:flex">
        {content}
      </aside>
    </>
  );
}
