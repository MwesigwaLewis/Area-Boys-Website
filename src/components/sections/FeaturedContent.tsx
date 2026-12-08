'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button, Card, Badge, MediaEngagementBar, MediaPreview, ProfilePhotoImage } from '@/components/ui';
import { formatDate, truncate } from '@/lib/utils';
import { Music, Image as ImageIcon, Calendar, Users, MapPin, Play } from 'lucide-react';

interface FeaturedContentProps {
  featureFlags: Record<string, boolean>;
  songs?: Array<{
    id: string;
    title: string;
    slug: string;
    description?: string | null;
    artwork?: { url?: string; altText?: string } | null;
    releaseDate?: Date | null;
  }>;
  memories?: Array<{
    id: string;
    title: string;
    slug: string;
    caption?: string | null;
    likesEnabled?: boolean;
    downloadsEnabled?: boolean;
    imagePositionX?: number;
    imagePositionY?: number;
    mainImage?: { id?: string; url?: string; altText?: string; mediaType?: string; mimeType?: string; thumbnailUrl?: string } | null;
    date?: Date | null;
  }>;
  members?: Array<{
    id: string;
    displayName: string;
    slug: string;
    instrument?: string | null;
    profilePhotoPositionX?: number | null;
    profilePhotoPositionY?: number | null;
    profilePhoto?: { url?: string; altText?: string } | null;
  }>;
  events?: Array<{
    id: string;
    title: string;
    slug: string;
    startDate: Date;
    location?: string | null;
    mainImage?: { url?: string; altText?: string } | null;
  }>;
}

export default function FeaturedContent({ featureFlags, songs = [], memories = [], members = [], events = [] }: FeaturedContentProps) {
  const musicEnabled = featureFlags.music;
  const memoriesEnabled = featureFlags.memories;
  const bandEnabled = featureFlags.band && featureFlags.member_profiles;
  const eventsEnabled = featureFlags.events;

  if (!musicEnabled && !memoriesEnabled && !bandEnabled && !eventsEnabled) {
    return null;
  }

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-16 max-w-2xl">
          <Badge variant="glass" className="mb-4">Register Extract</Badge>
          <h2 className="text-3xl md:text-5xl text-ink mb-3">Explore The Area Boys</h2>
          <p className="hand text-ballpoint text-xl">the music, the memories, the people behind the sound</p>
        </div>

        <div className="grid gap-8">
          {/* Featured Songs */}
          {musicEnabled && songs.length > 0 && (
            <SectionBlock title="Featured Music" note="our latest tracks" href="/music">
              {songs.slice(0, 5).map((song, i) => (
                <RegisterRow key={song.id} no={i + 1} href={`/music/${song.slug}`}>
                  <div className="relative w-12 h-12 shrink-0 overflow-hidden border border-ink/20">
                    {song.artwork?.url ? (
                      <Image src={song.artwork.url} alt={song.artwork.altText || song.title} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full bg-ballpoint-light flex items-center justify-center">
                        <Music className="w-5 h-5 text-ballpoint" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{song.title}</p>
                    {song.description && (
                      <p className="text-ink/45 text-xs line-clamp-1">{truncate(song.description, 90)}</p>
                    )}
                  </div>
                  {song.releaseDate && (
                    <span className="hand text-ballpoint text-lg whitespace-nowrap ml-auto">
                      {formatDate(song.releaseDate, { month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </RegisterRow>
              ))}
            </SectionBlock>
          )}

          {/* Featured Memories */}
          {memoriesEnabled && memories.length > 0 && (
            <SectionBlock title="Featured Memories" note="moments we won't forget" href="/memories">
              <div className="grid gap-6 md:grid-cols-2 py-2">
                {memories.slice(0, 2).map((memory) => (
                  <div key={memory.id} className="space-y-2">
                    <Link
                      href={`/memories/${memory.slug}`}
                      className="group relative block overflow-hidden border-2 border-ink rotate-[-0.5deg] hover:rotate-0 transition-transform"
                    >
                      <div className="relative w-full h-64">
                        {memory.mainImage?.url ? (
                          <>
                            <MediaPreview
                              media={memory.mainImage as { url: string; mediaType?: string; mimeType?: string; thumbnailUrl?: string }}
                              alt={memory.mainImage.altText || memory.title}
                              muted
                              objectPosition={`${memory.imagePositionX ?? 50}% ${memory.imagePositionY ?? 50}%`}
                              className="grayscale-[20%] group-hover:grayscale-0 transition-all"
                            />
                            {(memory.mainImage.mediaType === 'VIDEO' || memory.mainImage.mimeType?.startsWith('video/')) && (
                              <span className="absolute top-3 right-3 w-9 h-9 rounded-full bg-ink/75 text-paper-white flex items-center justify-center">
                                <Play className="w-4 h-4 fill-current" />
                              </span>
                            )}
                          </>
                        ) : (
                          <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                            <ImageIcon className="w-10 h-10 text-uniform" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
                        <div className="absolute bottom-0 left-0 right-0 p-5">
                          <p className="text-paper-white text-lg font-display uppercase">{memory.title}</p>
                          {memory.caption && <p className="text-paper-white/75 text-sm line-clamp-2">{memory.caption}</p>}
                          {memory.date && <p className="hand text-paper-light text-base mt-1">{formatDate(memory.date)}</p>}
                        </div>
                      </div>
                    </Link>
                    {(featureFlags.media_likes || featureFlags.media_download_counts) && (
                      <MediaEngagementBar
                        contentType="memory"
                        contentId={memory.id}
                        contentLabel="memory"
                        likesEnabled={featureFlags.media_likes && memory.likesEnabled !== false}
                        downloadsEnabled={featureFlags.media_download_counts && memory.downloadsEnabled !== false}
                        downloadMediaId={memory.mainImage?.id}
                      />
                    )}
                  </div>
                ))}
              </div>
            </SectionBlock>
          )}

          {/* Featured Members */}
          {bandEnabled && members.length > 0 && (
            <SectionBlock title="Featured Members" note="meet the band" href="/band">
              {members.slice(0, 5).map((member, i) => (
                <RegisterRow key={member.id} no={i + 1} href={`/band/${member.slug}`}>
                  <div className="relative w-12 h-12 shrink-0 overflow-hidden rounded-full border border-ink/20">
                    {member.profilePhoto?.url ? (
                      <ProfilePhotoImage
                        src={member.profilePhoto.url}
                        alt={member.profilePhoto.altText || member.displayName}
                        positionX={member.profilePhotoPositionX}
                        positionY={member.profilePhotoPositionY}
                      />
                    ) : (
                      <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                        <Users className="w-5 h-5 text-uniform" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{member.displayName}</p>
                    {member.instrument && <p className="text-ink/45 text-xs">{member.instrument}</p>}
                  </div>
                  <span className="stamp text-uniform text-[0.6rem] px-1.5 py-0.5 ml-auto">present</span>
                </RegisterRow>
              ))}
            </SectionBlock>
          )}

          {/* Featured Events */}
          {eventsEnabled && events.length > 0 && (
            <SectionBlock title="Upcoming Events" note="don't miss our next performance" href="/events">
              {events.slice(0, 4).map((event, i) => (
                <RegisterRow key={event.id} no={i + 1} href={`/events/${event.slug}`}>
                  <div className="w-12 h-12 shrink-0 border border-ink/20 flex items-center justify-center bg-stamp-light">
                    <Calendar className="w-5 h-5 text-stamp" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{event.title}</p>
                    {event.location && (
                      <p className="text-ink/45 text-xs flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {event.location}
                      </p>
                    )}
                  </div>
                  <span className="hand text-ballpoint text-lg whitespace-nowrap ml-auto">
                    {formatDate(event.startDate, { weekday: 'short', month: 'short', day: 'numeric' })}
                  </span>
                </RegisterRow>
              ))}
            </SectionBlock>
          )}
        </div>
      </div>
    </section>
  );
}

function SectionBlock({
  title,
  note,
  href,
  children,
}: {
  title: string;
  note: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Card variant="default" className="p-6 md:p-8">
      <div className="flex items-center justify-between mb-4 pb-4 border-b-2 border-ink">
        <div>
          <h3 className="text-xl md:text-2xl text-ink">{title}</h3>
          <p className="hand text-ballpoint text-lg -mt-1">{note}</p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link href={href}>View All</Link>
        </Button>
      </div>
      <div>{children}</div>
    </Card>
  );
}

function RegisterRow({ no, href, children }: { no: number; href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="register-row group">
      <span className="register-no">{String(no).padStart(2, '0')}</span>
      <div className="flex items-center gap-4 min-w-0 flex-1">{children}</div>
    </Link>
  );
}
