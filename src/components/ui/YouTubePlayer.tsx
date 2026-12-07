'use client';

import { useRef } from 'react';
import { pauseOtherVideoPlayers } from './video-playback';

interface YouTubePlayerProps {
  videoId: string;
  title: string;
}

export function YouTubePlayer({ videoId, title }: YouTubePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const pauseOtherPlayers = () => pauseOtherVideoPlayers(iframeRef.current);
  const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?controls=1&rel=0&playsinline=1&enablejsapi=1`;

  return (
    <div
      className="h-full w-full overflow-hidden bg-black"
      onPointerDownCapture={pauseOtherPlayers}
      onFocusCapture={pauseOtherPlayers}
    >
      <iframe
        ref={iframeRef}
        src={embedUrl}
        title={title}
        loading="lazy"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        data-youtube-player
        className="h-full w-full border-0"
      />
    </div>
  );
}
