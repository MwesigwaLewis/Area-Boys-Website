'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card, Badge } from '@/components/ui';
import InstrumentIcon from '@/components/InstrumentIcon';
import { cn, getInitials, truncate } from '@/lib/utils';
import { School, Globe } from 'lucide-react';

interface Member {
  id: string;
  displayName: string;
  slug: string;
  instrument?: string | null;
  role?: string | null;
  currentSchool?: string | null;
  biography?: string | null;
  profilePhoto?: { url?: string; altText?: string } | null;
  socialMedia?: Array<{ platform: string; url: string }>;
  isFeatured: boolean;
}

interface MemberGridProps {
  members: Member[];
  title?: string;
  subtitle?: string;
  showFilter?: boolean;
  showSocialLinks?: boolean;
}

const ROTATIONS = ['-rotate-1', 'rotate-1', '-rotate-[0.5deg]', 'rotate-[0.5deg]', 'rotate-0'];

export default function MemberGrid({
  members,
  title = 'The Band',
  subtitle = 'Meet The Area Boys',
  showFilter = false,
  showSocialLinks = true,
}: MemberGridProps) {
  if (members.length === 0) {
    return (
      <section className="section bg-paper">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">{title}</h2>
          <p className="hand text-ballpoint text-xl">{subtitle}</p>
          <p className="text-ink/40 mt-8 text-sm">No members on the register yet.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-14 max-w-2xl">
          <p className="hand text-ballpoint text-xl mb-1">different schools, same register</p>
          <h1 className="text-4xl md:text-6xl text-ink">{title}</h1>
          <p className="text-ink/60 text-lg mt-3">{subtitle}</p>
        </div>

        {/* Filter Bar */}
        {showFilter && (
          <div className="flex flex-wrap gap-3 mb-12">
            <Badge variant="default">All Members</Badge>
            <Badge variant="subtle">Featured</Badge>
          </div>
        )}

        {/* Members Grid — ID card style */}
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {members.map((member, i) => (
            <Link key={member.id} href={`/band/${member.slug}`} className="group block">
              <Card
                variant="default"
                className={cn('overflow-hidden p-4', ROTATIONS[i % ROTATIONS.length], 'group-hover:rotate-0')}
              >
                {/* Photo, pinned like an ID photo */}
                <div className="relative w-full h-56 border-2 border-ink overflow-hidden mb-4">
                  {member.profilePhoto?.url ? (
                    <Image
                      src={member.profilePhoto.url}
                      alt={member.profilePhoto.altText || member.displayName}
                      fill
                      className="object-cover grayscale-[35%] group-hover:grayscale-0 transition-all duration-300"
                    />
                  ) : (
                    <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                      <span className="font-display text-3xl text-uniform">
                        {getInitials(member.displayName)}
                      </span>
                    </div>
                  )}
                  {member.isFeatured && (
                    <div className="absolute top-2 right-2 stamp text-stamp text-[0.6rem] bg-paper-white px-1.5 py-0.5">
                      Featured
                    </div>
                  )}
                </div>

                {/* Name plate */}
                <h3 className="text-xl text-ink leading-tight">{member.displayName}</h3>
                {member.role && <p className="hand text-ballpoint text-lg -mt-0.5 mb-2">{member.role}</p>}

                {/* Tags: instrument + school — the "different schools" thread */}
                <div className="flex flex-wrap gap-2 mb-3">
                  {member.instrument && (
                    <span className="inline-flex items-center gap-1 text-xs text-ink/60 border border-ink/20 px-2 py-0.5">
                      <InstrumentIcon instrument={member.instrument} className="w-3 h-3" /> {member.instrument}
                    </span>
                  )}
                  {member.currentSchool && (
                    <span className="inline-flex items-center gap-1 text-xs text-uniform border border-uniform/40 px-2 py-0.5">
                      <School className="w-3 h-3" /> {member.currentSchool}
                    </span>
                  )}
                </div>

                {member.biography && (
                  <p className="text-ink/55 text-sm line-clamp-3 leading-relaxed">
                    {truncate(member.biography, 130)}
                  </p>
                )}

                {showSocialLinks && member.socialMedia && member.socialMedia.length > 0 && (
                  <div className="flex gap-2 mt-4 pt-3 border-t border-ink/15">
                    {member.socialMedia.map((social) => (
                      <a
                        key={social.platform}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="w-7 h-7 border border-ink/25 flex items-center justify-center hover:border-stamp hover:text-stamp transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5" />
                      </a>
                    ))}
                  </div>
                )}
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
