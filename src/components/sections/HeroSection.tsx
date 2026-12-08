'use client';

import Link from 'next/link';
import { Button } from '@/components/ui';
import { ProfilePhotoImage } from '@/components/ui/ProfilePhotoImage';
import { SITE_CONFIG } from '@/lib/constants';
import type { HeroSection } from '@/lib/storage';

interface HeroSectionProps {
  hero: HeroSection & {
    backgroundImage?: { url?: string } | null;
    featuredMembers?: Array<{
      id: string;
      displayName: string;
      slug: string;
      profilePhotoPositionX?: number | null;
      profilePhotoPositionY?: number | null;
      profilePhoto?: { url?: string; altText?: string } | null;
    }>;
  };
  siteSettings?: {
    siteName: string;
    siteTagline: string;
  };
  featureFlags: Record<string, boolean>;
}

export default function HeroSection({ hero, siteSettings, featureFlags }: HeroSectionProps) {
  const backgroundImageUrl = hero.backgroundImage?.url
    || (hero.backgroundImageId ? `/uploads/${hero.backgroundImageId}` : undefined);

  return (
    <section className="relative ruled-page pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden">
      {backgroundImageUrl && (
        <>
          <div
            className="absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: `url("${backgroundImageUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          />
          <div className="absolute inset-0 bg-paper-light/70" />
        </>
      )}

      <div className="relative z-10 container mx-auto px-4 hole-margin">
        {/* Register entry number */}
        <p className="hand text-ballpoint text-2xl mb-2">Entry No. 01 — Roll Call</p>

        {/* Stamped title */}
        <h1 className="animate-stamp inline-block">
          <span className="stamp text-stamp text-4xl sm:text-6xl md:text-7xl lg:text-8xl px-5 py-2 leading-none">
            {hero.title || siteSettings?.siteName || SITE_CONFIG.name}
          </span>
        </h1>

        {/* Subtitle — handwritten margin note */}
        <p className="hand text-3xl md:text-4xl text-ink mt-8 max-w-2xl">
          &ldquo;{hero.subtitle || siteSettings?.siteTagline || SITE_CONFIG.tagline}&rdquo;
        </p>

        {/* Description */}
        {hero.description && (
          <p className="text-ink/60 text-base md:text-lg mt-5 max-w-xl leading-relaxed">
            {hero.description}
          </p>
        )}

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mt-10">
          {hero.ctaText && hero.ctaPath && featureFlags.story && (
            <Button variant="default" size="lg" asChild>
              <Link href={hero.ctaPath}>{hero.ctaText}</Link>
            </Button>
          )}
          {featureFlags.music && (
            <Button variant="glass" size="lg" asChild>
              <Link href="/music">Listen Now</Link>
            </Button>
          )}
        </div>

        {/* Featured Members — roll call strip */}
        {featureFlags.band && featureFlags.member_profiles && hero.featuredMembers && hero.featuredMembers.length > 0 && (
          <div className="mt-16">
            <p className="font-display uppercase text-xs tracking-[0.2em] text-ink/50 mb-4 border-b border-ink/20 pb-2">
              Present &amp; accounted for
            </p>
            <div className="flex flex-wrap gap-x-8 gap-y-6">
              {hero.featuredMembers.slice(0, 6).map((member, i) => (
                <Link key={member.id} href={`/band/${member.slug}`} className="group flex items-center gap-3">
                  <div className="relative w-14 h-14 md:w-16 md:h-16 overflow-hidden border-2 border-ink rotate-[-1deg] group-hover:rotate-0 transition-transform">
                    {member.profilePhoto?.url ? (
                      <ProfilePhotoImage
                        src={member.profilePhoto.url}
                        alt={member.profilePhoto.altText || member.displayName}
                        positionX={member.profilePhotoPositionX}
                        positionY={member.profilePhotoPositionY}
                        className="object-cover grayscale-[30%] group-hover:grayscale-0 transition-all"
                      />
                    ) : (
                      <div className="w-full h-full bg-paper-white flex items-center justify-center">
                        <span className="font-display text-ink">
                          {member.displayName.slice(0, 2)}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="leading-tight">
                    <span className="block text-xs text-ballpoint font-display">{String(i + 1).padStart(2, '0')}</span>
                    <span className="block text-sm text-ink group-hover:text-stamp transition-colors">
                      {member.displayName}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Torn edge into next section */}
      <div className="torn-edge absolute -bottom-1 left-0" />
    </section>
  );
}
