'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Plus, Save, Trash2 } from 'lucide-react';
import { z } from 'zod';
import { MediaUploadField } from '@/components/forms/MediaUploadField';
import {
  Button,
  Card,
  Checkbox,
  Input,
  Label,
  LoadingIndicator,
  Textarea,
} from '@/components/ui';

const storySectionsSchema = z.array(z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  isActive: z.boolean(),
  orderIndex: z.number(),
  timelineEntries: z.array(z.object({
    id: z.string(),
    storyId: z.string(),
    date: z.string().optional(),
    title: z.string(),
    description: z.string(),
    location: z.string().nullable().optional(),
    isActive: z.boolean(),
    orderIndex: z.number(),
    photographId: z.string().nullable().optional(),
    photograph: z.object({
      url: z.string(),
      mediaType: z.string().optional(),
      mimeType: z.string().optional(),
      altText: z.string().optional(),
    }).passthrough().nullable().optional(),
  }).passthrough()),
}).passthrough());

type StorySectionData = z.infer<typeof storySectionsSchema>[number];
type TimelineEntryData = StorySectionData['timelineEntries'][number];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

async function sendJson(
  url: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: Record<string, unknown>
): Promise<void> {
  const response = await fetch(url, {
    method,
    ...(body ? {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    } : {}),
  });
  const payload: unknown = await response.json();
  const result = asRecord(payload);
  if (!response.ok || result?.success !== true) {
    throw new Error(typeof result?.error === 'string' ? result.error : 'The request failed.');
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function StoryEditor() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [sections, setSections] = useState<StorySectionData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingSection, setIsCreatingSection] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSections = useCallback(async () => {
    const response = await fetch('/api/story', { cache: 'no-store' });
    const payload: unknown = await response.json();
    const result = asRecord(payload);
    if (!response.ok || result?.success !== true) {
      throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to load the story.');
    }

    const parsedSections = storySectionsSchema.safeParse(result.data);
    if (!parsedSections.success) throw new Error('The story data returned by the server is invalid.');
    setSections(parsedSections.data);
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
    setIsLoading(true);
    setError(null);
    loadSections()
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadSections, router, session?.user?.role, status]);

  const createSection = async () => {
    setIsCreatingSection(true);
    setError(null);
    setNotice(null);
    try {
      await sendJson('/api/story', 'POST', {
        title: 'Our Story',
        description: '',
        isActive: true,
        orderIndex: sections.length,
      });
      await loadSections();
      setNotice('Story section created.');
    } catch (createError) {
      setError(errorMessage(createError));
    } finally {
      setIsCreatingSection(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <div className="p-8"><LoadingIndicator message="Loading story editor..." /></div>;
  }

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="hand text-ballpoint text-xl mb-1">the band&apos;s history</p>
            <h1 className="text-3xl md:text-4xl font-display text-ink">Story editor</h1>
            <p className="text-ink/55 mt-2">
              Publish multiple story sections if needed. Timeline entries are optional for each section.
            </p>
          </div>
          <Button type="button" onClick={createSection} disabled={isCreatingSection}>
            <Plus className="w-4 h-4 mr-2" />
            {isCreatingSection ? 'Creating...' : 'Add story section'}
          </Button>
        </div>

        {error && (
          <p role="alert" className="mb-5 p-3 border border-stamp/30 bg-stamp/5 text-stamp text-sm">
            {error}
          </p>
        )}
        {notice && <p role="status" className="mb-5 text-ballpoint text-sm">{notice}</p>}

        {sections.length === 0 ? (
          <Card variant="default" className="p-8 text-center">
            <h2 className="text-xl text-ink mb-2">No story section yet</h2>
            <p className="text-ink/55 mb-5">Create a public story heading and introduction. Add timeline entries only if they are useful.</p>
            <Button type="button" onClick={createSection} disabled={isCreatingSection}>
              <Plus className="w-4 h-4 mr-2" /> Create story section
            </Button>
          </Card>
        ) : (
          <div className="space-y-8">
            {sections.map((section) => (
              <StorySectionEditor
                key={section.id}
                section={section}
                onChanged={async () => {
                  await loadSections();
                  setNotice('Story saved.');
                  setError(null);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StorySectionEditor({
  section,
  onChanged,
}: {
  section: StorySectionData;
  onChanged: () => Promise<void>;
}) {
  const [title, setTitle] = useState(section.title);
  const [description, setDescription] = useState(section.description || '');
  const [isActive, setIsActive] = useState(section.isActive);
  const [orderIndex, setOrderIndex] = useState(section.orderIndex);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTitle(section.title);
    setDescription(section.description || '');
    setIsActive(section.isActive);
    setOrderIndex(section.orderIndex);
  }, [section]);

  const saveSection = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await sendJson(`/api/story/${encodeURIComponent(section.id)}`, 'PATCH', {
        title,
        description,
        isActive,
        orderIndex,
      });
      await onChanged();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteSection = async () => {
    if (!window.confirm(`Delete "${section.title}" and all of its timeline entries? This cannot be undone.`)) return;
    setIsDeleting(true);
    setError(null);
    try {
      await sendJson(`/api/story/${encodeURIComponent(section.id)}`, 'DELETE');
      await onChanged();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card variant="default" className="p-5 md:p-7">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-display text-ink">Story section</h2>
          <p className="text-xs text-ink/45 mt-1">
            Published sections appear together on the public Story page in display order.
            Timeline entries are optional; inactive sections and entries are hidden from visitors.
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink shrink-0">
          <Checkbox checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          Published
        </label>
      </div>

      {error && <p role="alert" className="mb-4 text-stamp text-sm">{error}</p>}

      <div className="grid gap-5 md:grid-cols-[1fr_150px]">
        <div className="space-y-2">
          <Label htmlFor={`story-title-${section.id}`}>Heading</Label>
          <Input
            id={`story-title-${section.id}`}
            value={title}
            maxLength={200}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`story-order-${section.id}`}>Display order</Label>
          <Input
            id={`story-order-${section.id}`}
            type="number"
            min={0}
            step={1}
            value={orderIndex}
            onChange={(event) => setOrderIndex(Math.max(0, Number(event.target.value) || 0))}
          />
        </div>
      </div>
      <div className="space-y-2 mt-5">
        <Label htmlFor={`story-description-${section.id}`}>Content</Label>
        <Textarea
          id={`story-description-${section.id}`}
          value={description}
          maxLength={2000}
          rows={4}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-3 mt-5">
        <Button type="button" onClick={saveSection} disabled={isSaving || isDeleting}>
          <Save className="w-4 h-4 mr-2" /> {isSaving ? 'Saving...' : 'Save section'}
        </Button>
        <Button type="button" variant="glass" onClick={deleteSection} disabled={isSaving || isDeleting}>
          <Trash2 className="w-4 h-4 mr-2" /> {isDeleting ? 'Deleting...' : 'Delete section'}
        </Button>
      </div>

      <div className="border-t border-ink/15 mt-8 pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h3 className="text-lg font-display text-ink">Timeline (optional)</h3>
            <p className="text-xs text-ink/45 mt-1">{section.timelineEntries.length} entries</p>
          </div>
          {!showNewEntry && (
            <Button type="button" variant="glass" size="sm" onClick={() => setShowNewEntry(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add timeline entry
            </Button>
          )}
        </div>

        {showNewEntry && (
          <TimelineEntryEditor
            storyId={section.id}
            onSaved={async () => {
              await onChanged();
              setShowNewEntry(false);
            }}
            onCancel={() => setShowNewEntry(false)}
          />
        )}

        {section.timelineEntries.length === 0 && !showNewEntry ? (
          <p className="text-sm text-ink/50 py-4">This section has no timeline entries.</p>
        ) : (
          <div className="space-y-4">
            {section.timelineEntries.map((entry) => (
              <TimelineEntryEditor
                key={entry.id}
                storyId={section.id}
                entry={entry}
                onSaved={onChanged}
              />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

function TimelineEntryEditor({
  storyId,
  entry,
  onSaved,
  onCancel,
}: {
  storyId: string;
  entry?: TimelineEntryData;
  onSaved: () => Promise<void>;
  onCancel?: () => void;
}) {
  const [date, setDate] = useState(entry?.date?.slice(0, 10) || '');
  const [title, setTitle] = useState(entry?.title || '');
  const [description, setDescription] = useState(entry?.description || '');
  const [location, setLocation] = useState(entry?.location || '');
  const [isActive, setIsActive] = useState(entry?.isActive ?? true);
  const [orderIndex, setOrderIndex] = useState(entry?.orderIndex ?? 0);
  const [photographId, setPhotographId] = useState(entry?.photographId || '');
  const [photoUrl, setPhotoUrl] = useState(entry?.photograph?.url || '');
  const [photoType, setPhotoType] = useState(entry?.photograph?.mimeType || entry?.photograph?.mediaType || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDate(entry?.date?.slice(0, 10) || '');
    setTitle(entry?.title || '');
    setDescription(entry?.description || '');
    setLocation(entry?.location || '');
    setIsActive(entry?.isActive ?? true);
    setOrderIndex(entry?.orderIndex ?? 0);
    setPhotographId(entry?.photographId || '');
    setPhotoUrl(entry?.photograph?.url || '');
    setPhotoType(entry?.photograph?.mimeType || entry?.photograph?.mediaType || '');
  }, [entry]);

  const saveEntry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    const payload = {
      date,
      title,
      description,
      location,
      isActive,
      orderIndex,
      photographId: photographId || undefined,
    };

    try {
      if (entry) {
        await sendJson(`/api/story/timeline/${encodeURIComponent(entry.id)}`, 'PATCH', {
          ...payload,
          photographId: photographId || null,
        });
      } else {
        await sendJson(`/api/story/${encodeURIComponent(storyId)}/timeline`, 'POST', payload);
      }
      await onSaved();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteEntry = async () => {
    if (!entry || !window.confirm(`Delete "${entry.title}" from the timeline? This cannot be undone.`)) return;
    setIsDeleting(true);
    setError(null);
    try {
      await sendJson(`/api/story/timeline/${encodeURIComponent(entry.id)}`, 'DELETE');
      await onSaved();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <form onSubmit={saveEntry} className="border border-ink/15 bg-paper/50 p-4 md:p-5 space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h4 className="font-display text-ink">{entry ? 'Edit timeline entry' : 'New timeline entry'}</h4>
        <label className="flex items-center gap-2 text-xs text-ink/70 shrink-0">
          <Checkbox checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          Published
        </label>
      </div>
      {error && <p role="alert" className="text-stamp text-sm">{error}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor={`entry-date-${entry?.id || storyId}`}>Date</Label>
          <Input
            id={`entry-date-${entry?.id || storyId}`}
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`entry-location-${entry?.id || storyId}`}>Location</Label>
          <Input
            id={`entry-location-${entry?.id || storyId}`}
            value={location}
            maxLength={200}
            onChange={(event) => setLocation(event.target.value)}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor={`entry-title-${entry?.id || storyId}`}>Title</Label>
        <Input
          id={`entry-title-${entry?.id || storyId}`}
          value={title}
          maxLength={200}
          onChange={(event) => setTitle(event.target.value)}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`entry-description-${entry?.id || storyId}`}>Description</Label>
        <Textarea
          id={`entry-description-${entry?.id || storyId}`}
          value={description}
          maxLength={5000}
          rows={4}
          onChange={(event) => setDescription(event.target.value)}
          required
        />
      </div>
      <MediaUploadField
        label="Timeline photograph"
        value={photographId}
        previewUrl={photoUrl || undefined}
        mediaType={photoType || undefined}
        accept="image/*"
        kind="image"
        onChange={(mediaId, mediaUrl, mediaType) => {
          setPhotographId(mediaId);
          setPhotoUrl(mediaUrl || '');
          setPhotoType(mediaType || '');
        }}
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isSaving || isDeleting}>
          <Save className="w-4 h-4 mr-2" /> {isSaving ? 'Saving...' : 'Save entry'}
        </Button>
        {onCancel && (
          <Button type="button" variant="glass" onClick={onCancel} disabled={isSaving}>
            Cancel
          </Button>
        )}
        {entry && (
          <Button type="button" variant="glass" onClick={deleteEntry} disabled={isSaving || isDeleting}>
            <Trash2 className="w-4 h-4 mr-2" /> {isDeleting ? 'Deleting...' : 'Delete entry'}
          </Button>
        )}
      </div>
    </form>
  );
}
