'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, Textarea, Select, SelectItem, Checkbox } from '@/components/ui';
import { MediaUploadField } from '@/components/forms';
import { ArrowLeft, Save, X, FileText, User, Calendar, Tag, AlertCircle } from 'lucide-react';

export default function AdminAddUpdatePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    content: '',
    excerpt: '',
    authorId: '',
    publishDate: '',
    isFeatured: false,
    isPublic: true,
    mainImageId: '',
    categoryIds: [] as string[],
  });

  // Check authentication
  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="animate-pulse text-center">
          <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
            <span className="font-display">AB</span>
          </div>
          <p className="text-ink/55">Loading...</p>
        </div>
      </div>
    );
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
    setFormData((prev) => ({
      ...prev,
      [name]: value,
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

  const handleMultiSelectChange = (value: string, checked: boolean) => {
    setFormData((prev) => {
      const currentValues = prev.categoryIds;
      if (checked) {
        return { ...prev, categoryIds: [...currentValues, value] };
      } else {
        return { ...prev, categoryIds: currentValues.filter((v) => v !== value) };
      }
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    // Validate required fields
    if (!formData.title || !formData.slug || !formData.content) {
      setError('Title, slug, and content are required');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/content/updates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create update');
      }

      const data = await response.json();
      setSuccess('Update created successfully!');
      
      // Clear form
      setFormData({
        title: '',
        slug: '',
        content: '',
        excerpt: '',
        authorId: '',
        publishDate: '',
        isFeatured: false,
        isPublic: true,
        mainImageId: '',
        categoryIds: [],
      });

      // Redirect to updates list
      setTimeout(() => {
        router.push('/admin/content/updates');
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
            <Link href="/admin/content/updates">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Updates
            </Link>
          </Button>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Sidebar */}
            <div className="md:col-span-1">
              <Card variant="glass" className="p-6 sticky top-24">
                <div className="text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-orange-500 to-red-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <FileText className="w-10 h-10 text-ink" />
                  </div>
                  <h2 className="text-xl font-bold text-ink mb-2">Add New Update</h2>
                  <p className="text-ink/55 text-sm">
                    Post a news update or announcement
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
                      <FileText className="w-4 h-4 mr-3" />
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
                  <h1 className="text-2xl font-bold text-ink">Create Update</h1>
                  <div className="flex gap-2">
                    <Button variant="glass" onClick={() => router.push('/admin/content/updates')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" onClick={handleSubmit} disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Creating...' : 'Create Update'}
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
                          placeholder="Update title"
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
                          placeholder="update-title"
                          required
                        />
                        <p className="text-ink/45 text-sm">Lowercase letters, numbers, hyphens only</p>
                      </div>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Content</h2>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="excerpt">Excerpt (Short Summary)</Label>
                        <Textarea
                          id="excerpt"
                          name="excerpt"
                          value={formData.excerpt}
                          onChange={handleChange}
                          placeholder="A short summary that appears in previews..."
                          rows={3}
                        />
                        <p className="text-ink/45 text-sm">Max 500 characters</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="content">Content *</Label>
                        <Textarea
                          id="content"
                          name="content"
                          value={formData.content}
                          onChange={handleChange}
                          placeholder="Write your update content here..."
                          rows={10}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Metadata</h2>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="authorId">Author</Label>
                        <Select
                          id="authorId"
                          name="authorId"
                          value={formData.authorId}
                          onChange={handleChange}
                        >
                          <SelectItem value="">No Author</SelectItem>
                          {/* In a real app, you would list members here */}
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="publishDate">Publish Date</Label>
                        <Input
                          id="publishDate"
                          name="publishDate"
                          type="date"
                          value={formData.publishDate}
                          onChange={handleChange}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2 mt-4">
                      <Label>Categories</Label>
                      <p className="text-ink/45 text-sm">Select categories for this update</p>
                      <Input
                        placeholder="Category IDs (comma separated)"
                        value={formData.categoryIds.join(', ')}
                        onChange={(e) => setFormData({...formData, categoryIds: e.target.value.split(',').map(v => v.trim()).filter(v => v)})}
                      />
                    </div>
                  </div>

                  {/* Media */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Media</h2>
                    
                    <MediaUploadField
                      label="Featured Image"
                      value={formData.mainImageId}
                      onChange={(id) => setFormData((prev) => ({ ...prev, mainImageId: id }))}
                      accept="image/*"
                      kind="image"
                      helpText="Shown at the top of this update"
                    />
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
                          <SelectItem value="true">Yes, feature this update</SelectItem>
                          <SelectItem value="false">No, regular update</SelectItem>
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
                    <Button variant="glass" onClick={() => router.push('/admin/content/updates')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" type="submit" disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Creating...' : 'Create Update'}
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
