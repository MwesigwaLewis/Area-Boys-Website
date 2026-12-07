'use client';

import { Download, Heart } from 'lucide-react';
import { useEffect, useState } from 'react';
import { z } from 'zod';

type ContentType = 'memory' | 'performance';

interface MediaEngagementBarProps {
  contentType: ContentType;
  contentId: string;
  contentLabel: string;
  likesEnabled: boolean;
  downloadsEnabled: boolean;
  downloadMediaId?: string | null;
  className?: string;
}

interface EngagementStats {
  likes: number | null;
  downloads: number | null;
  liked: boolean;
}

const engagementResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    likes: z.number().nullable(),
    downloads: z.number().nullable(),
    liked: z.boolean(),
  }).optional(),
  error: z.string().optional(),
});
const likeResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({ likes: z.number(), liked: z.boolean() }).optional(),
  error: z.string().optional(),
});

export function MediaEngagementBar({
  contentType,
  contentId,
  contentLabel,
  likesEnabled,
  downloadsEnabled,
  downloadMediaId,
  className = '',
}: MediaEngagementBarProps) {
  const [stats, setStats] = useState<EngagementStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingLike, setIsSavingLike] = useState(false);
  const [error, setError] = useState('');
  const endpoint = `/api/media-interactions/${contentType}/${encodeURIComponent(contentId)}`;

  useEffect(() => {
    if (!likesEnabled && !(downloadsEnabled && downloadMediaId)) {
      setIsLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await fetch(endpoint, { cache: 'no-store' });
        const parsed = engagementResponseSchema.safeParse(await response.json());
        if (!response.ok || !parsed.success || !parsed.data.success || !parsed.data.data) {
          const result = parsed.success ? parsed.data : null;
          throw new Error(result?.error || 'Unable to load media activity.');
        }
        if (active) setStats(parsed.data.data);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Unable to load media activity.');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [downloadMediaId, downloadsEnabled, endpoint, likesEnabled]);

  const handleLike = async () => {
    if (!stats || isSavingLike) return;
    setIsSavingLike(true);
    setError('');
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ liked: !stats.liked }),
      });
      const parsed = likeResponseSchema.safeParse(await response.json());
      if (!response.ok || !parsed.success || !parsed.data.success || !parsed.data.data) {
        const result = parsed.success ? parsed.data : null;
        throw new Error(result?.error || 'Unable to update your like.');
      }
      const likeData = parsed.data.data;
      setStats((current) => current
        ? { ...current, likes: likeData.likes, liked: likeData.liked }
        : { likes: likeData.likes, downloads: null, liked: likeData.liked });
    } catch (likeError) {
      setError(likeError instanceof Error ? likeError.message : 'Unable to update your like.');
    } finally {
      setIsSavingLike(false);
    }
  };

  if (!likesEnabled && !(downloadsEnabled && downloadMediaId)) return null;

  const downloadHref = downloadMediaId
    ? `/api/media/${encodeURIComponent(downloadMediaId)}/download?contentType=${contentType}&contentId=${encodeURIComponent(contentId)}`
    : undefined;

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 text-sm ${className}`}>
      {likesEnabled && (
        <button
          type="button"
          onClick={() => void handleLike()}
          disabled={isLoading || isSavingLike || !stats}
          aria-label={`${stats?.liked ? 'Unlike' : 'Like'} this ${contentLabel}; ${stats?.likes ?? 0} likes`}
          aria-pressed={stats?.liked === true}
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-ballpoint transition hover:bg-ballpoint-light disabled:cursor-wait disabled:opacity-60"
        >
          <Heart
            aria-hidden="true"
            className={`h-4 w-4 ${stats?.liked ? 'fill-current text-stamp' : ''}`}
          />
          <span className="tabular-nums">{isLoading ? '…' : stats?.likes ?? 0}</span>
        </button>
      )}
      {downloadsEnabled && downloadMediaId && downloadHref && (
        <a
          href={downloadHref}
          download
          className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-ballpoint transition hover:bg-ballpoint-light"
          aria-label={`Download this ${contentLabel}; ${stats?.downloads ?? 0} downloads`}
        >
          <Download aria-hidden="true" className="h-4 w-4" />
          <span className="tabular-nums">{isLoading ? '…' : stats?.downloads ?? 0}</span>
        </a>
      )}
      {error && <span role="alert" className="text-xs text-stamp">{error}</span>}
    </div>
  );
}
