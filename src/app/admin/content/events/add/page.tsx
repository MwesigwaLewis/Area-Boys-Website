'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, Textarea, Select, SelectItem, Checkbox } from '@/components/ui';
import { MediaUploadField } from '@/components/forms';
import { ArrowLeft, Save, X, Calendar, Clock, MapPin, Music, Users, AlertCircle } from 'lucide-react';

export default function AdminAddEventPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    description: '',
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
    location: '',
    venue: '',
    address: '',
    status: 'UPCOMING',
    isFeatured: false,
    isPublic: true,
    mainImageId: '',
    memberIds: [] as string[],
    songIds: [] as string[],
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    // Validate required fields
    if (!formData.title || !formData.slug || !formData.startDate) {
      setError('Title, slug, and start date are required');
      setIsSubmitting(false);
      return;
    }

    try {
      const response = await fetch('/api/content/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create event');
      }

      const data = await response.json();
      setSuccess('Event created successfully!');
      
      // Clear form
      setFormData({
        title: '',
        slug: '',
        description: '',
        startDate: '',
        endDate: '',
        startTime: '',
        endTime: '',
        location: '',
        venue: '',
        address: '',
        status: 'UPCOMING',
        isFeatured: false,
        isPublic: true,
        mainImageId: '',
        memberIds: [],
        songIds: [],
      });

      // Redirect to events list
      setTimeout(() => {
        router.push('/admin/content/events');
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
            <Link href="/admin/content/events">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Events
            </Link>
          </Button>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Sidebar */}
            <div className="md:col-span-1">
              <Card variant="glass" className="p-6 sticky top-24">
                <div className="text-center">
                  <div className="w-20 h-20 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <Calendar className="w-10 h-10 text-ink" />
                  </div>
                  <h2 className="text-xl font-bold text-ink mb-2">Add New Event</h2>
                  <p className="text-ink/55 text-sm">
                    Schedule a new performance or gathering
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
                      <Calendar className="w-4 h-4 mr-3" />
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
                  <h1 className="text-2xl font-bold text-ink">Create Event</h1>
                  <div className="flex gap-2">
                    <Button variant="glass" onClick={() => router.push('/admin/content/events')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" onClick={handleSubmit} disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Creating...' : 'Create Event'}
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
                          placeholder="Event title"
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
                          placeholder="event-title"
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
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          name="description"
                          value={formData.description}
                          onChange={handleChange}
                          placeholder="A brief description of the event..."
                          rows={4}
                        />
                      </div>
                      <div className="grid gap-6 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="venue">Venue</Label>
                          <Input
                            id="venue"
                            name="venue"
                            value={formData.venue}
                            onChange={handleChange}
                            placeholder="Event venue name"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="location">Location</Label>
                          <Input
                            id="location"
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            placeholder="City or general location"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="address">Full Address</Label>
                        <Textarea
                          id="address"
                          name="address"
                          value={formData.address}
                          onChange={handleChange}
                          placeholder="Street address, city, etc."
                          rows={2}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Date & Time */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Date & Time</h2>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="startDate">Start Date *</Label>
                        <Input
                          id="startDate"
                          name="startDate"
                          type="date"
                          value={formData.startDate}
                          onChange={handleChange}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="startTime">Start Time</Label>
                        <Input
                          id="startTime"
                          name="startTime"
                          type="time"
                          value={formData.startTime}
                          onChange={handleChange}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="endDate">End Date</Label>
                        <Input
                          id="endDate"
                          name="endDate"
                          type="date"
                          value={formData.endDate}
                          onChange={handleChange}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="endTime">End Time</Label>
                        <Input
                          id="endTime"
                          name="endTime"
                          type="time"
                          value={formData.endTime}
                          onChange={handleChange}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Media */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Media</h2>
                    
                    <MediaUploadField
                      label="Event Image"
                      value={formData.mainImageId}
                      onChange={(id) => setFormData((prev) => ({ ...prev, mainImageId: id }))}
                      accept="image/*"
                      kind="image"
                      helpText="Flyer or photo for this event"
                    />
                  </div>

                  {/* Related Content */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Related Content</h2>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label>Performing Members</Label>
                        <p className="text-ink/45 text-sm">Select members performing at this event</p>
                        <Input
                          placeholder="Member IDs (comma separated)"
                          value={formData.memberIds.join(', ')}
                          onChange={(e) => setFormData({...formData, memberIds: e.target.value.split(',').map(v => v.trim()).filter(v => v)})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Songs Performed</Label>
                        <p className="text-ink/45 text-sm">Select songs to be performed at this event</p>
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
                        <Label htmlFor="status">Status</Label>
                        <Select
                          id="status"
                          name="status"
                          value={formData.status}
                          onChange={handleChange}
                        >
                          <SelectItem value="UPCOMING">Upcoming</SelectItem>
                          <SelectItem value="PAST">Past</SelectItem>
                          <SelectItem value="CANCELLED">Cancelled</SelectItem>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="isFeatured">Featured</Label>
                        <Select
                          id="isFeatured"
                          name="isFeatured"
                          value={formData.isFeatured ? 'true' : 'false'}
                          onChange={(e) => setFormData({...formData, isFeatured: e.target.value === 'true'})}
                        >
                          <SelectItem value="true">Yes, feature this event</SelectItem>
                          <SelectItem value="false">No, regular event</SelectItem>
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
                    <Button variant="glass" onClick={() => router.push('/admin/content/events')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" type="submit" disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Creating...' : 'Create Event'}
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
