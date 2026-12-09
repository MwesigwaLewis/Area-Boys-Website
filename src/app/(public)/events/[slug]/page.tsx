import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, LoadingScreen, MediaEngagementBar, MediaPreview, ProfilePhotoImage, YouTubePlayer } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import { ArrowLeft, Calendar, Clock, MapPin, Music } from 'lucide-react';
import { getPublicSiteConfig } from '@/lib/public-site-config';
import { getYouTubeVideoId } from '@/lib/youtube';

export function generateStaticParams(): { slug: string }[] {
  return [];
}

// Loading fallback
function Loading() {
  return <LoadingScreen message="Checking the venue..." />;
}

const STATUS_STYLE: Record<string, string> = {
  UPCOMING: 'text-uniform border-uniform',
  PAST: 'text-ballpoint border-ballpoint',
  CANCELLED: 'text-stamp border-stamp',
};

// Async component
async function EventPageContent({ slug }: { slug: string }) {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.events) notFound();

  const event = await db.event.findUnique({
    publicCache: true,
    where: { slug, isPublic: true },
    include: {
      mainImage: true,
      ...(featureFlags.band && featureFlags.member_profiles ? { members: {
        include: { member: { include: { profilePhoto: featureFlags.member_photos } } },
        orderBy: { orderIndex: 'asc' },
      } } : {}),
      ...(featureFlags.music ? { songs: {
        include: { artwork: true, album: true },
        orderBy: { orderIndex: 'asc' },
      } } : {}),
      ...(featureFlags.memories ? { memories: {
        include: { mainImage: true },
        orderBy: { orderIndex: 'asc' },
      } } : {}),
    },
  });

  if (!event || !event.isPublic) {
    return notFound();
  }

  const performances = await db.performance.findMany({
    publicCache: true,
    where: { eventId: event.id, isPublic: true },
    include: { video: true },
    orderBy: [{ date: 'desc' }, { orderIndex: 'asc' }],
  });
  const performancesWithPlayableMedia = performances
    .map((performance: any) => ({
      ...performance,
      youtubeVideoId: getYouTubeVideoId(performance.youtubeUrl),
    }))
    .filter((performance: any) => performance.video?.url || performance.youtubeVideoId);

  return (
    <div>
      {/* Event Header */}
      <section className="pt-12 pb-16 ruled-page">
        <div className="container mx-auto px-4 hole-margin">
          <Button variant="outline" size="sm" asChild className="mb-8">
            <Link href="/events">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Events
            </Link>
          </Button>

          <div className="grid gap-10 md:grid-cols-2">
            {/* Main Image */}
            <div>
              <div className="relative w-full h-96 md:h-[500px] border-2 border-ink overflow-hidden -rotate-1 bg-paper-white">
                {event.mainImage?.url ? (
                  <Image src={event.mainImage.url} alt={event.mainImage.altText || event.title} fill className="object-cover" priority />
                ) : (
                  <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                    <Calendar className="w-16 h-16 text-uniform" />
                  </div>
                )}
              </div>
              <div className="mt-4">
                <span className={cn('inline-block font-display uppercase text-xs tracking-widest border-2 px-3 py-1 -rotate-2', STATUS_STYLE[event.status] || 'text-ink border-ink')}>
                  {event.status}
                </span>
              </div>
            </div>

            {/* Event Info */}
            <div>
              <p className="hand text-ballpoint text-xl mb-1">Event entry</p>
              <h1 className="text-4xl md:text-6xl text-ink">{event.title}</h1>

              <div className="flex flex-wrap gap-x-6 gap-y-3 mt-6 pt-5 border-t-2 border-ink text-sm">
                <div className="flex items-center gap-2 text-ink/75">
                  <Calendar className="w-4 h-4 text-ballpoint" />
                  <span>{formatDate(event.startDate)}</span>
                  {event.endDate && <span>– {formatDate(event.endDate)}</span>}
                </div>
                {event.startTime && (
                  <div className="flex items-center gap-2 text-ink/75">
                    <Clock className="w-4 h-4 text-ballpoint" />
                    <span>{event.startTime}</span>
                  </div>
                )}
                {event.location && (
                  <div className="flex items-center gap-2 text-ink/75">
                    <MapPin className="w-4 h-4 text-ballpoint" />
                    <span>{event.location}</span>
                  </div>
                )}
              </div>

              {event.venue && <p className="hand text-ballpoint text-2xl mt-5">{event.venue}</p>}
              {event.address && <p className="text-ink/50 text-sm">{event.address}</p>}

              {event.description && (
                <p className="text-ink/70 whitespace-pre-wrap leading-relaxed mt-6 pt-5 border-t border-ink/20">
                  {event.description}
                </p>
              )}

              {event.isFeatured && (
                <div className="mt-6 pt-5 border-t border-ink/20">
                  <span className="stamp text-stamp text-xs">Featured Event</span>
                </div>
              )}

            </div>
          </div>
        </div>
      </section>

      {performancesWithPlayableMedia.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="mb-8 text-3xl text-ink">Performances from this event</h2>
            <div className="grid gap-8 md:grid-cols-2">
              {performancesWithPlayableMedia.map((performance: any) => (
                <Card key={performance.id} className="overflow-hidden">
                  <div className="aspect-video bg-ink">
                    {performance.video?.url ? (
                      <MediaPreview
                        media={performance.video}
                        alt={performance.title}
                        controls
                        preload="metadata"
                      />
                    ) : (
                      <YouTubePlayer videoId={performance.youtubeVideoId} title={performance.title} />
                    )}
                  </div>
                  <div className="p-5">
                    <h3 className="font-display text-xl text-ink">{performance.title}</h3>
                    {performance.date && (
                      <p className="mt-2 text-sm text-ink/55">{formatDate(performance.date)}</p>
                    )}
                    {performance.description && (
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink/70">
                        {performance.description}
                      </p>
                    )}
                    {(featureFlags.media_likes || featureFlags.media_download_counts) && (
                      <MediaEngagementBar
                        contentType="performance"
                        contentId={performance.id}
                        contentLabel="performance"
                        likesEnabled={featureFlags.media_likes && performance.likesEnabled !== false}
                        downloadsEnabled={featureFlags.media_download_counts && performance.downloadsEnabled !== false}
                        downloadMediaId={performance.video?.id}
                        className="mt-4 border-t border-ink/10 pt-3"
                      />
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Members */}
      {featureFlags.band && featureFlags.member_profiles && event.members && event.members.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Members</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {event.members.map((eventMember: any) => (
                <Link key={eventMember.id} href={`/band/${eventMember.member.slug}`} className="group block text-center">
                  <div className="relative w-20 h-20 mx-auto mb-3 border-2 border-ink overflow-hidden rounded-full">
                    {eventMember.member.profilePhoto?.url ? (
                      <ProfilePhotoImage
                        src={eventMember.member.profilePhoto.url}
                        alt={eventMember.member.profilePhoto.altText || eventMember.member.displayName}
                        positionX={eventMember.member.profilePhotoPositionX}
                        positionY={eventMember.member.profilePhotoPositionY}
                        className="object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                        <span className="font-display text-lg text-uniform">{eventMember.member.displayName.slice(0, 2)}</span>
                      </div>
                    )}
                  </div>
                  <h4 className="text-ink font-medium group-hover:text-stamp transition-colors">{eventMember.member.displayName}</h4>
                  {eventMember.member.instrument && <p className="hand text-ballpoint text-base">{eventMember.member.instrument}</p>}
                  {eventMember.role && <p className="text-ink/45 text-xs mt-0.5">{eventMember.role}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Songs */}
      {featureFlags.music && event.songs && event.songs.length > 0 && (
        <section className="section bg-paper">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Songs Performed</h2>
            <Card variant="default" className="p-4 md:p-6">
              {event.songs.map((song: any, i: number) => (
                <Link key={song.id} href={`/music/${song.slug}`} className="register-row group">
                  <span className="register-no">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="relative w-12 h-12 shrink-0 border border-ink/20 overflow-hidden">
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
                      {song.album && <p className="text-ink/45 text-xs">{song.album.title}</p>}
                    </div>
                  </div>
                </Link>
              ))}
            </Card>
          </div>
        </section>
      )}

      {/* Memories */}
      {featureFlags.memories && event.memories && event.memories.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Memories from this Event</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {event.memories.map((memory: any) => (
                <Link key={memory.id} href={`/memories/${memory.slug}`}>
                  <Card variant="default" className="p-4 group">
                    {memory.mainImage?.url && (
                      <div className="relative w-full h-48 overflow-hidden mb-4 border border-ink/15">
                        <Image
                          src={memory.mainImage.url}
                          alt={memory.mainImage.altText || memory.title}
                          fill
                          className="object-cover grayscale-[15%] group-hover:grayscale-0 transition-all duration-300"
                        />
                      </div>
                    )}
                    <h4 className="text-lg text-ink group-hover:text-stamp transition-colors">{memory.title}</h4>
                    {memory.caption && <p className="text-ink/55 text-sm line-clamp-2 mt-1">{memory.caption}</p>}
                    {memory.date && <p className="hand text-ballpoint text-base mt-2">{formatDate(memory.date)}</p>}
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// Main page component
export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <EventPageContent slug={slug} />
      </main>
    </Suspense>
  );
}
