'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Calendar, Edit, Eye, EyeOff, MapPin, Plus, Trash2, Video } from 'lucide-react';
import { Button, Card, LoadingScreen, MediaPreview, YouTubePlayer } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { getYouTubeVideoId } from '@/lib/youtube';

interface PerformanceRow {
  id: string;
  title: string;
  description?: string | null;
  date?: string | null;
  location?: string | null;
  youtubeUrl?: string | null;
  isPublic: boolean;
  video?: { url: string; mediaType?: string; mimeType?: string; thumbnailUrl?: string | null } | null;
  event?: { title: string } | null;
}

export default function AdminPerformancesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [performances, setPerformances] = useState<PerformanceRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPerformances = useCallback(async () => {
    setError(null);
    const response = await fetch('/api/content/performances');
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Failed to load performances');
    }
    setPerformances(result.data);
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/admin/login');
      return;
    }
    if (status !== 'authenticated') return;
    if (session?.user?.role !== 'ADMIN') {
      router.replace('/member/dashboard');
      return;
    }

    let active = true;
    const load = async () => {
      setIsLoading(true);
      try {
        await fetchPerformances();
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Failed to load performances');
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void load();

    return () => {
      active = false;
    };
  }, [fetchPerformances, router, session?.user?.role, status]);

  const handleTogglePublic = async (performance: PerformanceRow) => {
    try {
      const response = await fetch(`/api/content/performances/${encodeURIComponent(performance.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !performance.isPublic }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || 'Failed to update visibility');
      await fetchPerformances();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to update visibility');
    }
  };

  const handleDelete = async (performance: PerformanceRow) => {
    if (!confirm(`Delete "${performance.title}" from the Performances page? Any uploaded video will remain in the Media Library.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/content/performances/${encodeURIComponent(performance.id)}`, {
        method: 'DELETE',
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || 'Failed to delete performance');
      await fetchPerformances();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Failed to delete performance');
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading performances..." />;
  }
  if (!session?.user || session.user.role !== 'ADMIN') return null;

  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="hand mb-1 text-xl text-ballpoint">video archive</p>
            <h1 className="font-display text-3xl text-ink md:text-4xl">Performances</h1>
            <p className="mt-2 text-sm text-ink/55">Manage video clips shown on the public site.</p>
          </div>
          <Button asChild>
            <Link href="/admin/content/performances/add">
              <Plus className="mr-2 h-4 w-4" />
              Add performance
            </Link>
          </Button>
        </header>

        {error && <Card className="mb-6 border border-stamp/30 bg-stamp/5 p-4 text-sm text-stamp" role="alert">{error}</Card>}

        {performances.length ? (
          <div className="grid gap-5 md:grid-cols-2">
            {performances.map((performance) => {
              const youtubeVideoId = getYouTubeVideoId(performance.youtubeUrl);
              return (
                <Card key={performance.id} className="overflow-hidden">
                  <div className="relative aspect-video bg-ink">
                    {performance.video?.url ? (
                      <MediaPreview
                        media={performance.video}
                        alt={performance.title}
                        controls
                        preload="metadata"
                      />
                    ) : youtubeVideoId ? (
                      <YouTubePlayer videoId={youtubeVideoId} title={performance.title} />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Video className="h-10 w-10 text-paper-white/50" />
                      </div>
                    )}
                    <span className={`absolute left-3 top-3 border px-2 py-1 text-xs ${performance.isPublic ? 'border-uniform bg-paper-light text-uniform' : 'border-ink/30 bg-paper-light text-ink/50'}`}>
                      {performance.isPublic ? 'Published' : 'Draft'}
                    </span>
                  </div>
                  <div className="p-5">
                    <h2 className="font-display text-xl text-ink">{performance.title}</h2>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm text-ink/55">
                      {performance.date && (
                        <span className="inline-flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-ballpoint" />
                          {formatDate(performance.date)}
                        </span>
                      )}
                      {performance.location && (
                        <span className="inline-flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-ballpoint" />
                          {performance.location}
                        </span>
                      )}
                    </div>
                    {performance.event && (
                      <p className="mt-2 text-sm text-ink/50">Event: {performance.event.title}</p>
                    )}
                    {performance.description && (
                      <p className="mt-3 line-clamp-2 text-sm text-ink/60">{performance.description}</p>
                    )}
                    <div className="mt-5 flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/admin/content/performances/edit/${performance.id}`}>
                          <Edit className="mr-2 h-4 w-4" />
                          Edit
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleTogglePublic(performance)}
                        aria-label={`${performance.isPublic ? 'Unpublish' : 'Publish'} ${performance.title}`}
                      >
                        {performance.isPublic ? <EyeOff className="mr-2 h-4 w-4" /> : <Eye className="mr-2 h-4 w-4" />}
                        {performance.isPublic ? 'Unpublish' : 'Publish'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleDelete(performance)}
                        aria-label={`Delete ${performance.title}`}
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-8 text-center">
            <Video className="mx-auto mb-4 h-10 w-10 text-ballpoint" />
            <p className="mb-4 text-ink/55">No performances have been added yet.</p>
            <Button asChild>
              <Link href="/admin/content/performances/add">
                <Plus className="mr-2 h-4 w-4" />
                Add your first performance
              </Link>
            </Button>
          </Card>
        )}
      </div>
    </main>
  );
}
