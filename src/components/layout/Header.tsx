'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { signOut, useSession } from 'next-auth/react';
import { DEFAULT_FEATURE_TOGGLES, SITE_CONFIG } from '@/lib/constants';
import type { PublicBrandSettings } from '@/lib/public-site-config';
import { Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const NAV_ITEMS = [
  { href: '/', label: 'Home', feature: 'homepage' },
  { href: '/story', label: 'Our Story', feature: 'story' },
  { href: '/band', label: 'The Band', feature: 'band' },
  { href: '/music', label: 'Music', feature: 'music' },
  { href: '/memories', label: 'Memories', feature: 'memories' },
  { href: '/events', label: 'Events', feature: 'events' },
  { href: '/updates', label: 'Updates', feature: 'updates' },
  { href: '/contact', label: 'Contact', feature: 'contact' },
];
const DEFAULT_FEATURE_FLAGS = Object.fromEntries(
  DEFAULT_FEATURE_TOGGLES.map(({ featureName }) => [featureName, true])
) as Record<string, boolean>;

function getLogoUrl(value: string | undefined) {
  if (!value) return undefined;
  if (value.startsWith('/') && !value.startsWith('//')) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? value : undefined;
  } catch {
    return undefined;
  }
}

export function Header({
  featureFlags = DEFAULT_FEATURE_FLAGS,
  siteSettings = null,
}: {
  featureFlags?: Record<string, boolean>;
  siteSettings?: PublicBrandSettings | null;
}) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const siteName = siteSettings?.siteName || SITE_CONFIG.name;
  const logoUrl = getLogoUrl(siteSettings?.logoUrl);
  const navItems = NAV_ITEMS.filter((item) =>
    featureFlags[item.feature] && (item.feature !== 'band' || featureFlags.member_profiles)
  );
  const showNavigation = featureFlags.main_navigation && navItems.length > 0;
  const showMobileMenu = showNavigation || Boolean(session);
  const brand = (
    <>
      <div className="stamp text-stamp text-sm w-11 h-11 items-center justify-center rounded-none">
        {logoUrl ? (
          <Image src={logoUrl} alt={siteName} width={44} height={44} unoptimized className="h-full w-full object-contain" />
        ) : 'AB'}
      </div>
      <div className="hidden sm:flex flex-col leading-tight">
        <span className="font-display uppercase text-lg tracking-wide text-ink">{siteName}</span>
        <span className="hand text-base text-ballpoint -mt-1">{siteSettings?.siteTagline || SITE_CONFIG.tagline}</span>
      </div>
    </>
  );

  const isAuthPage = pathname?.startsWith('/member/login') || pathname?.startsWith('/admin/login');
  const isAdminArea = pathname?.startsWith('/admin');
  const isMemberArea = pathname?.startsWith('/member');

  // Close the drawer on route change, and stop the page scrolling behind it while open.
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  if (isAuthPage) {
    return null;
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-paper-light/95 backdrop-blur-sm border-b-2 border-ink">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-6">
        {/* Logo — stamped mark */}
        {featureFlags.homepage
          ? <Link href="/" className="flex items-center gap-3 shrink-0">{brand}</Link>
          : <div className="flex items-center gap-3 shrink-0">{brand}</div>}

        {/* Navigation — register roll (desktop only) */}
        {showNavigation && <nav className="hidden lg:flex items-center">
          {navItems.map((item) => (
            <NavLink key={item.href} href={item.href}>{item.label}</NavLink>
          ))}
        </nav>}

        {/* Auth Actions (desktop) */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <AuthActions session={session} isAdminArea={isAdminArea} isMemberArea={isMemberArea} />
        </div>

        {/* Mobile hamburger */}
        {showMobileMenu && <button
          onClick={() => setMobileOpen(true)}
          className="lg:hidden w-10 h-10 flex items-center justify-center border border-ink/25 text-ink shrink-0"
          aria-label="Open menu"
          aria-expanded={mobileOpen}
        >
          <Menu className="w-5 h-5" />
        </button>}
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute top-0 right-0 h-full w-72 max-w-[85vw] bg-paper-light border-l-2 border-ink flex flex-col">
            <div className="flex items-center justify-between p-4 border-b-2 border-ink">
              <span className="font-display uppercase text-ink text-sm tracking-wide">Menu</span>
              <button
                onClick={() => setMobileOpen(false)}
                className="w-9 h-9 flex items-center justify-center border border-ink/20 text-ink/60"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {showNavigation && <nav className="flex-1 overflow-y-auto p-4 space-y-1">
              {navItems.map((item) => (
                <MobileNavLink key={item.href} href={item.href}>{item.label}</MobileNavLink>
              ))}
            </nav>}

            {session && (
              <div className="p-4 border-t-2 border-ink flex flex-col gap-2">
                <AuthActions session={session} isAdminArea={isAdminArea} isMemberArea={isMemberArea} stacked />
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function AuthActions({
  session,
  isAdminArea,
  isMemberArea,
  stacked = false,
}: {
  session: ReturnType<typeof useSession>['data'];
  isAdminArea: boolean;
  isMemberArea: boolean;
  stacked?: boolean;
}) {
  const containerClass = stacked ? 'flex flex-col gap-2 w-full' : 'flex items-center gap-2';
  const btnClass = stacked ? 'w-full justify-center' : '';

  if (session) {
    return (
      <div className={containerClass}>
        {session.user.role === 'ADMIN' && (
          <Button variant={isAdminArea ? 'default' : 'secondary'} size="sm" asChild className={btnClass}>
            <Link href="/admin/dashboard">Workspace</Link>
          </Button>
        )}
        {session.user.role === 'MEMBER' && (
          <Button variant={isMemberArea ? 'default' : 'secondary'} size="sm" asChild className={btnClass}>
            <Link href="/member/dashboard">Dashboard</Link>
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={btnClass}
          onClick={() => signOut({ redirectTo: '/member/login' })}
        >
          Logout
        </Button>
      </div>
    );
  }

  return null;
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname?.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={cn(
        'relative px-3 py-2 text-xs font-display uppercase tracking-widest transition-colors',
        isActive ? 'text-stamp' : 'text-ink/60 hover:text-ink'
      )}
    >
      {children}
      <span
        className={cn(
          'absolute left-3 right-3 -bottom-0.5 h-[2px] bg-ballpoint origin-left transition-transform duration-200',
          isActive ? 'scale-x-100' : 'scale-x-0'
        )}
      />
    </Link>
  );
}

function MobileNavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname?.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={cn(
        'block px-3 py-2.5 text-sm font-display uppercase tracking-wide border-l-2 transition-colors',
        isActive ? 'border-stamp bg-stamp-light text-stamp' : 'border-transparent text-ink/70 hover:text-ink hover:bg-ink/5'
      )}
    >
      {children}
    </Link>
  );
}
