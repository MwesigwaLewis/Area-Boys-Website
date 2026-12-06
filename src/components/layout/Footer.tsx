'use client';

import Link from 'next/link';
import Image from 'next/image';
import { DEFAULT_FEATURE_TOGGLES, SITE_CONFIG } from '@/lib/constants';
import { getNavigationFeature } from '@/lib/navigation-utils';
import { formatDate } from '@/lib/utils';
import type { PublicBrandSettings } from '@/lib/public-site-config';
import type { NavigationWithItems } from '@/lib/navigation-types';

const FOOTER_LINKS = [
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

export function Footer({
  featureFlags = DEFAULT_FEATURE_FLAGS,
  siteSettings = null,
  navigation,
}: {
  featureFlags?: Record<string, boolean>;
  siteSettings?: PublicBrandSettings | null;
  navigation?: NavigationWithItems | null;
}) {
  const siteName = siteSettings?.siteName || SITE_CONFIG.name;
  const siteTagline = siteSettings?.siteTagline || SITE_CONFIG.tagline;
  const siteDescription = siteSettings?.siteDescription || SITE_CONFIG.description;
  const source = navigation
    ? navigation.isActive
      ? navigation.items.map((item) => ({
          href: item.path,
          label: item.label,
          feature: getNavigationFeature(item.path),
          isExternal: item.isExternal,
          children: item.children?.map((child) => ({
            href: child.path,
            label: child.label,
            feature: getNavigationFeature(child.path),
            isExternal: child.isExternal,
          })),
        }))
      : []
    : FOOTER_LINKS.map((item) => ({ ...item, isExternal: false, children: [] }));
  const links = source.flatMap((item) => [item, ...(item.children || [])]).filter((item) =>
    (!item.feature || featureFlags[item.feature]) &&
    (item.feature !== 'band' || featureFlags.member_profiles)
  );
  const quickLinks = links.slice(0, 4);
  const moreLinks = links.slice(4);

  return (
    <footer className="bg-paper border-t-2 border-ink">
      <div className="container mx-auto px-4 py-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Image
                src="/logo.png"
                alt={siteName}
                width={1080}
                height={589}
                sizes="80px"
                className="h-auto w-20 shrink-0 object-contain"
              />
              <div className="flex flex-col leading-tight">
                <span className="font-display uppercase text-ink">{siteName}</span>
                <span className="hand text-ballpoint text-base -mt-1">{siteTagline}</span>
              </div>
            </div>
            <p className="text-ink/55 text-sm max-w-xs">{siteDescription}</p>
          </div>

          {/* Quick Links */}
          {featureFlags.footer_navigation && quickLinks.length > 0 && <div className="space-y-3">
            <h4 className="font-display uppercase text-sm tracking-widest text-ink/70">Quick Links</h4>
            <nav className="flex flex-col space-y-2">
              {quickLinks.map((item) => <FooterLink key={item.href} href={item.href} external={item.isExternal}>{item.label}</FooterLink>)}
            </nav>
          </div>}

          {/* More Links */}
          {featureFlags.footer_navigation && moreLinks.length > 0 && <div className="space-y-3">
            <h4 className="font-display uppercase text-sm tracking-widest text-ink/70">More</h4>
            <nav className="flex flex-col space-y-2">
              {moreLinks.map((item) => <FooterLink key={item.href} href={item.href} external={item.isExternal}>{item.label}</FooterLink>)}
            </nav>
          </div>}
        </div>

        <div className="mt-12 pt-6 border-t border-ink/20 flex flex-col md:flex-row justify-between items-center gap-2 text-ink/50 text-xs font-display uppercase tracking-wider">
          <p>&copy; {formatDate(new Date(), { year: 'numeric' })} {siteName}. All rights reserved.</p>
          <p className="hand text-ballpoint text-base normal-case tracking-normal">same sound, different schools.</p>
          <Link href="/member/login" className="text-ink/35 hover:text-stamp transition-colors text-[10px] normal-case tracking-normal">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children, external = false }: { href: string; children: React.ReactNode; external?: boolean }) {
  const className = "text-ink/55 hover:text-stamp transition-colors text-sm";
  return external
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>
    : <Link href={href} className={className}>{children}</Link>;
}
