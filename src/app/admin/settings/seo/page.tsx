'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, Textarea, LoadingScreen } from '@/components/ui';
import { OpenGraphImageEditor } from '@/components/forms';
import { ArrowLeft, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import { uploadAdminMedia } from '@/lib/admin-media-upload';

export default function AdminSeoSettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    keywords: '',
    ogTitle: '',
    ogDescription: '',
    ogImage: '',
    twitterCard: 'summary_large_image',
    isIndexable: true,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingOgImage, setPendingOgImage] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchSeoSettings();
    }
  }, [status, session, router]);

  const fetchSeoSettings = async () => {
    try {
      const response = await fetch('/api/settings/seo');
      const data = await response.json();
      if (data.success && data.data) {
        setFormData({
          title: data.data.title || '',
          description: data.data.description || '',
          keywords: data.data.keywords || '',
          ogTitle: data.data.ogTitle || '',
          ogDescription: data.data.ogDescription || '',
          ogImage: data.data.ogImage || '',
          twitterCard: data.data.twitterCard || 'summary_large_image',
          isIndexable: data.data.isIndexable ?? true,
        });
      }
    } catch (err) {
      console.error('Error fetching SEO settings:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setSuccess(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSaving(true);

    try {
      const ogImage = pendingOgImage
        ? (await uploadAdminMedia(pendingOgImage, {
            altText: 'Site Open Graph share image',
            isPublic: true,
          })).url
        : formData.ogImage;
      const payload = { ...formData, ogImage };
      const response = await fetch('/api/settings/seo', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save SEO settings');
      setFormData((previous) => ({ ...previous, ogImage }));
      setPendingOgImage(null);
      setError(typeof data.cleanupWarning === 'string' ? data.cleanupWarning : null);
      setSuccess(data.message || 'SEO settings updated successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading..." />;
  }

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="max-w-3xl mx-auto">
        <Button variant="outline" size="sm" asChild className="mb-8">
          <Link href="/admin/settings">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Settings
          </Link>
        </Button>

        <div className="mb-8">
          <p className="hand text-ballpoint text-xl mb-1">how the site shows up in search &amp; shares</p>
          <h1 className="text-3xl md:text-4xl text-ink">SEO Settings</h1>
          <p className="text-ink/55 mt-2">
            These values are applied to all public pages as the site-wide SEO defaults.
          </p>
        </div>

        {error && (
          <div className="p-4 border-2 border-stamp bg-stamp-light mb-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-stamp shrink-0 mt-0.5" />
            <p className="text-stamp text-sm">{error}</p>
          </div>
        )}
        {success && (
          <div className="p-4 border-2 border-uniform bg-uniform-light mb-6 flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-uniform shrink-0 mt-0.5" />
            <p className="text-uniform text-sm">{success}</p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <Card variant="default" className="p-6 md:p-8 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="title">Site Title</Label>
              <Input id="title" name="title" value={formData.title} onChange={handleChange} maxLength={70} placeholder="The Area Boys — Different Schools. Same Sound." required />
              <p className="text-ink/45 text-xs">{formData.title.length}/70 characters. Shown as the browser tab title and search result headline.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Meta Description</Label>
              <Textarea id="description" name="description" value={formData.description} onChange={handleChange} rows={3} maxLength={300} placeholder="A group of friends who made music together during school..." required />
              <p className="text-ink/45 text-xs">{formData.description.length}/300 characters. The summary shown under your site in search results.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="keywords">Keywords (optional)</Label>
              <Input id="keywords" name="keywords" value={formData.keywords} onChange={handleChange} placeholder="band, music, Uganda, school friends" />
              <p className="text-ink/45 text-xs">Comma-separated. Modern search engines mostly ignore this, but it&apos;s harmless to set.</p>
            </div>

            <div className="pt-6 border-t border-ink/15">
              <h3 className="font-display uppercase text-sm tracking-widest text-ink/50 mb-4">Social Sharing (Open Graph)</h3>
              <div className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="ogTitle">Share Title (optional)</Label>
                  <Input id="ogTitle" name="ogTitle" value={formData.ogTitle} onChange={handleChange} placeholder="Falls back to Site Title if left blank" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ogDescription">Share Description (optional)</Label>
                  <Textarea id="ogDescription" name="ogDescription" value={formData.ogDescription} onChange={handleChange} rows={2} placeholder="Falls back to Meta Description if left blank" />
                </div>
                <OpenGraphImageEditor
                  value={formData.ogImage}
                  onChange={(file, clearImage) => {
                    setPendingOgImage(file);
                    setSuccess(null);
                    if (clearImage) setFormData((previous) => ({ ...previous, ogImage: '' }));
                  }}
                />
                <div className="space-y-2">
                  <Label htmlFor="twitterCard">Twitter Card Format</Label>
                  <select
                    id="twitterCard"
                    name="twitterCard"
                    value={formData.twitterCard}
                    onChange={handleChange}
                    className="w-full border border-ink/25 bg-paper-white px-3 py-2 text-sm text-ink"
                  >
                    <option value="summary_large_image">Large image</option>
                    <option value="summary">Summary</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-ink/15">
              <div>
                <Label htmlFor="isIndexable" className="block mb-1">Allow search engines to index this site</Label>
                <p className="text-ink/45 text-xs">Turn this off to keep the site out of Google while it&apos;s still a work in progress.</p>
              </div>
              <input
                id="isIndexable"
                type="checkbox"
                checked={formData.isIndexable}
                onChange={(e) => setFormData((prev) => ({ ...prev, isIndexable: e.target.checked }))}
                className="w-5 h-5 accent-stamp"
              />
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save SEO Settings'}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </div>
  );
}
