'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card, Button } from '@/components/ui';
import { Music, PlayCircle, PauseCircle } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

interface Song {
  id: string;
  title: string;
  slug: string;
  duration?: number | null;
  artwork?: { url?: string; altText?: string } | null;
  audioFile?: { url?: string } | null;
  contributors?: Array<{ displayName: string }>;
}

function formatDuration(seconds?: number | null): string {
  if (!seconds) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function AlbumTracklist({ songs }: { songs: Song[] }) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const playingSong = songs.find((s) => s.id === playingId);
  const playableSongs = songs.filter((s) => s.audioFile?.url);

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

  const handlePlayAlbum = () => {
    if (playableSongs.length === 0) return;
    if (playingId && isPlaying) {
      setIsPlaying(false);
      return;
    }
    const next = playableSongs.find((s) => s.id === playingId) || playableSongs[0];
    setPlayingId(next.id);
    setIsPlaying(true);
  };

  const handleEnded = () => {
    const currentIndex = playableSongs.findIndex((s) => s.id === playingId);
    const next = playableSongs[currentIndex + 1];
    if (next) {
      setPlayingId(next.id);
      setIsPlaying(true);
    } else {
      setPlayingId(null);
      setIsPlaying(false);
    }
  };

  return (
    <>
      <Button
        variant="default"
        size="lg"
        onClick={handlePlayAlbum}
        disabled={playableSongs.length === 0}
        title={playableSongs.length === 0 ? 'No audio files uploaded for this album yet' : undefined}
      >
        {playingId && isPlaying ? <PauseCircle className="w-5 h-5 mr-2" /> : <PlayCircle className="w-5 h-5 mr-2" />}
        {playingId && isPlaying ? 'Pause' : 'Play Album'}
      </Button>

      <div className="mt-10 pt-8 border-t-2 border-ink">
        <h2 className="text-3xl text-ink mb-6">Track List</h2>
        <Card variant="default" className="p-4 md:p-6">
          {songs.map((song, index) => (
            <div key={song.id} className={`register-row ${playingId === song.id ? 'bg-stamp-light' : ''}`}>
              <span className="register-no">{String(index + 1).padStart(2, '0')}</span>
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
                <Link href={`/music/${song.slug}`} className="min-w-0 flex-1 group">
                  <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{song.title}</p>
                  {song.contributors && song.contributors.length > 0 && (
                    <p className="text-ink/45 text-xs truncate">{song.contributors.map((c) => c.displayName).join(', ')}</p>
                  )}
                </Link>
                {song.duration && <span className="text-ink/45 text-xs font-mono hidden sm:block">{formatDuration(song.duration)}</span>}
                <button
                  onClick={() => handlePlayPause(song)}
                  disabled={!song.audioFile?.url}
                  className="shrink-0 disabled:opacity-25 disabled:cursor-not-allowed"
                  aria-label={playingId === song.id && isPlaying ? 'Pause' : 'Play'}
                >
                  {playingId === song.id && isPlaying ? (
                    <PauseCircle className="w-6 h-6 text-stamp" />
                  ) : (
                    <PlayCircle className="w-6 h-6 text-ink hover:text-stamp transition-colors" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {playingSong?.audioFile?.url && (
        <audio ref={audioRef} src={playingSong.audioFile.url} onEnded={handleEnded} />
      )}
    </>
  );
}
