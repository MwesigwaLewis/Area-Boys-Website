'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, Textarea, Select, SelectItem } from '@/components/ui';
import { getInitials } from '@/lib/utils';
import { User, Save, X } from 'lucide-react';

export default function MemberProfilePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [member, setMember] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    displayName: '',
    slug: '',
    instrument: '',
    role: '',
    currentSchool: '',
    biography: '',
    personalDesc: '',
    isPublic: true,
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/member/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'MEMBER') {
      router.push('/admin/dashboard');
    } else if (status === 'authenticated' && session?.user) {
      fetchMemberData();
    }
  }, [status, session, router]);

  const fetchMemberData = async () => {
    try {
      const response = await fetch('/api/members/me');
      if (response.ok) {
        const data = await response.json();
        setMember(data.data);
        setFormData({
          displayName: data.data.displayName || '',
          slug: data.data.slug || '',
          instrument: data.data.instrument || '',
          role: data.data.role || '',
          currentSchool: data.data.currentSchool || '',
          biography: data.data.biography || '',
          personalDesc: data.data.personalDesc || '',
          isPublic: data.data.isPublic ?? true,
        });
      }
    } catch (error) {
      console.error('Error fetching member data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSaving(true);

    try {
      const response = await fetch('/api/members/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update profile');
      }

      const data = await response.json();
      setMember(data.data);
      setSuccess('Profile updated successfully!');
      
      // Refresh session
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSaving(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="animate-pulse text-center">
          <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
            <span className="font-display">AB</span>
          </div>
          <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Loading Profile...</p>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return null;
  }

  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="hand mb-1 text-xl text-ballpoint">your member profile</p>
            <h1 className="text-3xl text-ink md:text-4xl">Edit profile</h1>
            <p className="mt-2 text-sm text-ink/55">Update the details visitors see on your profile.</p>
          </div>
          {member?.isPublic && member?.slug && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/band/${member.slug}`} target="_blank" rel="noopener noreferrer">
                View public profile
              </Link>
            </Button>
          )}
        </header>

        {!member ? (
          <Card className="border border-stamp/30 bg-stamp/5 p-5">
            <div className="flex items-start gap-3">
              <User className="mt-0.5 h-5 w-5 shrink-0 text-stamp" />
              <div>
                <h2 className="font-medium text-ink">No profile linked to this account</h2>
                <p className="mt-1 text-sm text-ink/60">
                  Contact the site team to link a member profile before editing your public details.
                </p>
              </div>
            </div>
          </Card>
        ) : (
          <>
            <Card className="mb-6 p-5">
              <div className="flex items-center gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden border-2 border-ink bg-paper-white">
                  {member.profilePhoto?.url ? (
                    <Image
                      src={member.profilePhoto.url}
                      alt={member.profilePhoto.altText || member.displayName}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-uniform-light">
                      <span className="font-display text-xl text-uniform">{getInitials(member.displayName)}</span>
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-display text-xl text-ink">{member.displayName}</p>
                  <p className="text-sm text-ink/55">@{session.user.username}</p>
                  <p className="mt-1 text-xs text-ink/45">
                    Profile is {formData.isPublic ? 'public' : 'private'}
                  </p>
                </div>
              </div>
            </Card>

            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <p role="alert" className="border border-stamp/25 bg-stamp/5 p-4 text-sm text-stamp">
                  {error}
                </p>
              )}
              {success && (
                <p role="status" className="border border-uniform/25 bg-uniform/5 p-4 text-sm text-uniform">
                  {success}
                </p>
              )}

              <Card className="p-5 md:p-8">
                <div className="mb-6 border-b border-ink/15 pb-4">
                  <h2 className="text-xl text-ink">Profile details</h2>
                  <p className="mt-1 text-sm text-ink/55">Keep your public information current.</p>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="displayName">Display name</Label>
                    <Input
                      id="displayName"
                      name="displayName"
                      value={formData.displayName}
                      onChange={handleChange}
                      placeholder="Your display name"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="slug">Profile URL</Label>
                    <Input
                      id="slug"
                      name="slug"
                      value={formData.slug}
                      onChange={handleChange}
                      placeholder="your-profile-url"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="instrument">Instrument</Label>
                    <Input
                      id="instrument"
                      name="instrument"
                      value={formData.instrument}
                      onChange={handleChange}
                      placeholder="e.g., Guitar, Drums, Vocals"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Role</Label>
                    <Input
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                      placeholder="e.g., Lead Guitarist, Vocalist"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="currentSchool">Current school or institution</Label>
                    <Input
                      id="currentSchool"
                      name="currentSchool"
                      value={formData.currentSchool}
                      onChange={handleChange}
                      placeholder="Where you're studying now"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="biography">Biography</Label>
                    <Textarea
                      id="biography"
                      name="biography"
                      value={formData.biography}
                      onChange={handleChange}
                      placeholder="Tell visitors about yourself and your musical journey..."
                      rows={5}
                    />
                    <p className="text-sm text-ink/45">Max 5000 characters</p>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="personalDesc">Your note to visitors</Label>
                    <Textarea
                      id="personalDesc"
                      name="personalDesc"
                      value={formData.personalDesc}
                      onChange={handleChange}
                      placeholder="Share a thought, a few words of inspiration, or a message for visitors..."
                      rows={4}
                      maxLength={1000}
                    />
                    <p className="flex justify-between gap-4 text-sm text-ink/45">
                      <span>This appears under &ldquo;In Their Words&rdquo; on your public profile.</span>
                      <span className="shrink-0">{formData.personalDesc.length}/1000</span>
                    </p>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="isPublic">Profile visibility</Label>
                    <Select
                      id="isPublic"
                      name="isPublic"
                      value={formData.isPublic ? 'true' : 'false'}
                      onChange={(e) => setFormData({ ...formData, isPublic: e.target.value === 'true' })}
                    >
                      <SelectItem value="true">Public - Visible to everyone</SelectItem>
                      <SelectItem value="false">Private - Only visible to you and the site team</SelectItem>
                    </Select>
                    <p className="text-sm text-ink/45">
                      {formData.isPublic
                        ? 'Your profile will be visible on the public website.'
                        : 'Your profile will only be visible to you and the site team.'}
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex flex-col-reverse justify-end gap-3 border-t border-ink/15 pt-5 sm:flex-row">
                  <Button type="button" variant="outline" onClick={() => router.push('/member/dashboard')}>
                    <X className="mr-2 h-4 w-4" />
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSaving}>
                    <Save className="mr-2 h-4 w-4" />
                    {isSaving ? 'Saving...' : 'Save changes'}
                  </Button>
                </div>
              </Card>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
