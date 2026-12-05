'use client';

import { useEffect, useRef, useState } from 'react';
import { PlayCircle, PauseCircle, Volume2, VolumeX } from 'lucide-react';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export default function SongPlayer({ audioUrl, title }: { audioUrl?: string | null; title: string }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onTime = () => setCurrentTime(audio.currentTime);
    const onLoaded = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    audio.addEventListener('timeupdate', onTime);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('timeupdate', onTime);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => setIsPlaying(false));
    }
    setIsPlaying(!isPlaying);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const audio = audioRef.current;
    if (!audio) return;
    const time = Number(e.target.value);
    audio.currentTime = time;
    setCurrentTime(time);
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  if (!audioUrl) {
    return <p className="text-ink/40 text-xs">No audio file uploaded for this track yet.</p>;
  }

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex items-center gap-4 max-w-sm border-2 border-ink bg-paper-white px-4 py-3">
      <button
        onClick={togglePlay}
        className="shrink-0 text-ink hover:text-stamp transition-colors"
        aria-label={isPlaying ? `Pause ${title}` : `Play ${title}`}
      >
        {isPlaying ? <PauseCircle className="w-9 h-9" /> : <PlayCircle className="w-9 h-9" />}
      </button>

      <div className="flex-1 min-w-0">
        <input
          type="range"
          min={0}
          max={duration || 0}
          value={currentTime}
          onChange={handleSeek}
          className="w-full h-1 accent-stamp cursor-pointer"
          style={{
            background: `linear-gradient(to right, var(--stamp) ${progressPct}%, var(--ink-faint) ${progressPct}%)`,
            height: '3px',
            borderRadius: '2px',
            appearance: 'none',
          }}
          aria-label="Seek"
        />
        <div className="flex justify-between mt-1.5">
          <span className="text-ink/50 text-xs font-body">{formatTime(currentTime)}</span>
          <span className="text-ink/50 text-xs font-body">{formatTime(duration)}</span>
        </div>
      </div>

      <button
        onClick={toggleMute}
        className="shrink-0 text-ink/50 hover:text-ballpoint transition-colors"
        aria-label={isMuted ? 'Unmute' : 'Mute'}
      >
        {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
      </button>

      <audio ref={audioRef} src={audioUrl} preload="metadata" />
    </div>
  );
}
