'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save } from 'lucide-react';
import { Button, Card, Checkbox, Input, Label, LoadingIndicator, Select, SelectItem, Textarea } from '@/components/ui';
import { MediaUploadField } from '@/components/forms/MediaUploadField';
import { ImagePositionPicker } from '@/components/forms/ImagePositionPicker';

type ContentKind = 'songs' | 'albums' | 'memories' | 'events' | 'updates';
type FieldKind = 'text' | 'textarea' | 'date' | 'time' | 'number' | 'checkbox' | 'select' | 'media' | 'ids';
type FieldValue = string | boolean;

interface EditorField {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  defaultValue?: boolean;
  options?: { value: string; label: string }[];
  relation?: string;
  accept?: string;
  mediaKind?: 'image' | 'audio' | 'video' | 'file' | 'media';
}

const EDITOR_FIELDS: Record<ContentKind, EditorField[]> = {
  songs: [
    { name: 'title', label: 'Title', kind: 'text', required: true },
    { name: 'description', label: 'Description', kind: 'textarea' },
    { name: 'lyrics', label: 'Lyrics', kind: 'textarea' },
    { name: 'releaseDate', label: 'Release Date', kind: 'date' },
    { name: 'duration', label: 'Duration (seconds)', kind: 'number' },
    { name: 'bpm', label: 'BPM', kind: 'number' },
    { name: 'key', label: 'Key', kind: 'text' },
    { name: 'genre', label: 'Genre', kind: 'text' },
    { name: 'albumId', label: 'Album ID', kind: 'text', relation: 'album' },
    { name: 'artworkId', label: 'Artwork', kind: 'media', relation: 'artwork', accept: 'image/*', mediaKind: 'image' },
    { name: 'audioFileId', label: 'Audio file', kind: 'media', relation: 'audioFile', accept: 'audio/*', mediaKind: 'audio' },
    { name: 'isFeatured', label: 'Featured', kind: 'checkbox' },
    { name: 'isPublic', label: 'Public', kind: 'checkbox' },
  ],
  albums: [
    { name: 'title', label: 'Title', kind: 'text', required: true },
    { name: 'description', label: 'Description', kind: 'textarea' },
    { name: 'releaseDate', label: 'Release Date', kind: 'date' },
    { name: 'artworkId', label: 'Artwork', kind: 'media', relation: 'artwork', accept: 'image/*', mediaKind: 'image' },
    { name: 'isPublic', label: 'Public', kind: 'checkbox' },
  ],
  memories: [
    { name: 'title', label: 'Title', kind: 'text', required: true },
    { name: 'caption', label: 'Caption', kind: 'text' },
    { name: 'description', label: 'Description', kind: 'textarea' },
    { name: 'date', label: 'Date', kind: 'date' },
    { name: 'location', label: 'Location', kind: 'text' },
    { name: 'mainImageId', label: 'Main photo or video', kind: 'media', relation: 'mainImage', accept: 'image/*,video/mp4,video/webm', mediaKind: 'media' },
    { name: 'memberIds', label: 'Member IDs (comma separated)', kind: 'ids', relation: 'members' },
    { name: 'songIds', label: 'Song IDs (comma separated)', kind: 'ids', relation: 'songs' },
    { name: 'likesEnabled', label: 'Allow visitors to like this memory', kind: 'checkbox', defaultValue: true },
    { name: 'downloadsEnabled', label: 'Allow downloads and show download count', kind: 'checkbox', defaultValue: true },
    { name: 'isFeatured', label: 'Featured', kind: 'checkbox' },
    { name: 'isPublic', label: 'Public', kind: 'checkbox' },
  ],
  events: [
    { name: 'title', label: 'Title', kind: 'text', required: true },
    { name: 'description', label: 'Description', kind: 'textarea' },
    { name: 'startDate', label: 'Start Date', kind: 'date', required: true },
    { name: 'endDate', label: 'End Date', kind: 'date' },
    { name: 'startTime', label: 'Start Time', kind: 'time' },
    { name: 'endTime', label: 'End Time', kind: 'time' },
    { name: 'location', label: 'Location', kind: 'text' },
    { name: 'venue', label: 'Venue', kind: 'text' },
    { name: 'address', label: 'Address', kind: 'textarea' },
    { name: 'status', label: 'Status', kind: 'select', options: [
      { value: 'UPCOMING', label: 'Upcoming' },
      { value: 'PAST', label: 'Past' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ] },
    { name: 'mainImageId', label: 'Event image', kind: 'media', relation: 'mainImage', accept: 'image/*', mediaKind: 'image' },
    { name: 'memberIds', label: 'Member IDs (comma separated)', kind: 'ids', relation: 'members' },
    { name: 'songIds', label: 'Song IDs (comma separated)', kind: 'ids', relation: 'songs' },
    { name: 'isFeatured', label: 'Featured', kind: 'checkbox' },
    { name: 'isPublic', label: 'Public', kind: 'checkbox' },
  ],
  updates: [
    { name: 'title', label: 'Title', kind: 'text', required: true },
    { name: 'content', label: 'Content', kind: 'textarea', required: true },
    { name: 'excerpt', label: 'Excerpt', kind: 'textarea' },
    { name: 'publishDate', label: 'Publish Date', kind: 'date' },
    { name: 'authorId', label: 'Author ID', kind: 'text', relation: 'author' },
    { name: 'mainImageId', label: 'Main image', kind: 'media', relation: 'mainImage', accept: 'image/*', mediaKind: 'image' },
    { name: 'categoryIds', label: 'Category IDs (comma separated)', kind: 'ids', relation: 'categories' },
    { name: 'isFeatured', label: 'Featured', kind: 'checkbox' },
    { name: 'isPublic', label: 'Public', kind: 'checkbox' },
  ],
};

const CONTENT_LABELS: Record<ContentKind, string> = {
  songs: 'Song',
  albums: 'Album',
  memories: 'Memory',
  events: 'Event',
  updates: 'Update',
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function getRelationId(value: unknown): string {
  const record = asRecord(value);
  return String(record?.id ?? '');
}

function getRelationIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    const record = asRecord(item);
    const nestedMember = asRecord(record?.member);
    return String(record?.memberId ?? nestedMember?.id ?? record?.id ?? '');
  }).filter(Boolean);
}

function initialValue(record: Record<string, unknown>, field: EditorField): FieldValue {
  let value = record[field.name];
  if (field.relation) {
    const relationValue = record[field.relation];
    if (field.kind === 'ids') {
      return getRelationIds(relationValue).join(', ');
    }
    if (field.kind === 'media' || field.name.endsWith('Id')) {
      value = value ?? getRelationId(relationValue);
    } else {
      value = value ?? getRelationId(relationValue);
    }
  }
  if (field.kind === 'checkbox') return value === undefined ? field.defaultValue === true : value === true;
  if (value === null || value === undefined) return '';
  const stringValue = value instanceof Date ? value.toISOString() : String(value);
  return field.kind === 'date' ? stringValue.slice(0, 10) : stringValue;
}

export function AdminContentEditor({ kind, id }: { kind: ContentKind; id: string }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [mediaPreviews, setMediaPreviews] = useState<Record<string, string>>({});
  const [mediaPreviewTypes, setMediaPreviewTypes] = useState<Record<string, string>>({});
  const [slug, setSlug] = useState('');
  const [recordLoaded, setRecordLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/admin/login');
      return;
    }
    if (status !== 'authenticated') return;
    if (session.user.role !== 'ADMIN') {
      router.replace('/member/dashboard');
      return;
    }

    let active = true;
    const loadRecord = async () => {
      try {
        const response = await fetch(`/api/content/${kind}/${id}`);
        const result = await response.json();
        if (!response.ok || !result.success || !asRecord(result.data)) {
          throw new Error(result.error || `Failed to load ${CONTENT_LABELS[kind].toLowerCase()}`);
        }
        const record = asRecord(result.data)!;
        if (!active) return;

        const nextValues: Record<string, FieldValue> = {};
        const nextPreviews: Record<string, string> = {};
        const nextPreviewTypes: Record<string, string> = {};
        EDITOR_FIELDS[kind].forEach((field) => {
          nextValues[field.name] = initialValue(record, field);
          if (field.kind === 'media' && field.relation) {
            const relation = asRecord(record[field.relation]);
            if (typeof relation?.url === 'string') nextPreviews[field.name] = relation.url;
            if (typeof relation?.mediaType === 'string') nextPreviewTypes[field.name] = relation.mediaType;
            else if (typeof relation?.mimeType === 'string') nextPreviewTypes[field.name] = relation.mimeType;
          }
        });
        if (kind === 'memories') {
          nextValues.imagePositionX = String(record.imagePositionX ?? 50);
          nextValues.imagePositionY = String(record.imagePositionY ?? 50);
        }
        setValues(nextValues);
        setMediaPreviews(nextPreviews);
        setMediaPreviewTypes(nextPreviewTypes);
        setSlug(typeof record.slug === 'string' ? record.slug : '');
        setRecordLoaded(true);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : `Failed to load ${CONTENT_LABELS[kind].toLowerCase()}`);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadRecord();
    return () => {
      active = false;
    };
  }, [id, kind, router, session, status]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const payload: Record<string, string | boolean | number | string[]> = {};
      EDITOR_FIELDS[kind].forEach((field) => {
        const value = values[field.name];
        if (field.kind === 'number') {
          if (typeof value === 'string' && value.trim()) payload[field.name] = Number(value);
        } else if (field.kind === 'ids') {
          payload[field.name] = typeof value === 'string'
            ? value.split(',').map((item) => item.trim()).filter(Boolean)
            : [];
        } else if (value !== undefined) {
          payload[field.name] = value;
        }
      });
      if (kind === 'memories') {
        payload.imagePositionX = Number(values.imagePositionX ?? 50);
        payload.imagePositionY = Number(values.imagePositionY ?? 50);
      }

      const response = await fetch(`/api/content/${kind}/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || `Failed to update ${CONTENT_LABELS[kind].toLowerCase()}`);
      }
      router.push(`/admin/content/${kind}`);
      router.refresh();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : `Failed to update ${CONTENT_LABELS[kind].toLowerCase()}`);
    } finally {
      setIsSaving(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="p-8">
        <LoadingIndicator message={`Loading ${CONTENT_LABELS[kind].toLowerCase()}...`} />
      </div>
    );
  }

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="max-w-3xl mx-auto">
        <Button variant="glass" size="sm" className="mb-8" onClick={() => router.push(`/admin/content/${kind}`)}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to {kind}
        </Button>
        <Card variant="default" className="p-6 md:p-8">
          <h1 className="text-2xl font-display text-ink mb-2">Edit {CONTENT_LABELS[kind]}</h1>
          {slug && <p className="text-sm text-ink/50 mb-6">URL slug: <span className="font-mono">{slug}</span></p>}
          {error && <p role="alert" className="mb-5 p-3 border border-stamp/30 bg-stamp/5 text-stamp text-sm">{error}</p>}
          {recordLoaded && (
            <form onSubmit={handleSubmit} className="space-y-6">
              {EDITOR_FIELDS[kind].map((field) => {
                const value = values[field.name];
                if (field.kind === 'media') {
                  return (
                    <MediaUploadField
                      key={`${field.name}-${mediaPreviews[field.name] || ''}`}
                      label={field.label}
                      value={typeof value === 'string' ? value : ''}
                      previewUrl={mediaPreviews[field.name]}
                      mediaType={mediaPreviewTypes[field.name]}
                      accept={field.accept}
                      kind={field.mediaKind}
                      onChange={(mediaId, mediaUrl, mediaType) => {
                        setValues((current) => ({ ...current, [field.name]: mediaId }));
                        setMediaPreviews((current) => ({ ...current, [field.name]: mediaUrl || '' }));
                        setMediaPreviewTypes((current) => ({ ...current, [field.name]: mediaType || '' }));
                      }}
                    />
                  );
                }

                if (field.kind === 'checkbox') {
                  return (
                    <label key={field.name} className="flex items-center gap-3 text-sm text-ink">
                      <Checkbox
                        checked={value === true}
                        onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.checked }))}
                      />
                      {field.label}
                    </label>
                  );
                }

                return (
                  <div key={field.name} className="space-y-2">
                    <Label htmlFor={field.name}>{field.label}</Label>
                    {field.kind === 'textarea' ? (
                      <Textarea
                        id={field.name}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                        required={field.required}
                        rows={field.name === 'content' || field.name === 'lyrics' ? 8 : 4}
                      />
                    ) : field.kind === 'select' ? (
                      <Select
                        id={field.name}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                      >
                        {field.options?.map((option) => (
                          <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        id={field.name}
                        type={field.kind === 'ids' ? 'text' : field.kind}
                        value={typeof value === 'string' ? value : ''}
                        onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                        required={field.required}
                        min={field.kind === 'number' ? 0 : undefined}
                        step={field.kind === 'number' ? 1 : undefined}
                      />
                    )}
                  </div>
                );
              })}
              {kind === 'memories' &&
                mediaPreviews.mainImageId &&
                !mediaPreviewTypes.mainImageId?.toLowerCase().includes('video') && (
                  <ImagePositionPicker
                    src={mediaPreviews.mainImageId}
                    alt="Preview of the memory image framing"
                    x={Number(values.imagePositionX ?? 50)}
                    y={Number(values.imagePositionY ?? 50)}
                    onChange={(x, y) => setValues((current) => ({
                      ...current,
                      imagePositionX: String(x),
                      imagePositionY: String(y),
                    }))}
                  />
                )}
              <div className="flex gap-3 pt-2">
                <Button type="button" variant="glass" onClick={() => router.push(`/admin/content/${kind}`)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  <Save className="w-4 h-4 mr-2" />
                  {isSaving ? 'Saving...' : 'Save changes'}
                </Button>
              </div>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
