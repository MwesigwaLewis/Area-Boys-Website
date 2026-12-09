import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, LoadingScreen, MediaEngagementBar, MediaPreview, ProfilePhotoImage } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { ArrowLeft, Calendar, MapPin, Music, MapPin as PinIcon } from 'lucide-react';
import { getPublicSiteConfig } from '@/lib/public-site-config';

export function generateStaticParams(): { slug: string }[] {
  return [];
}

// Loading fallback
function Loading() {
  return <LoadingScreen message="Unpinning the photo..." />;
}

// Async component
async function MemoryPageContent({ slug }: { slug: string }) {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.memories) notFound();

  const memory = await db.memory.findUnique({
    publicCache: true,
    where: { slug, isPublic: true },
    include: {
      mainImage: true,
      ...(featureFlags.band && featureFlags.member_profiles ? { members: {
        include: { profilePhoto: featureFlags.member_photos },
        orderBy: { displayName: 'asc' },
      } } : {}),
      ...(featureFlags.music ? { songs: {
        include: { artwork: true, album: true },
        orderBy: { orderIndex: 'asc' },
      } } : {}),
      ...(featureFlags.events ? { events: {
        include: { mainImage: true },
        orderBy: { startDate: 'desc' },
      } } : {}),
    },
  });

  if (!memory || !memory.isPublic) {
    return notFound();
  }

  return (
    <div>
      {/* Memory Header — scrapbook spread */}
      <section className="pt-12 pb-16 ruled-page">
        <div className="container mx-auto px-4 hole-margin">
          <Button variant="outline" size="sm" asChild className="mb-8">
            <Link href="/memories">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Memories
            </Link>
          </Button>

          <div className="grid gap-10 md:grid-cols-2">
            {/* Main Image, pinned */}
            <div>
              <div className="relative w-full h-96 md:h-[500px] border-2 border-ink overflow-hidden -rotate-1 bg-paper-white">
                {memory.mainImage?.url ? (
                  <MediaPreview
                    media={memory.mainImage}
                    alt={memory.mainImage.altText || memory.title}
                    controls
                    priority
                    objectPosition={`${memory.imagePositionX ?? 50}% ${memory.imagePositionY ?? 50}%`}
                  />
                ) : (
                  <div className="w-full h-full bg-ballpoint-light flex items-center justify-center">
                    <span className="font-display text-4xl text-ballpoint">{memory.title.slice(0, 2)}</span>
                  </div>
                )}
              </div>
              {memory.isFeatured && (
                <div className="mt-4">
                  <span className="stamp text-stamp text-xs">Featured Memory</span>
                </div>
              )}
            </div>

            {/* Memory Info, written in the margin */}
            <div>
              <p className="hand text-ballpoint text-xl mb-1">Scrapbook entry</p>
              <h1 className="text-4xl md:text-6xl text-ink">{memory.title}</h1>

              <div className="flex flex-wrap gap-6 mt-5">
                {memory.date && (
                  <div className="flex items-center gap-2 text-ink/70">
                    <Calendar className="w-4 h-4 text-ballpoint" />
                    <span className="text-sm">{formatDate(memory.date)}</span>
                  </div>
                )}
                {memory.location && (
                  <div className="flex items-center gap-2 text-ink/70">
                    <MapPin className="w-4 h-4 text-ballpoint" />
                    <span className="text-sm">{memory.location}</span>
                  </div>
                )}
              </div>

              {memory.caption && (
                <p className="hand text-ballpoint text-2xl mt-6 pt-5 border-t-2 border-ink">{memory.caption}</p>
              )}

              {memory.description && (
                <p className="text-ink/70 whitespace-pre-wrap leading-relaxed mt-5 pt-5 border-t border-ink/20">
                  {memory.description}
                </p>
              )}
              {(featureFlags.media_likes || featureFlags.media_download_counts) && (
                <MediaEngagementBar
                  contentType="memory"
                  contentId={memory.id}
                  contentLabel="memory"
                  likesEnabled={featureFlags.media_likes && memory.likesEnabled !== false}
                  downloadsEnabled={featureFlags.media_download_counts && memory.downloadsEnabled !== false}
                  downloadMediaId={memory.mainImage?.id}
                  className="mt-6 border-t border-ink/20 pt-4"
                />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Members Involved */}
      {featureFlags.band && featureFlags.member_profiles && memory.members && memory.members.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Who Was There</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {memory.members.map((member: any) => (
                <Link key={member.id} href={`/band/${member.slug}`} className="group block text-center">
                  <div className="relative w-20 h-20 mx-auto mb-3 border-2 border-ink overflow-hidden rounded-full">
                    {member.profilePhoto?.url ? (
                      <ProfilePhotoImage
                        src={member.profilePhoto.url}
                        alt={member.profilePhoto.altText || member.displayName}
                        positionX={member.profilePhotoPositionX}
                        positionY={member.profilePhotoPositionY}
                        className="object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                        <span className="font-display text-lg text-uniform">{member.displayName.slice(0, 2)}</span>
                      </div>
                    )}
                  </div>
                  <h4 className="text-ink font-medium group-hover:text-stamp transition-colors">{member.displayName}</h4>
                  {member.instrument && <p className="hand text-ballpoint text-base">{member.instrument}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Related Songs */}
      {featureFlags.music && memory.songs && memory.songs.length > 0 && (
        <section className="section bg-paper">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">The Soundtrack</h2>
            <Card variant="default" className="p-4 md:p-6">
              {memory.songs.map((song: any, i: number) => (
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

      {/* Related Events */}
      {featureFlags.events && memory.events && memory.events.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Related Events</h2>
            <Card variant="default" className="p-4 md:p-6">
              {memory.events.map((event: any, i: number) => (
                <Link key={event.id} href={`/events/${event.slug}`} className="register-row group">
                  <span className="register-no">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <Calendar className="w-5 h-5 text-stamp shrink-0" />
                    <div className="min-w-0">
                      <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{event.title}</p>
                      {event.location && (
                        <p className="text-ink/45 text-xs flex items-center gap-1"><PinIcon className="w-3 h-3" />{event.location}</p>
                      )}
                    </div>
                    <span className="hand text-ballpoint text-lg ml-auto whitespace-nowrap">
                      {formatDate(event.startDate, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </Link>
              ))}
            </Card>
          </div>
        </section>
      )}
    </div>
  );
}

// Main page component
export default async function MemoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <MemoryPageContent slug={slug} />
      </main>
    </Suspense>
  );
}
