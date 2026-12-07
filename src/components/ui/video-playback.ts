const YOUTUBE_ORIGIN = 'https://www.youtube-nocookie.com';
const YOUTUBE_PAUSE_COMMAND = JSON.stringify({
  event: 'command',
  func: 'pauseVideo',
  args: [],
});

export function pauseOtherVideoPlayers(
  activePlayer: HTMLVideoElement | HTMLIFrameElement | null
) {
  if (typeof document === 'undefined') return;

  document.querySelectorAll('video').forEach((video) => {
    if (video !== activePlayer) video.pause();
  });

  document.querySelectorAll<HTMLIFrameElement>('iframe[data-youtube-player]').forEach((frame) => {
    if (frame !== activePlayer) {
      frame.contentWindow?.postMessage(YOUTUBE_PAUSE_COMMAND, YOUTUBE_ORIGIN);
    }
  });
}
