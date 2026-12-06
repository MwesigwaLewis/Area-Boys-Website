'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Camera } from 'lucide-react';
import { Button, Card, Input, Label, Textarea } from '@/components/ui';
import { ImagePositionPicker } from '@/components/forms/ImagePositionPicker';
import { MediaUploadField } from '@/components/forms/MediaUploadField';
import { slugify } from '@/lib/utils';

interface SelectedMedia {
  id: string;
  url: string;
  mediaType: string;
}

export function MemberMemoryUploadForm() {
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [selectedMedia, setSelectedMedia] = useState<SelectedMedia | null>(null);
  const [imagePositionX, setImagePositionX] = useState(50);
  const [imagePositionY, setImagePositionY] = useState(50);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCreatedSlug(null);

    if (!selectedMedia) {
      setError('Upload a photo or video before sharing your memory.');
      return;
    }

    const slug = slugify(title).slice(0, 200) || `memory-${Date.now()}`;
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/content/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          slug,
          caption,
          description,
          date: date || undefined,
          location,
          mainImageId: selectedMedia.id,
          imagePositionX,
          imagePositionY,
          isPublic: true,
          isFeatured: false,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Unable to publish your memory.');
      }

      setCreatedSlug(result.data.slug);
      setTitle('');
      setCaption('');
      setDescription('');
      setDate('');
      setLocation('');
      setSelectedMedia(null);
      setImagePositionX(50);
      setImagePositionY(50);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to publish your memory.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-3xl">
        <p className="hand mb-1 text-xl text-ballpoint">share the good times</p>
        <h1 className="mb-2 font-display text-3xl text-ink md:text-4xl">Upload a memory</h1>
        <p className="mb-8 text-sm text-ink/55">
          Add a photo and a few details. Your memory will be published as soon as you share it.
        </p>

        <Card className="p-6 md:p-8">
          {error && <p role="alert" className="mb-5 border border-stamp/30 bg-stamp/5 p-3 text-sm text-stamp">{error}</p>}
          {createdSlug && (
            <p role="status" className="mb-5 border border-ballpoint/30 bg-ballpoint/5 p-3 text-sm text-ballpoint">
              Your memory is now live.{' '}
              <Link className="underline underline-offset-2" href={`/memories/${createdSlug}`} target="_blank">
                View it on the site
              </Link>
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="memory-title">Title *</Label>
              <Input
                id="memory-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={200}
                required
              />
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="memory-date">Date</Label>
                <Input id="memory-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="memory-location">Location</Label>
                <Input
                  id="memory-location"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  maxLength={200}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="memory-caption">Caption</Label>
              <Input
                id="memory-caption"
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                maxLength={500}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="memory-description">Story</Label>
              <Textarea
                id="memory-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={5000}
                rows={5}
              />
            </div>

            <MediaUploadField
              key={selectedMedia?.id ?? 'memory-image-empty'}
              label="Memory photo"
              value={selectedMedia?.id ?? ''}
              previewUrl={selectedMedia?.url}
              mediaType={selectedMedia?.mediaType}
              accept="image/*,video/mp4,video/webm"
              kind="media"
              helpText="Choose a photo or video you have permission to share. It will be visible on the public site."
              onChange={(id, url, mediaType) => {
                setSelectedMedia(id && url ? { id, url, mediaType: mediaType || 'IMAGE' } : null);
                setImagePositionX(50);
                setImagePositionY(50);
              }}
            />

            {selectedMedia &&
              selectedMedia.mediaType !== 'VIDEO' &&
              !selectedMedia.mediaType.toLowerCase().startsWith('video/') && (
              <ImagePositionPicker
                src={selectedMedia.url}
                alt="Preview of your memory photo"
                x={imagePositionX}
                y={imagePositionY}
                onChange={(x, y) => {
                  setImagePositionX(x);
                  setImagePositionY(y);
                }}
              />
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button type="submit" disabled={isSubmitting || !selectedMedia}>
                <Camera className="mr-2 h-4 w-4" />
                {isSubmitting ? 'Sharing...' : 'Share memory'}
              </Button>
              <Button type="button" variant="outline" asChild>
                <Link href="/member/dashboard">Cancel</Link>
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </main>
  );
}
