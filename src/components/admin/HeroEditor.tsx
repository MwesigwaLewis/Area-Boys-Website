'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import { MediaUploadField } from '@/components/forms/MediaUploadField';
import { Button, Card, Checkbox, Input, Label, LoadingIndicator, Textarea } from '@/components/ui';

interface HeroData {
  title: string;
  subtitle: string;
  ctaText: string;
  ctaPath: string;
  description: string;
  isActive: boolean;
  backgroundImageId: string;
  backgroundImageUrl: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

const initialHero: HeroData = {
  title: '',
  subtitle: '',
  ctaText: '',
  ctaPath: '',
  description: '',
  isActive: true,
  backgroundImageId: '',
  backgroundImageUrl: '',
};

export function HeroEditor() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [hero, setHero] = useState<HeroData>(initialHero);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
    const loadHero = async () => {
      try {
        const response = await fetch('/api/hero', { cache: 'no-store' });
        const payload: unknown = await response.json();
        const result = isRecord(payload) ? payload : null;
        const data = isRecord(result?.data) ? result.data : null;
        if (!response.ok || result?.success !== true || !data) {
          throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to load homepage hero.');
        }

        if (active) {
          const backgroundImage = isRecord(data.backgroundImage) ? data.backgroundImage : null;
          setHero({
            title: typeof data.title === 'string' ? data.title : '',
            subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
            ctaText: typeof data.ctaText === 'string' ? data.ctaText : '',
            ctaPath: typeof data.ctaPath === 'string' ? data.ctaPath : '',
            description: typeof data.description === 'string' ? data.description : '',
            isActive: data.isActive !== false,
            backgroundImageId: typeof data.backgroundImageId === 'string' ? data.backgroundImageId : '',
            backgroundImageUrl: typeof backgroundImage?.url === 'string' ? backgroundImage.url : '',
          });
        }
      } catch (loadError) {
        if (active) setError(errorMessage(loadError));
      } finally {
        if (active) setIsLoading(false);
      }
    };

    void loadHero();
    return () => {
      active = false;
    };
  }, [router, session?.user?.role, status]);

  const update = <Key extends keyof HeroData>(key: Key, value: HeroData[Key]) => {
    setHero((current) => ({ ...current, [key]: value }));
    setError(null);
    setSuccess(null);
  };

  const saveHero = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch('/api/hero', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: hero.title,
          subtitle: hero.subtitle,
          ctaText: hero.ctaText,
          ctaPath: hero.ctaPath,
          description: hero.description,
          isActive: hero.isActive,
          backgroundImageId: hero.backgroundImageId || null,
        }),
      });
      const payload: unknown = await response.json();
      const result = isRecord(payload) ? payload : null;
      if (!response.ok || result?.success !== true) {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to save homepage hero.');
      }
      setSuccess('Homepage hero saved.');
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <div className="p-8"><LoadingIndicator message="Loading homepage hero..." /></div>;
  }

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <p className="hand text-ballpoint text-xl mb-1">first impressions</p>
          <h1 className="text-3xl md:text-4xl font-display text-ink">Homepage hero</h1>
          <p className="text-ink/55 mt-2">Edit the headline, call to action, and background shown at the top of the homepage.</p>
        </div>

        {error && <p role="alert" className="mb-5 p-3 border border-stamp/30 bg-stamp/5 text-stamp text-sm">{error}</p>}
        {success && <p role="status" className="mb-5 text-uniform text-sm">{success}</p>}

        <form onSubmit={saveHero}>
          <Card variant="default" className="p-6 md:p-8 space-y-6">
            <label className="flex items-center gap-3 text-sm text-ink">
              <Checkbox checked={hero.isActive} onChange={(event) => update('isActive', event.target.checked)} />
              Show the hero on the homepage
            </label>

            <div className="space-y-2">
              <Label htmlFor="hero-title">Headline</Label>
              <Input id="hero-title" value={hero.title} maxLength={200} required onChange={(event) => update('title', event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hero-subtitle">Tagline</Label>
              <Input id="hero-subtitle" value={hero.subtitle} maxLength={200} onChange={(event) => update('subtitle', event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="hero-description">Description</Label>
              <Textarea id="hero-description" value={hero.description} maxLength={500} rows={4} onChange={(event) => update('description', event.target.value)} />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="hero-cta-text">Call-to-action label</Label>
                <Input id="hero-cta-text" value={hero.ctaText} maxLength={100} onChange={(event) => update('ctaText', event.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="hero-cta-path">Call-to-action path</Label>
                <Input id="hero-cta-path" value={hero.ctaPath} maxLength={200} placeholder="/story" onChange={(event) => update('ctaPath', event.target.value)} />
              </div>
            </div>
            <MediaUploadField
              label="Hero background image"
              value={hero.backgroundImageId}
              previewUrl={hero.backgroundImageUrl || undefined}
              mediaType="IMAGE"
              accept="image/*"
              kind="image"
              onChange={(mediaId, mediaUrl) => {
                update('backgroundImageId', mediaId);
                update('backgroundImageUrl', mediaUrl || '');
              }}
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save hero'}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
}
