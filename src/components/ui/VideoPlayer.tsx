'use client';

import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/lib/utils';
import { pauseOtherVideoPlayers } from './video-playback';

interface VideoPlayerProps {
  src: string;
  poster?: string;
  alt: string;
  muted?: boolean;
  preload?: 'none' | 'metadata' | 'auto';
  controlsOnHover?: boolean;
  className?: string;
  objectPosition?: string;
}

type SeekSliderStyle = CSSProperties & { '--seek-progress': string };

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;

  return hours
    ? `${hours}:${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
    : `${minutes}:${String(remainingSeconds).padStart(2, '0')}`;
}

export function VideoPlayer({
  src,
  poster,
  alt,
  muted = false,
  preload = 'metadata',
  controlsOnHover = false,
  className,
  objectPosition,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [error, setError] = useState('');
  const seekProgress = duration > 0
    ? `${(Math.min(currentTime, duration) / duration) * 100}%`
    : '0%';
  const seekSliderStyle: SeekSliderStyle = { '--seek-progress': seekProgress };

  const updateCurrentTime = (video: HTMLVideoElement) => {
    if (Number.isFinite(video.currentTime)) setCurrentTime(video.currentTime);
  };

  const updateDuration = (video: HTMLVideoElement) => {
    if (Number.isFinite(video.duration) && video.duration > 0) {
      setDuration(video.duration);
      return;
    }

    const seekableRanges = video.seekable;
    const lastSeekableRange = seekableRanges.length - 1;
    if (lastSeekableRange >= 0) {
      const seekableEnd = seekableRanges.end(lastSeekableRange);
      setDuration(Number.isFinite(seekableEnd) && seekableEnd > 0 ? seekableEnd : 0);
      return;
    }

    setDuration(0);
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === playerRef.current);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      setError('');
      try {
        await video.play();
      } catch {
        setError('Unable to play this video. Please try again.');
      }
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.muted || volume === 0) {
      const nextVolume = volume === 0 ? 0.65 : volume;
      video.volume = nextVolume;
      video.muted = false;
      setVolume(nextVolume);
      setIsMuted(false);
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (nextVolume: number) => {
    const video = videoRef.current;
    if (!video) return;

    video.volume = nextVolume;
    video.muted = nextVolume === 0;
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
  };

  const toggleFullscreen = async () => {
    const player = playerRef.current;
    if (!player) return;

    try {
      if (document.fullscreenElement === player) {
        await document.exitFullscreen();
      } else {
        await player.requestFullscreen();
      }
    } catch {
      setError('Fullscreen is not available in this browser.');
    }
  };

  return (
    <div
      ref={playerRef}
      className={cn(
        'relative h-full w-full overflow-hidden bg-black text-white',
        className,
        controlsOnHover && 'video-player-hover-controls'
      )}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        controls={false}
        muted={isMuted}
        playsInline
        preload={preload}
        aria-label={alt}
        onClick={() => void togglePlayback()}
        onPlay={(event) => pauseOtherVideoPlayers(event.currentTarget)}
        onPause={(event) => {
          setIsPlaying(false);
          updateCurrentTime(event.currentTarget);
        }}
        onPlaying={() => setIsPlaying(true)}
        onEnded={() => setIsPlaying(false)}
        onTimeUpdate={(event) => {
          updateCurrentTime(event.currentTarget);
          updateDuration(event.currentTarget);
        }}
        onSeeking={(event) => updateCurrentTime(event.currentTarget)}
        onSeeked={(event) => updateCurrentTime(event.currentTarget)}
        onProgress={(event) => updateDuration(event.currentTarget)}
        onCanPlay={(event) => updateDuration(event.currentTarget)}
        onLoadedMetadata={(event) => updateDuration(event.currentTarget)}
        onDurationChange={(event) => updateDuration(event.currentTarget)}
        onEmptied={() => {
          setCurrentTime(0);
          setDuration(0);
        }}
        onError={() => setError('This video could not be loaded.')}
        className="h-full w-full object-contain"
        style={objectPosition ? { objectPosition } : undefined}
      />

      {!isPlaying && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            void togglePlayback();
          }}
          aria-label={`Play ${alt}`}
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-black/65 text-white shadow-lg transition hover:scale-105 hover:bg-ballpoint focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Play className="ml-1 h-7 w-7 fill-current" />
        </button>
      )}

      <div
        className={cn(
          'video-player-controls absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-gradient-to-t from-black/95 via-black/75 to-transparent pb-3 pt-8',
          controlsOnHover && 'video-player-controls-on-hover'
        )}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="video-seek-control" style={seekSliderStyle}>
          <div className="video-seek-track" aria-hidden="true" />
          <input
            type="range"
            min={0}
            max={duration || 1}
            step="any"
            value={duration ? Math.min(currentTime, duration) : 0}
            disabled={!duration}
            onChange={(event) => {
              const nextTime = Number(event.currentTarget.value);
              if (videoRef.current) videoRef.current.currentTime = nextTime;
              setCurrentTime(nextTime);
            }}
            aria-label="Seek video"
            className="video-seek-slider block h-5 w-full min-w-0"
          />
        </div>

        <div
          className={cn(
            'flex w-full min-w-0 items-center gap-2 px-3 sm:gap-3 sm:px-4',
            controlsOnHover && 'gap-1 px-2'
          )}
        >
          <button
            type="button"
            onClick={() => void togglePlayback()}
            aria-label={isPlaying ? 'Pause video' : 'Play video'}
            className={cn(
              'shrink-0 rounded p-1.5 transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white',
              controlsOnHover && 'p-1'
            )}
          >
            {isPlaying
              ? <Pause className={cn('h-5 w-5', controlsOnHover && 'h-4 w-4')} />
              : <Play className={cn('h-5 w-5 fill-current', controlsOnHover && 'h-4 w-4')} />}
          </button>

          <span
            className={cn(
              'shrink-0 text-[11px] tabular-nums sm:text-xs',
              controlsOnHover && 'whitespace-nowrap text-[10px] sm:text-[10px]'
            )}
            title={`${formatTime(currentTime)} / ${duration ? formatTime(duration) : '--:--'}`}
          >
            {formatTime(currentTime)} / {duration ? formatTime(duration) : '--:--'}
          </span>

          <div className="flex-1" />

          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted || volume === 0 ? 'Unmute video' : 'Mute video'}
            className={cn(
              'shrink-0 rounded p-1.5 transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white',
              controlsOnHover && 'p-1'
            )}
          >
            {isMuted || volume === 0
              ? <VolumeX className={cn('h-5 w-5', controlsOnHover && 'h-4 w-4')} />
              : <Volume2 className={cn('h-5 w-5', controlsOnHover && 'h-4 w-4')} />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(event) => handleVolumeChange(Number(event.currentTarget.value))}
            aria-label="Video volume"
            className={cn(
              'video-volume-slider hidden sm:block',
              controlsOnHover && 'video-volume-slider-compact'
            )}
          />

          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className={cn(
              'shrink-0 rounded p-1.5 transition hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white',
              controlsOnHover && 'p-1'
            )}
          >
            {isFullscreen
              ? <Minimize className={cn('h-5 w-5', controlsOnHover && 'h-4 w-4')} />
              : <Maximize className={cn('h-5 w-5', controlsOnHover && 'h-4 w-4')} />}
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="absolute left-3 right-3 top-3 rounded bg-black/75 px-3 py-2 text-center text-sm text-white"
        >
          {error}
        </p>
      )}
    </div>
  );
}
