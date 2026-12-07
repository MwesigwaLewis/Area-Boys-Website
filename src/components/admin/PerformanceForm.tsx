'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, Save, Video } from 'lucide-react';
import { MediaUploadField } from '@/components/forms/MediaUploadField';
import { Button, Card, Checkbox, Input, Label, LoadingScreen, Select, SelectItem, Textarea } from '@/components/ui';
import { getYouTubeVideoId } from '@/lib/youtube';

interface PerformanceFormProps {
  performanceId?: string;
}

interface EventOption {
  id: string;
  title: string;
  startDate: string;
}

interface SelectedVideo {
  id: string;
  url: string;
  mediaType: string;
  thumbnailUrl?: string;
  altText?: string;
}

interface PerformanceFormValues {
  title: string;
  description: string;
  date: string;
  location: string;
  videoId: string;
  youtubeUrl: string;
  eventId: string;
  isPublic: boolean;
  likesEnabled: boolean;
  downloadsEnabled: boolean;
  orderIndex: number;
}

export function PerformanceForm({ performanceId }: PerformanceFormProps) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [values, setValues] = useState<PerformanceFormValues>({
    title: '',
    description: '',
    date: '',
    location: '',
    videoId: '',
    youtubeUrl: '',
    eventId: '',
    isPublic: true,
    likesEnabled: true,
    downloadsEnabled: true,
    orderIndex: 0,
  });
  const [selectedVideo, setSelectedVideo] = useState<SelectedVideo | null>(null);
  const [events, setEvents] = useState<EventOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    const loadForm = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const eventsResponse = await fetch('/api/content/events?public=false&limit=100');
        const eventsResult = await eventsResponse.json();
        if (!eventsResponse.ok || !eventsResult.success) {
          throw new Error(eventsResult.error || 'Failed to load events');
        }
        if (active) setEvents(eventsResult.data);

        if (performanceId) {
          const response = await fetch(`/api/content/performances/${encodeURIComponent(performanceId)}`);
          const result = await response.json();
          if (!response.ok || !result.success) {
            throw new Error(result.error || 'Failed to load performance');
          }
          if (!active) return;

          const performance = result.data;
          setValues({
            title: performance.title || '',
            description: performance.description || '',
            date: performance.date || '',
            location: performance.location || '',
            videoId: performance.videoId || '',
            youtubeUrl: performance.youtubeUrl || '',
            eventId: performance.eventId || '',
            isPublic: performance.isPublic,
            likesEnabled: performance.likesEnabled !== false,
            downloadsEnabled: performance.downloadsEnabled !== false,
            orderIndex: performance.orderIndex ?? 0,
          });
          setSelectedVideo(performance.video?.url ? {
            id: performance.video.id,
            url: performance.video.url,
            mediaType: performance.video.mediaType,
            thumbnailUrl: performance.video.thumbnailUrl,
            altText: performance.video.altText,
          } : null);
        }
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Failed to load performance details');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadForm();
    return () => {
      active = false;
    };
  }, [performanceId, router, session?.user?.role, status]);

  const updateValue = <K extends keyof PerformanceFormValues>(
    key: K,
    value: PerformanceFormValues[K]
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const youtubeUrl = values.youtubeUrl.trim();
    if (Boolean(values.videoId) === Boolean(youtubeUrl)) {
      setError('Choose either an uploaded video or a YouTube URL.');
      return;
    }
    if (youtubeUrl && !getYouTubeVideoId(youtubeUrl)) {
      setError('Enter a valid YouTube video URL.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch(
        performanceId
          ? `/api/content/performances/${encodeURIComponent(performanceId)}`
          : '/api/content/performances',
        {
          method: performanceId ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...values,
            videoId: values.videoId || null,
            youtubeUrl: youtubeUrl || null,
            description: values.description.trim() || null,
            date: values.date || null,
            location: values.location.trim() || null,
            eventId: values.eventId || null,
          }),
        }
      );
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to save performance');
      }

      router.push('/admin/content/performances');
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Failed to save performance');
    } finally {
      setIsSaving(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading performance editor..." />;
  }
  if (!session?.user || session.user.role !== 'ADMIN') return null;

  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-4xl">
        <Button variant="glass" size="sm" asChild className="mb-8">
          <Link href="/admin/content/performances">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Performances
          </Link>
        </Button>

        <header className="mb-8">
          <p className="hand mb-1 text-xl text-ballpoint">video archive</p>
          <h1 className="font-display text-3xl text-ink md:text-4xl">
            {performanceId ? 'Edit performance' : 'Add performance'}
          </h1>
          <p className="mt-2 text-sm text-ink/55">
            Add a presentation clip and, if relevant, link it to an event.
          </p>
        </header>

        <Card className="p-6 md:p-8">
          {error && <p role="alert" className="mb-6 border border-stamp/30 bg-stamp/5 p-3 text-sm text-stamp">{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="performance-title">Title *</Label>
              <Input
                id="performance-title"
                value={values.title}
                onChange={(event) => updateValue('title', event.target.value)}
                maxLength={200}
                required
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="performance-date">Date</Label>
                <Input
                  id="performance-date"
                  type="date"
                  value={values.date}
                  onChange={(event) => updateValue('date', event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="performance-location">Location</Label>
                <Input
                  id="performance-location"
                  value={values.location}
                  onChange={(event) => updateValue('location', event.target.value)}
                  maxLength={200}
                  placeholder="School, venue, or town"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="performance-event">Related event (optional)</Label>
              <Select
                id="performance-event"
                value={values.eventId}
                onChange={(event) => updateValue('eventId', event.target.value)}
              >
                <SelectItem value="">No related event</SelectItem>
                {events.map((event) => (
                  <SelectItem key={event.id} value={event.id}>
                    {event.title}
                  </SelectItem>
                ))}
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="performance-description">Description</Label>
              <Textarea
                id="performance-description"
                value={values.description}
                onChange={(event) => updateValue('description', event.target.value)}
                maxLength={2000}
                rows={4}
              />
            </div>

            <MediaUploadField
              label="Performance video"
              value={values.videoId}
              previewUrl={selectedVideo?.url}
              mediaType={selectedVideo?.mediaType}
              accept="video/mp4,video/webm"
              kind="video"
              helpText="Upload an MP4 or WebM clip, or use the YouTube URL field below."
              onChange={(id, url, mediaType) => {
                updateValue('videoId', id);
                if (id) updateValue('youtubeUrl', '');
                setSelectedVideo(id && url ? { id, url, mediaType: mediaType || 'VIDEO' } : null);
              }}
            />

            <div className="space-y-2">
              <Label htmlFor="performance-youtube-url">Or use a YouTube video URL</Label>
              <Input
                id="performance-youtube-url"
                type="url"
                value={values.youtubeUrl}
                onChange={(event) => {
                  const youtubeUrl = event.currentTarget.value;
                  updateValue('youtubeUrl', youtubeUrl);
                  if (youtubeUrl.trim()) {
                    updateValue('videoId', '');
                    setSelectedVideo(null);
                  }
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                aria-describedby="performance-youtube-help"
              />
              <p id="performance-youtube-help" className="text-xs text-ink/45">
                Paste a YouTube watch, share, embed, or Shorts link.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <Checkbox
                id="performance-public"
                checked={values.isPublic}
                onChange={(event) => updateValue('isPublic', event.target.checked)}
              />
              <Label htmlFor="performance-public">Publish on the public Performances page</Label>
            </div>

            <div className="space-y-3 border-t border-ink/15 pt-5">
              <p className="text-sm font-medium text-ink">Public interactions</p>
              <label className="flex items-center gap-3 text-sm text-ink">
                <Checkbox
                  id="performance-likes-enabled"
                  checked={values.likesEnabled}
                  onChange={(event) => updateValue('likesEnabled', event.target.checked)}
                />
                Allow visitors to like this performance
              </label>
              <label className="flex items-center gap-3 text-sm text-ink">
                <Checkbox
                  id="performance-downloads-enabled"
                  checked={values.downloadsEnabled}
                  onChange={(event) => updateValue('downloadsEnabled', event.target.checked)}
                />
                Allow downloads and show the download count for uploaded video
              </label>
              {values.youtubeUrl.trim() && (
                <p className="text-xs text-ink/45">
                  YouTube videos can be liked, but cannot be downloaded from this site.
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Button
                type="submit"
                disabled={
                  isSaving ||
                  !values.title.trim() ||
                  Boolean(values.videoId) === Boolean(values.youtubeUrl.trim())
                }
              >
                <Save className="mr-2 h-4 w-4" />
                {isSaving ? 'Saving...' : performanceId ? 'Save changes' : 'Publish performance'}
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/admin/content/performances">Cancel</Link>
              </Button>
            </div>
          </form>

          {!values.videoId && !values.youtubeUrl.trim() && (
            <p className="mt-6 flex items-center gap-2 text-xs text-ink/45">
              <Video className="h-4 w-4" />
              An uploaded clip or YouTube URL is required for a performance entry.
            </p>
          )}
        </Card>
      </div>
    </main>
  );
}
