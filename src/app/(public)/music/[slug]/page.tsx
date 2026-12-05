import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card } from '@/components/ui';
import { SongPlayer } from '@/components/sections';
import { formatDate } from '@/lib/utils';
import { ArrowLeft, Music, Clock, Calendar, Album, MapPin } from 'lucide-react';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Cueing up the track...</p>
      </div>
    </div>
  );
}

function formatDuration(seconds?: number): string {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Async component
async function SongPageContent({ slug }: { slug: string }) {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.music) notFound();

  const song = await db.song.findUnique({
    where: { slug },
    include: {
      artwork: true,
      audioFile: true,
      album: true,
      ...(featureFlags.band && featureFlags.member_profiles ? { contributors: {
        include: { user: true, profilePhoto: featureFlags.member_photos },
        orderBy: { displayName: 'asc' },
      } } : {}),
      ...(featureFlags.memories ? { memories: {
        include: { mainImage: true },
        orderBy: { orderIndex: 'asc' },
      } } : {}),
      ...(featureFlags.events ? { events: {
        include: { mainImage: true },
        orderBy: { startDate: 'desc' },
      } } : {}),
    },
  });

  if (!song || !song.isPublic) {
    return notFound();
  }

  return (
    <div>
      {/* Song Header */}
      <section className="pt-12 pb-16 ruled-page">
        <div className="container mx-auto px-4 hole-margin">
          <Button variant="outline" size="sm" asChild className="mb-8">
            <Link href="/music">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Music
            </Link>
          </Button>

          <div className="grid gap-10 md:grid-cols-3">
            {/* Artwork */}
            <div className="md:col-span-1">
              <div className="relative w-64 md:w-full max-w-xs mx-auto md:mx-0">
                <div className="relative w-full aspect-square border-2 border-ink overflow-hidden -rotate-1 bg-paper-white">
                  {song.artwork?.url ? (
                    <Image src={song.artwork.url} alt={song.artwork.altText || song.title} fill className="object-cover" priority />
                  ) : (
                    <div className="w-full h-full bg-ballpoint-light flex items-center justify-center">
                      <Music className="w-16 h-16 text-ballpoint" />
                    </div>
                  )}
                </div>
                {song.isFeatured && (
                  <div className="mt-4 text-center">
                    <span className="stamp text-stamp text-xs">Featured</span>
                  </div>
                )}
              </div>
            </div>

            {/* Song Info */}
            <div className="md:col-span-2">
              <p className="hand text-ballpoint text-xl mb-1">Track entry</p>
              <h1 className="text-4xl md:text-6xl text-ink">{song.title}</h1>
              {song.album && <p className="hand text-2xl text-ink/70 mt-1">from {song.album.title}</p>}

              {/* Metadata */}
              <div className="flex flex-wrap gap-x-6 gap-y-3 mt-6 pt-5 border-t-2 border-ink text-sm">
                {song.duration && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-ballpoint" />
                    <span className="text-ink/75">{formatDuration(song.duration)}</span>
                  </div>
                )}
                {song.releaseDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-ballpoint" />
                    <span className="text-ink/75">{formatDate(song.releaseDate)}</span>
                  </div>
                )}
                {song.bpm && <span className="text-ink/75">{song.bpm} BPM</span>}
                {song.key && <span className="text-ink/75">Key of {song.key}</span>}
                {song.genre && <span className="text-ink/75">{song.genre}</span>}
              </div>

              {song.description && (
                <p className="text-ink/70 whitespace-pre-wrap leading-relaxed mt-6 pt-5 border-t border-ink/20">
                  {song.description}
                </p>
              )}

              {song.lyrics && (
                <div className="mt-6 pt-5 border-t border-ink/20">
                  <h3 className="font-display uppercase text-xs tracking-widest text-ink/50 mb-3">Lyrics</h3>
                  <Card variant="default" className="p-5">
                    <pre className="text-ink/75 whitespace-pre-wrap text-sm font-body leading-relaxed">{song.lyrics}</pre>
                  </Card>
                </div>
              )}

              {/* Player + Actions */}
              <div className="mt-6 pt-5 border-t border-ink/20">
                <SongPlayer audioUrl={song.audioFile?.url} title={song.title} />
                {song.album && (
                  <Button variant="outline" size="lg" asChild className="mt-4">
                    <Link href={`/music/album/${song.album.slug}`}>
                      <Album className="w-5 h-5 mr-2" />
                      View Album
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Contributors */}
      {featureFlags.band && featureFlags.member_profiles && song.contributors && song.contributors.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Contributors</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {song.contributors.map((contributor: any) => (
                <Link key={contributor.id} href={`/band/${contributor.slug}`} className="group block text-center">
                  <div className="relative w-20 h-20 mx-auto mb-3 border-2 border-ink overflow-hidden rounded-full">
                    {contributor.profilePhoto?.url ? (
                      <Image
                        src={contributor.profilePhoto.url}
                        alt={contributor.profilePhoto.altText || contributor.displayName}
                        fill
                        className="object-cover grayscale-[20%] group-hover:grayscale-0 transition-all duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                        <span className="font-display text-lg text-uniform">{contributor.displayName.slice(0, 2)}</span>
                      </div>
                    )}
                  </div>
                  <h4 className="text-ink font-medium group-hover:text-stamp transition-colors">{contributor.displayName}</h4>
                  {contributor.instrument && <p className="hand text-ballpoint text-base">{contributor.instrument}</p>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Related Memories */}
      {featureFlags.memories && song.memories && song.memories.length > 0 && (
        <section className="section bg-paper">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Related Memories</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {song.memories.map((memory: any) => (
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

      {/* Related Events */}
      {featureFlags.events && song.events && song.events.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Performed At</h2>
            <Card variant="default" className="p-4 md:p-6">
              {song.events.map((event: any, i: number) => (
                <Link key={event.id} href={`/events/${event.slug}`} className="register-row group">
                  <span className="register-no">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <Calendar className="w-5 h-5 text-stamp shrink-0" />
                    <div className="min-w-0">
                      <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{event.title}</p>
                      {event.location && (
                        <p className="text-ink/45 text-xs flex items-center gap-1"><MapPin className="w-3 h-3" />{event.location}</p>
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
export default async function SongPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <SongPageContent slug={slug} />
      </main>
    </Suspense>
  );
}
