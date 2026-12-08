'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { signOut, useSession } from 'next-auth/react';
import { DEFAULT_FEATURE_TOGGLES, SITE_CONFIG } from '@/lib/constants';
import { getNavigationFeature } from '@/lib/navigation-utils';
import type { PublicBrandSettings } from '@/lib/public-site-config';
import type { NavigationWithItems } from '@/lib/navigation-types';
import { Menu, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

const NAV_ITEMS = [
  { href: '/', label: 'Home', feature: 'homepage' },
  { href: '/story', label: 'Our Story', feature: 'story' },
  { href: '/band', label: 'The Band', feature: 'band' },
  { href: '/music', label: 'Music', feature: 'music' },
  { href: '/memories', label: 'Memories', feature: 'memories' },
  { href: '/events', label: 'Events', feature: 'events' },
  { href: '/performances', label: 'Performances', feature: 'performances' },
  { href: '/updates', label: 'Updates', feature: 'updates' },
  { href: '/contact', label: 'Contact', feature: 'contact' },
];
const DEFAULT_FEATURE_FLAGS = Object.fromEntries(
  DEFAULT_FEATURE_TOGGLES.map(({ featureName }) => [featureName, true])
) as Record<string, boolean>;

export function Header({
  featureFlags = DEFAULT_FEATURE_FLAGS,
  siteSettings = null,
  navigation,
}: {
  featureFlags?: Record<string, boolean>;
  siteSettings?: PublicBrandSettings | null;
  navigation?: NavigationWithItems | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const prefetchedRoutes = useRef(new Set<string>());
  const siteName = siteSettings?.siteName || SITE_CONFIG.name;
  const navItems = useMemo(
    () => {
      const source = navigation
        ? navigation.isActive
          ? navigation.items.map((item) => ({
              key: item.id,
              href: item.path,
              label: item.label,
              feature: getNavigationFeature(item.path),
              isExternal: item.isExternal,
              children: item.children?.map((child) => ({
                key: child.id,
                href: child.path,
                label: child.label,
                feature: getNavigationFeature(child.path),
                isExternal: child.isExternal,
              })).filter((child) =>
                (!child.feature || featureFlags[child.feature]) &&
                (child.feature !== 'band' || featureFlags.member_profiles)
              ),
            }))
          : []
        : NAV_ITEMS.map((item) => ({ ...item, key: item.href, isExternal: false, children: [] }));

      if (
        navigation?.isActive &&
        featureFlags.performances &&
        !source.some((item) => item.href === '/performances')
      ) {
        source.push({
          key: '/performances',
          href: '/performances',
          label: 'Performances',
          feature: 'performances',
          isExternal: false,
          children: [],
        });
      }

      return source.filter((item) =>
        (!item.feature || featureFlags[item.feature]) &&
        (item.feature !== 'band' || featureFlags.member_profiles)
      );
    },
    [featureFlags, navigation]
  );
  const showNavigation = featureFlags.main_navigation && navItems.length > 0;
  const showMobileMenu = showNavigation || Boolean(session);
  const brand = (
    <>
      <Image
        src="/logo.png"
        alt={siteName}
        width={1080}
        height={589}
        sizes="(max-width: 639px) 64px, 96px"
        priority
        data-site-boot-target
        className="h-auto w-16 shrink-0 object-contain sm:w-24"
      />
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="truncate font-display text-sm uppercase tracking-wide text-ink sm:text-lg">{siteName}</span>
        <span className="hand -mt-1 hidden text-base text-ballpoint sm:block">{siteSettings?.siteTagline || SITE_CONFIG.tagline}</span>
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
    if (process.env.NODE_ENV !== 'production' || !showNavigation) return;

    const connection = (navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }).connection;
    if (
      connection?.saveData ||
      connection?.effectiveType === 'slow-2g' ||
      connection?.effectiveType === '2g'
    ) {
      return;
    }

    if (navItems.some((item) => item.href === pathname)) {
      prefetchedRoutes.current.add(pathname);
    }

    let timer: number;
    const prefetchNextRoute = () => {
      const nextRoute = navItems.find(
        (item) => item.href !== pathname && !prefetchedRoutes.current.has(item.href)
      );
      if (!nextRoute) return;

      prefetchedRoutes.current.add(nextRoute.href);
      router.prefetch(nextRoute.href);
      timer = window.setTimeout(prefetchNextRoute, 1200);
    };

    timer = window.setTimeout(prefetchNextRoute, 500);
    return () => window.clearTimeout(timer);
  }, [navItems, pathname, router, showNavigation]);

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
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-paper-light/95 backdrop-blur-sm border-b-2 border-ink">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-6">
          {/* Logo — stamped mark */}
          {featureFlags.homepage
            ? <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3">{brand}</Link>
            : <div className="flex min-w-0 items-center gap-2 sm:gap-3">{brand}</div>}

          {/* Navigation — register roll (desktop only) */}
          {showNavigation && <nav className="hidden lg:flex items-center">
            {navItems.map((item) => (
              <div key={item.key} className="relative group">
                <NavLink href={item.href} external={item.isExternal}>{item.label}</NavLink>
                {item.children.length > 0 && (
                  <div className="absolute left-0 top-full hidden min-w-48 border-2 border-ink bg-paper-light py-2 shadow-lg group-hover:block group-focus-within:block">
                    {item.children.map((child) => (
                      <SubNavLink key={child.key} href={child.href} external={child.isExternal}>
                        {child.label}
                      </SubNavLink>
                    ))}
                  </div>
                )}
              </div>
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
      </header>

      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-[60]"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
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
                <div key={item.key}>
                  <MobileNavLink href={item.href} external={item.isExternal}>{item.label}</MobileNavLink>
                  {item.children.length > 0 && (
                    <div className="ml-4 border-l border-ink/15 pl-2">
                      {item.children.map((child) => (
                        <MobileNavLink key={child.key} href={child.href} external={child.isExternal}>
                          {child.label}
                        </MobileNavLink>
                      ))}
                    </div>
                  )}
                </div>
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
    </>
  );
}

function SubNavLink({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) {
  const className = 'block px-4 py-2 text-xs font-display uppercase tracking-wide text-ink/65 hover:bg-ink/5 hover:text-ink';
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <Link href={href} className={className}>{children}</Link>;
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

function NavLink({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname?.startsWith(`${href}/`);
  const className = cn(
    'relative px-3 py-2 text-xs font-display uppercase tracking-widest transition-colors',
    isActive ? 'text-stamp' : 'text-ink/60 hover:text-ink'
  );

  return (
    external
      ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
      : <Link href={href} className={className}>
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

function MobileNavLink({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname?.startsWith(`${href}/`);
  const className = cn(
    'block px-3 py-2.5 text-sm font-display uppercase tracking-wide border-l-2 transition-colors',
    isActive ? 'border-stamp bg-stamp-light text-stamp' : 'border-transparent text-ink/70 hover:text-ink hover:bg-ink/5'
  );

  return (
    external
      ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
      : <Link href={href} className={className}>{children}</Link>
  );
}
