'use client';

import Link from 'next/link';
import { Card, Badge, ProfilePhotoImage } from '@/components/ui';
import InstrumentIcon, { parseInstrumentList } from '@/components/InstrumentIcon';
import SocialLinkIcon from '@/components/SocialLinkIcon';
import { cn, getInitials, truncate } from '@/lib/utils';
import { Mail, School } from 'lucide-react';

interface Member {
  id: string;
  displayName: string;
  slug: string;
  instrument?: string | null;
  role?: string | null;
  currentSchool?: string | null;
  biography?: string | null;
  profilePhotoPositionX?: number | null;
  profilePhotoPositionY?: number | null;
  profilePhoto?: { url?: string; altText?: string } | null;
  socialMedia?: Array<{ platform: string; url: string }>;
  publicEmail?: string;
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
            <div key={member.id} className="group">
              <Card
                variant="default"
                className={cn('overflow-hidden p-4', ROTATIONS[i % ROTATIONS.length], 'group-hover:rotate-0')}
              >
                <Link href={`/band/${member.slug}`} className="block">
                  {/* Photo, pinned like an ID photo */}
                  <div className="relative mb-4 h-56 w-full overflow-hidden border-2 border-ink">
                    {member.profilePhoto?.url ? (
                      <ProfilePhotoImage
                        src={member.profilePhoto.url}
                        alt={member.profilePhoto.altText || member.displayName}
                        positionX={member.profilePhotoPositionX}
                        positionY={member.profilePhotoPositionY}
                        className="object-cover grayscale-[35%] group-hover:grayscale-0 transition-all duration-300"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-uniform-light">
                        <span className="font-display text-3xl text-uniform">
                          {getInitials(member.displayName)}
                        </span>
                      </div>
                    )}
                    {member.isFeatured && (
                      <div className="absolute right-2 top-2 stamp bg-paper-white px-1.5 py-0.5 text-[0.6rem] text-stamp">
                        Featured
                      </div>
                    )}
                  </div>

                  {/* Name plate */}
                  <h3 className="text-xl leading-tight text-ink">{member.displayName}</h3>
                  {member.role && <p className="hand -mt-0.5 mb-2 text-lg text-ballpoint">{member.role}</p>}

                  {/* Tags: instrument + school — the "different schools" thread */}
                  <div className="mb-3 flex flex-wrap gap-2">
                    {member.instrument && (
                      parseInstrumentList(member.instrument).map((instrument, index) => (
                        <span
                          key={`${instrument.toLowerCase()}-${index}`}
                          className="inline-flex items-center gap-1 border border-ink/20 px-2 py-0.5 text-xs text-ink/60"
                        >
                          <InstrumentIcon instrument={instrument} className="h-3 w-3" />
                          {instrument}
                        </span>
                      ))
                    )}
                    {member.currentSchool && (
                      <span className="inline-flex items-center gap-1 border border-uniform/40 px-2 py-0.5 text-xs text-uniform">
                        <School className="h-3 w-3" /> {member.currentSchool}
                      </span>
                    )}
                  </div>

                  {member.biography && (
                    <p className="line-clamp-3 text-sm leading-relaxed text-ink/55">
                      {truncate(member.biography, 130)}
                    </p>
                  )}
                </Link>

                {showSocialLinks && ((member.socialMedia?.length || 0) > 0 || member.publicEmail) && (
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/15 pt-3">
                    {member.socialMedia?.map((social) => (
                      <a
                        key={social.platform}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${social.platform} profile for ${member.displayName}`}
                        title={social.platform}
                        className="inline-flex min-h-7 items-center gap-1.5 border border-ink/25 px-2 text-ink/65 transition-colors hover:border-stamp hover:text-stamp"
                      >
                        <SocialLinkIcon platform={social.platform} className="h-3.5 w-3.5" />
                        <span className="text-[11px]">{social.platform}</span>
                      </a>
                    ))}
                    {member.publicEmail && (
                      <a
                        href={`mailto:${member.publicEmail}`}
                        aria-label={`Email ${member.displayName}`}
                        title={member.publicEmail}
                        className="inline-flex min-h-7 max-w-full items-center gap-1.5 border border-ink/25 px-2 text-ink/65 transition-colors hover:border-stamp hover:text-stamp"
                      >
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        <span className="max-w-[180px] truncate text-[11px]">{member.publicEmail}</span>
                      </a>
                    )}
                  </div>
                )}
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
