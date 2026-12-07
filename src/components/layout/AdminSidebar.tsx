'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Users,
  Music,
  Disc3,
  Image as ImageIcon,
  Calendar,
  Video,
  FileText,
  BookOpen,
  Settings,
  ToggleLeft,
  Search,
  Link2,
  MessageSquareText,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useState } from 'react';

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [{ href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Content',
    items: [
      { href: '/admin/content/songs', label: 'Songs', icon: Music },
      { href: '/admin/content/albums', label: 'Albums', icon: Disc3 },
      { href: '/admin/content/memories', label: 'Memories', icon: ImageIcon },
      { href: '/admin/content/events', label: 'Events', icon: Calendar },
      { href: '/admin/bookings', label: 'Performance Requests', icon: Calendar },
      { href: '/admin/content/performances', label: 'Performances', icon: Video },
      { href: '/admin/content/updates', label: 'Updates', icon: FileText },
      { href: '/admin/content/story', label: 'Story', icon: BookOpen },
      { href: '/admin/guestbook', label: 'Guestbook', icon: MessageSquareText },
    ],
  },
  {
    label: 'People & Files',
    items: [
      { href: '/admin/members', label: 'Members', icon: Users },
      { href: '/admin/media', label: 'Media Library', icon: ImageIcon },
    ],
  },
  {
    label: 'Configuration',
    items: [
      { href: '/admin/settings', label: 'Site Settings', icon: Settings },
      { href: '/admin/settings/hero', label: 'Homepage Hero', icon: ImageIcon },
      { href: '/admin/settings/navigation', label: 'Navigation', icon: Link2 },
      { href: '/admin/settings/features', label: 'Feature Toggles', icon: ToggleLeft },
      { href: '/admin/settings/seo', label: 'SEO Settings', icon: Search },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await signOut({ redirect: false });
    router.push('/member/login');
    router.refresh();
  };

  const activeHref = pathname
    ? NAV_SECTIONS.flatMap((section) => section.items)
        .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
        .sort((a, b) => b.href.length - a.href.length)[0]?.href
    : undefined;
  const isActive = (href: string) => href === activeHref;

  const SidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className="p-5 border-b-2 border-ink">
        <Link href="/admin/dashboard" className="flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="The Area Boys"
            width={1080}
            height={589}
            className="h-10 w-[72px] shrink-0 object-contain"
          />
          <div className="leading-tight min-w-0">
            <p className="font-display uppercase text-ink text-sm tracking-wide">The Register</p>
            <p className="hand text-ballpoint text-base -mt-1">staff desk</p>
          </div>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-4 space-y-6">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="font-display uppercase text-[0.65rem] tracking-[0.15em] text-ink/40 px-2 mb-2">
              {section.label}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 px-3 py-2 text-sm transition-colors border-l-2 focus-visible:outline-none focus-visible:ring-0 focus-visible:underline focus-visible:underline-offset-4 focus-visible:decoration-2 focus-visible:decoration-ballpoint',
                      active
                        ? 'border-stamp bg-stamp-light text-stamp font-medium'
                        : 'border-transparent text-ink/65 hover:text-ink hover:bg-ink/5'
                    )}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* View site + user + logout */}
      <div className="p-4 border-t-2 border-ink space-y-3">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2 text-xs text-ballpoint hover:text-stamp transition-colors px-2"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          View live site
        </Link>
        <div className="flex items-center justify-between gap-2 px-2">
          <div className="min-w-0">
            <p className="text-ink text-sm font-medium truncate">{session?.user?.username}</p>
            <p className="text-ink/45 text-xs">Site team</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-8 h-8 shrink-0 flex items-center justify-center border border-ink/20 text-ink/60 hover:text-stamp hover:border-stamp transition-colors"
            aria-label="Log out"
            title="Log out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden sticky top-0 z-40 bg-paper-light border-b-2 border-ink flex items-center justify-between px-4 h-14">
        <Link href="/admin/dashboard" className="flex items-center gap-2">
          <Image
            src="/logo.png"
            alt="The Area Boys"
            width={1080}
            height={589}
            className="h-8 w-12 shrink-0 object-contain"
          />
          <span className="font-display uppercase text-ink text-sm">The Register</span>
        </Link>
        <button
          onClick={() => setMobileOpen(true)}
          className="w-9 h-9 flex items-center justify-center border border-ink/20 text-ink"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[85vw] bg-paper-light border-r-2 border-ink relative">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center border border-ink/20 text-ink/60"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
            {SidebarContent}
          </div>
          <div className="flex-1 bg-ink/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 h-screen sticky top-0 bg-paper-light border-r-2 border-ink">
        {SidebarContent}
      </aside>
    </>
  );
}
