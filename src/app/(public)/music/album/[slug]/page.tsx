import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { AlbumTracklist } from '@/components/sections';
import { formatDate } from '@/lib/utils';
import { ArrowLeft, Music, Clock, Calendar, Disc3 } from 'lucide-react';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Dropping the needle...</p>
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
async function AlbumPageContent({ slug }: { slug: string }) {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.music) notFound();

  const album = await db.album.findUnique({
    where: { slug },
    include: {
      artwork: true,
      songs: {
        where: { isPublic: true },
        include: {
          artwork: true,
          audioFile: true,
          ...(featureFlags.band && featureFlags.member_profiles
            ? { contributors: { orderBy: { displayName: 'asc' } } }
            : {}),
        },
        orderBy: { orderIndex: 'asc' },
      },
    },
  });

  if (!album || !album.isPublic) {
    return notFound();
  }

  const totalDuration = album.songs.reduce((sum: number, song: any) => sum + (song.duration || 0), 0);

  return (
    <div>
      {/* Album Header */}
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
                  {album.artwork?.url ? (
                    <Image src={album.artwork.url} alt={album.artwork.altText || album.title} fill className="object-cover" priority />
                  ) : (
                    <div className="w-full h-full bg-ballpoint-light flex items-center justify-center">
                      <Disc3 className="w-16 h-16 text-ballpoint" />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Album Info */}
            <div className="md:col-span-2">
              <p className="hand text-ballpoint text-xl mb-1">Album entry</p>
              <h1 className="text-4xl md:text-6xl text-ink">{album.title}</h1>

              <div className="flex flex-wrap gap-x-6 gap-y-3 mt-6 pt-5 border-t-2 border-ink text-sm">
                {album.songs.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Music className="w-4 h-4 text-ballpoint" />
                    <span className="text-ink/75">{album.songs.length} tracks</span>
                  </div>
                )}
                {totalDuration > 0 && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-ballpoint" />
                    <span className="text-ink/75">{formatDuration(totalDuration)}</span>
                  </div>
                )}
                {album.releaseDate && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-ballpoint" />
                    <span className="text-ink/75">{formatDate(album.releaseDate)}</span>
                  </div>
                )}
              </div>

              {album.description && (
                <p className="text-ink/70 whitespace-pre-wrap leading-relaxed mt-6 pt-5 border-t border-ink/20">
                  {album.description}
                </p>
              )}
            </div>
          </div>

          {/* Play Album + Track List — one shared player so the header
              button and each row stay in sync */}
          <div className="mt-16">
            <AlbumTracklist songs={album.songs} />
          </div>
        </div>
      </section>
    </div>
  );
}

// Main page component
export default async function AlbumPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <AlbumPageContent slug={slug} />
      </main>
    </Suspense>
  );
}
