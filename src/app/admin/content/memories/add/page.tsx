'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, Textarea, Select, SelectItem, Checkbox, LoadingScreen } from '@/components/ui';
import { MediaUploadField } from '@/components/forms';
import { ImagePositionPicker } from '@/components/forms/ImagePositionPicker';
import { ArrowLeft, Save, X, Image as ImageIcon, Calendar, MapPin, Camera, AlertCircle } from 'lucide-react';

export default function AdminAddMemoryPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<{
    id: string;
    url: string;
    mediaType: string;
  } | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    caption: '',
    description: '',
    date: '',
    location: '',
    isFeatured: false,
    isPublic: true,
    likesEnabled: true,
    downloadsEnabled: true,
    mainImageId: '',
    imagePositionX: 50,
    imagePositionY: 50,
    memberIds: [] as string[],
    songIds: [] as string[],
  });

  useEffect(() => {
    if (status !== 'authenticated' || session?.user?.role !== 'ADMIN') return;

    const mediaId = new URLSearchParams(window.location.search).get('mediaId');
    if (!mediaId) return;

    let isCurrent = true;
    const loadMedia = async () => {
      try {
        const response = await fetch(`/api/media/${encodeURIComponent(mediaId)}`);
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.error || 'Unable to load the selected media');
        }
        if (result.data.mediaType !== 'IMAGE' && result.data.mediaType !== 'VIDEO') {
          throw new Error('Only photos and videos can be used as a memory.');
        }
        if (!isCurrent) return;

        setSelectedMedia({
          id: result.data.id,
          url: result.data.url,
          mediaType: result.data.mediaType,
        });
        setFormData((previous) => ({
          ...previous,
          mainImageId: result.data.id,
          isPublic: false,
          imagePositionX: 50,
          imagePositionY: 50,
        }));
      } catch (loadError) {
        if (isCurrent) {
          setError(loadError instanceof Error ? loadError.message : 'Unable to load the selected media');
        }
      }
    };

    void loadMedia();
    return () => {
      isCurrent = false;
    };
  }, [status, session?.user?.role]);

  // Check authentication
  if (status === 'loading') {
    return <LoadingScreen message="Loading..." />;
  }

  if (status === 'unauthenticated') {
    router.push('/admin/login');
    return null;
  }

  if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
    router.push('/member/dashboard');
    return null;
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    setError(null);
  };

  const generateSlug = () => {
    const slug = formData.title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/[\s_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    setFormData((prev) => ({ ...prev, slug }));
  };

  const handleMultiSelectChange = (name: string, value: string, checked: boolean) => {
    setFormData((prev) => {
      const currentValues = (prev as Record<string, unknown>)[name] as string[];
      if (checked) {
        return { ...prev, [name]: [...currentValues, value] };
      } else {
        return { ...prev, [name]: currentValues.filter((v) => v !== value) };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    // Validate required fields
    if (!formData.title || !formData.slug) {
      setError('Title and slug are required');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/content/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create memory');
      }

      const data = await response.json();
      setSuccess('Memory created successfully!');
      
      // Clear form
      setFormData({
        title: '',
        slug: '',
        caption: '',
        description: '',
        date: '',
        location: '',
        isFeatured: false,
        isPublic: true,
        likesEnabled: true,
        downloadsEnabled: true,
        mainImageId: '',
        imagePositionX: 50,
        imagePositionY: 50,
        memberIds: [],
        songIds: [],
      });
      setSelectedMedia(null);

      // Redirect to memories list
      setTimeout(() => {
        router.push('/admin/content/memories');
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 px-4 md:px-8">
        <div className="container mx-auto px-4">
          {/* Back Button */}
          <Button variant="glass" size="sm" asChild className="mb-8">
            <Link href="/admin/content/memories">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Memories
            </Link>
          </Button>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Sidebar */}
            <div className="md:col-span-1">
              <Card variant="glass" className="p-6 sticky top-24">
                <div className="text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <ImageIcon className="w-10 h-10 text-ink" />
                  </div>
                  <h2 className="text-xl font-bold text-ink mb-2">Add New Memory</h2>
                  <p className="text-ink/55 text-sm">
                    Create a new memory with photos and details
                  </p>
                </div>
                
                <div className="mt-6 pt-6 border-t border-ink/15">
                  <h3 className="text-ink/80 text-sm mb-4">Quick Actions</h3>
                  <div className="space-y-2">
                    <Button
                      variant="glass"
                      onClick={generateSlug}
                      className="w-full justify-start"
                    >
                      <Camera className="w-4 h-4 mr-3" />
                      Generate Slug
                    </Button>
                  </div>
                </div>
              </Card>
            </div>

            {/* Main Form */}
            <div className="md:col-span-2">
              <Card variant="glass" className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-bold text-ink">Create Memory</h1>
                  <div className="flex gap-2">
                    <Button variant="glass" onClick={() => router.push('/admin/content/memories')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" onClick={handleSubmit} disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Creating...' : 'Create Memory'}
                    </Button>
                  </div>
                </div>

                {error && (
                  <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg mb-6 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
                    <p className="text-destructive text-sm">{error}</p>
                  </div>
                )}

                {success && (
                  <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg mb-6 flex items-center gap-2">
                    <span className="text-2xl">✓</span>
                    <p className="text-green-400 text-sm">{success}</p>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Basic Information */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Basic Information</h2>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="title">Title *</Label>
                        <Input
                          id="title"
                          name="title"
                          value={formData.title}
                          onChange={handleChange}
                          placeholder="Memory title"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="slug">URL Slug *</Label>
                        <Input
                          id="slug"
                          name="slug"
                          value={formData.slug}
                          onChange={handleChange}
                          placeholder="memory-title"
                          required
                        />
                        <p className="text-ink/45 text-sm">Lowercase letters, numbers, hyphens only</p>
                      </div>
                    </div>
                  </div>

                  {/* Details */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Details</h2>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="caption">Caption</Label>
                        <Input
                          id="caption"
                          name="caption"
                          value={formData.caption}
                          onChange={handleChange}
                          placeholder="A short caption for the memory"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          name="description"
                          value={formData.description}
                          onChange={handleChange}
                          placeholder="Detailed description of the memory..."
                          rows={5}
                        />
                      </div>
                      <div className="grid gap-6 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="date">Date</Label>
                          <Input
                            id="date"
                            name="date"
                            type="date"
                            value={formData.date}
                            onChange={handleChange}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="location">Location</Label>
                          <Input
                            id="location"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            placeholder="Where this memory took place"
                          />
                        </div>
                      </div>

                      <div className="mt-6 space-y-3 border-t border-ink/15 pt-5">
                        <p className="text-sm font-medium text-ink">Public interactions</p>
                        <label className="flex items-center gap-3 text-sm text-ink">
                          <Checkbox
                            checked={formData.likesEnabled}
                            onChange={(event) => setFormData((previous) => ({
                              ...previous,
                              likesEnabled: event.target.checked,
                            }))}
                          />
                          Allow visitors to like this memory
                        </label>
                        <label className="flex items-center gap-3 text-sm text-ink">
                          <Checkbox
                            checked={formData.downloadsEnabled}
                            onChange={(event) => setFormData((previous) => ({
                              ...previous,
                              downloadsEnabled: event.target.checked,
                            }))}
                          />
                          Allow downloads and show the download count
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Media */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Media</h2>
                    
                    <MediaUploadField
                      label="Main photo or video"
                      value={formData.mainImageId}
                      previewUrl={selectedMedia?.url}
                      mediaType={selectedMedia?.mediaType}
                      onChange={(id, url, mediaType) => {
                        setFormData((prev) => ({
                          ...prev,
                          mainImageId: id,
                          imagePositionX: 50,
                          imagePositionY: 50,
                        }));
                        setSelectedMedia(id && url ? { id, url, mediaType: mediaType || 'IMAGE' } : null);
                      }}
                      accept="image/*,video/mp4,video/webm"
                      kind="media"
                      helpText="Select or upload a photo or video. New memories start private so you can choose whether to publish them."
                    />
                    {selectedMedia && selectedMedia.mediaType !== 'VIDEO' && (
                      <div className="mt-5">
                        <ImagePositionPicker
                          src={selectedMedia.url}
                          alt="Preview of the memory image framing"
                          x={formData.imagePositionX}
                          y={formData.imagePositionY}
                          onChange={(imagePositionX, imagePositionY) => setFormData((previous) => ({
                            ...previous,
                            imagePositionX,
                            imagePositionY,
                          }))}
                        />
                      </div>
                    )}
                  </div>

                  {/* Related Content */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Related Content</h2>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Members Involved</Label>
                        <p className="text-ink/45 text-sm">Select members who are in this memory</p>
                        {/* In a real app, you would have a multi-select or checkbox list here */}
                        <Input
                          placeholder="Member IDs (comma separated)"
                          value={formData.memberIds.join(', ')}
                          onChange={(e) => setFormData({...formData, memberIds: e.target.value.split(',').map(v => v.trim()).filter(v => v)})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Related Songs</Label>
                        <p className="text-ink/45 text-sm">Select songs related to this memory</p>
                        <Input
                          placeholder="Song IDs (comma separated)"
                          value={formData.songIds.join(', ')}
                          onChange={(e) => setFormData({...formData, songIds: e.target.value.split(',').map(v => v.trim()).filter(v => v)})}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Settings */}
                  <div>
                    <h2 className="text-lg font-semibold text-ink mb-4">Settings</h2>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="isFeatured">Featured</Label>
                        <Select
                          id="isFeatured"
                          name="isFeatured"
                          value={formData.isFeatured ? 'true' : 'false'}
                          onChange={(e) => setFormData({...formData, isFeatured: e.target.value === 'true'})}
                        >
                          <SelectItem value="true">Yes, feature this memory</SelectItem>
                          <SelectItem value="false">No, regular memory</SelectItem>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="isPublic">Visibility</Label>
                        <Select
                          id="isPublic"
                          name="isPublic"
                          value={formData.isPublic ? 'true' : 'false'}
                          onChange={(e) => setFormData({...formData, isPublic: e.target.value === 'true'})}
                        >
                          <SelectItem value="true">Public - Visible to everyone</SelectItem>
                          <SelectItem value="false">Private - Only visible to site staff</SelectItem>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Submit */}
                  <div className="flex gap-2 pt-6">
                    <Button variant="glass" onClick={() => router.push('/admin/content/memories')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" type="submit" disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Creating...' : 'Create Memory'}
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          </div>
        </div>
      </div>
  );
}
