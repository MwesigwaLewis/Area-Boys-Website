'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card, Button } from '@/components/ui';
import { cn, formatDate, truncate } from '@/lib/utils';
import { PlayCircle, PauseCircle } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface Song {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  duration?: number | null;
  releaseDate?: Date | null;
  artwork?: { url?: string; altText?: string } | null;
  audioFile?: { url?: string } | null;
  album?: { title: string; slug: string } | null;
  isFeatured: boolean;
  isPublic: boolean;
}

interface Album {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  releaseDate?: Date | null;
  artwork?: { url?: string; altText?: string } | null;
  songs: Song[];
}

interface MusicGridProps {
  songs?: Song[];
  albums?: Album[];
  title?: string;
  subtitle?: string;
  showAlbums?: boolean;
}

export default function MusicGrid({
  songs = [],
  albums = [],
  title = 'Our Music',
  subtitle = 'Listen to our tracks',
  showAlbums = true,
}: MusicGridProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const allSongs = [...songs];
  const playingSong = allSongs.find((s) => s.id === playingId);

  useEffect(() => {
    if (!audioRef.current) return;
    if (playingId && isPlaying) {
      audioRef.current.play().catch(() => setIsPlaying(false));
    } else {
      audioRef.current.pause();
    }
  }, [playingId, isPlaying]);

  const handlePlayPause = (song: Song) => {
    if (!song.audioFile?.url) return;
    if (playingId === song.id) {
      setIsPlaying(!isPlaying);
    } else {
      setPlayingId(song.id);
      setIsPlaying(true);
    }
  };

  const formatDuration = (seconds?: number | null): string => {
    if (!seconds) return '';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (allSongs.length === 0 && albums.length === 0) {
    return (
      <section className="section bg-paper">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">{title}</h2>
          <p className="hand text-ballpoint text-xl">{subtitle}</p>
          <p className="text-ink/40 mt-8 text-sm">No music on the register yet.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-14 max-w-2xl">
          <p className="hand text-ballpoint text-xl mb-1">the same mixtape, no matter the school</p>
          <h1 className="text-4xl md:text-6xl text-ink">{title}</h1>
          <p className="text-ink/60 text-lg mt-3">{subtitle}</p>
        </div>

        {/* Albums Section */}
        {showAlbums && albums.length > 0 && (
          <div className="mb-16">
            <div className="flex items-center justify-between mb-6 pb-3 border-b-2 border-ink">
              <div>
                <h3 className="text-2xl text-ink">Albums</h3>
                <p className="hand text-ballpoint text-lg -mt-1">our collections</p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="#songs">Browse Songs</Link>
              </Button>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {albums.map((album, i) => (
                <Link key={album.id} href={`/music/album/${album.slug}`} className="group block">
                  <div
                    className={cn(
                      'relative w-full aspect-square border-2 border-ink overflow-hidden mb-3',
                      i % 2 === 0 ? '-rotate-1' : 'rotate-1',
                      'group-hover:rotate-0 transition-transform'
                    )}
                  >
                    {album.artwork?.url ? (
                      <Image
                        src={album.artwork.url}
                        alt={album.artwork.altText || album.title}
                        fill
                        className="object-cover grayscale-[15%] group-hover:grayscale-0 transition-all duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-ballpoint-light flex items-center justify-center">
                        <span className="font-display text-3xl text-ballpoint">{album.title.slice(0, 2)}</span>
                      </div>
                    )}
                  </div>
                  <h4 className="text-ink font-medium group-hover:text-stamp transition-colors">{album.title}</h4>
                  <p className="hand text-ballpoint text-base">
                    {album.releaseDate && `${formatDate(album.releaseDate, { year: 'numeric' })} — `}
                    {album.songs.length} tracks
                  </p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Songs Section — register tracklist */}
        <div id="songs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b-2 border-ink">
            <div>
              <h3 className="text-2xl text-ink">All Songs</h3>
              <p className="hand text-ballpoint text-lg -mt-1">{allSongs.length} tracks logged</p>
            </div>
          </div>

          <Card variant="default" className="p-4 md:p-6">
            {allSongs.map((song, index) => (
              <div
                key={song.id}
                className={cn('register-row', playingId === song.id && 'bg-stamp-light')}
              >
                <span className="register-no">{String(index + 1).padStart(2, '0')}</span>
                <div className="flex items-center gap-4 min-w-0 flex-1">
                  {/* Artwork */}
                  <div className="relative w-12 h-12 shrink-0 border border-ink/20 overflow-hidden">
                    {song.artwork?.url ? (
                      <Image src={song.artwork.url} alt={song.artwork.altText || song.title} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full bg-ballpoint-light flex items-center justify-center">
                        <span className="text-xs font-display text-ballpoint">{song.title.slice(0, 1)}</span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <Link href={`/music/${song.slug}`} className="min-w-0 flex-1 group">
                    <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{song.title}</p>
                    {song.album && <p className="text-ink/45 text-xs">{song.album.title}</p>}
                  </Link>

                  {/* Duration */}
                  {song.duration && (
                    <span className="text-ink/45 text-xs font-mono hidden sm:block">{formatDuration(song.duration)}</span>
                  )}

                  {/* Release Date */}
                  {song.releaseDate && (
                    <span className="hand text-ballpoint text-base hidden md:block whitespace-nowrap">
                      {formatDate(song.releaseDate, { month: 'short', year: 'numeric' })}
                    </span>
                  )}

                  {/* Play Button */}
                  <button
                    onClick={() => handlePlayPause(song)}
                    disabled={!song.audioFile?.url}
                    className="shrink-0 disabled:opacity-25 disabled:cursor-not-allowed"
                    aria-label={playingId === song.id && isPlaying ? 'Pause' : 'Play'}
                  >
                    {playingId === song.id && isPlaying ? (
                      <PauseCircle className="w-7 h-7 text-stamp" />
                    ) : (
                      <PlayCircle className="w-7 h-7 text-ink hover:text-stamp transition-colors" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </Card>
        </div>

        {/* Audio Player — only rendered once there's a real track selected,
            so the element never gets an empty src (which makes the browser
            treat it as "reload the current page as audio" and warn loudly). */}
        {playingSong?.audioFile?.url && (
          <audio
            ref={audioRef}
            src={playingSong.audioFile.url}
            onEnded={() => {
              setPlayingId(null);
              setIsPlaying(false);
            }}
          />
        )}
      </div>
    </section>
  );
}
