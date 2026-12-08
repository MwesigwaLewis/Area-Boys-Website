'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Checkbox, Input, Label, PasswordInput, Textarea, Select, SelectItem, Badge, LoadingScreen } from '@/components/ui';
import { ProfilePhotoUploadField } from '@/components/forms';
import { ArrowLeft, Save, X, User, AlertCircle } from 'lucide-react';

export default function AdminEditMemberPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: session, status } = useSession();
  const router = useRouter();
  const [member, setMember] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [isResettingPassword, setIsResettingPassword] = useState(false);
  const [profilePhotoPreviewUrl, setProfilePhotoPreviewUrl] = useState<string>();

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
    status: 'ACTIVE',
    profilePhotoId: '',
    profilePhotoPositionX: 50,
    profilePhotoPositionY: 50,
    canUploadMemories: true,
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchMemberData();
    }
  }, [status, session, router, id]);

  const fetchMemberData = async () => {
    try {
      setIsLoading(true);
      const response = await fetch(`/api/members/${id}`);
      if (response.ok) {
        const data = await response.json();
        setMember(data.data);
        setProfilePhotoPreviewUrl(data.data.profilePhoto?.url);
        setFormData({
          displayName: data.data.displayName || '',
          slug: data.data.slug || '',
          instrument: data.data.instrument || '',
          role: data.data.role || '',
          currentSchool: data.data.currentSchool || '',
          biography: data.data.biography || '',
          personalDesc: data.data.personalDesc || '',
          isPublic: data.data.isPublic || true,
          status: data.data.status || 'ACTIVE',
          profilePhotoId: data.data.profilePhotoId || '',
          profilePhotoPositionX: data.data.profilePhotoPositionX ?? 50,
          profilePhotoPositionY: data.data.profilePhotoPositionY ?? 50,
          canUploadMemories: data.data.user?.canUploadMemories !== false,
        });
      } else {
        router.push('/admin/members');
      }
    } catch (error) {
      console.error('Error fetching member:', error);
      router.push('/admin/members');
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
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/members/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update member');
      }

      const data = await response.json();
      setMember(data.data);
      setSuccess('Member updated successfully!');
      
      // Refresh the page to show updated data
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordReset = async (mode: 'initial' | 'new') => {
    setError(null);
    setSuccess(null);

    if (mode === 'new' && resetPassword.length < 8) {
      setError('Temporary passwords must be at least 8 characters.');
      return;
    }

    const confirmation =
      mode === 'initial'
        ? 'Reset this member to the shared initial password? They will have to change it at their next sign-in.'
        : 'Set this temporary password for the member? They will have to change it at their next sign-in.';
    if (!window.confirm(confirmation)) return;

    setIsResettingPassword(true);
    try {
      const response = await fetch(`/api/members/${id}/password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'initial'
            ? { mode }
            : { mode, newPassword: resetPassword }
        ),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to reset the member password.');
      }

      setResetPassword('');
      setSuccess(result.message || 'Password reset. The member must change it at next sign-in.');
    } catch (resetError) {
      setError(
        resetError instanceof Error
          ? resetError.message
          : 'An error occurred while resetting the password.'
      );
    } finally {
      setIsResettingPassword(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading..." />;
  }

  if (!session?.user || session.user.role !== 'ADMIN') {
    return null;
  }

  if (!member) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="text-center">
          <h2 className="text-2xl font-display text-ink mb-4">Member Not Found</h2>
          <Button variant="outline" asChild>
            <Link href="/admin/members">Back to Members</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10 px-4 md:px-8">
        <div className="container mx-auto px-4">
          {/* Back Button */}
          <Button variant="glass" size="sm" asChild className="mb-8">
            <Link href="/admin/members">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Members
            </Link>
          </Button>

          <div className="grid gap-8 md:grid-cols-3">
            {/* Sidebar */}
            <div className="md:col-span-1">
              <Card variant="glass" className="p-6 sticky top-24">
                <div className="text-center">
                  <div className="flex justify-center mb-4">
                    <ProfilePhotoUploadField
                      value={formData.profilePhotoId}
                      previewUrl={profilePhotoPreviewUrl}
                      positionX={formData.profilePhotoPositionX}
                      positionY={formData.profilePhotoPositionY}
                      onMediaChange={(profilePhotoId, url) => {
                        setFormData((prev) => ({
                          ...prev,
                          profilePhotoId,
                          profilePhotoPositionX: 50,
                          profilePhotoPositionY: 50,
                        }));
                        setProfilePhotoPreviewUrl(url);
                      }}
                      onPositionChange={(profilePhotoPositionX, profilePhotoPositionY) => {
                        setFormData((prev) => ({ ...prev, profilePhotoPositionX, profilePhotoPositionY }));
                      }}
                    />
                  </div>
                  <h2 className="text-xl font-bold text-ink">{member.displayName}</h2>
                  <p className="text-ink/60">@{member.user.username}</p>
                  
                  <div className="flex flex-wrap gap-2 justify-center mt-4">
                    {member.instrument && (
                      <Badge variant="glass">
                        <span className="text-ink/80">{member.instrument}</span>
                      </Badge>
                    )}
                    {member.role && (
                      <Badge variant="glass">
                        <span className="text-ink/80">{member.role}</span>
                      </Badge>
                    )}
                    {member.currentSchool && (
                      <Badge variant="glass">
                        <span className="text-ink/80">{member.currentSchool}</span>
                      </Badge>
                    )}
                  </div>
                </div>
                
                <div className="mt-6 pt-6 border-t border-ink/15">
                  <h3 className="text-ink/80 text-sm mb-4">Member Info</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-ink/60">Status</span>
                      <Badge 
                        variant={member.status === 'ACTIVE' ? 'default' : 'subtle'}
                        className={member.status === 'ACTIVE' ? 'bg-green-500 text-black' : 'bg-yellow-500 text-black'}
                      >
                        {member.status}
                      </Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink/60">Visibility</span>
                      <span className="text-ink">{member.isPublic ? 'Public' : 'Private'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-ink/60">Joined</span>
                      <span className="text-ink/70">{new Date(member.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </Card>
            </div>

            {/* Main Form */}
            <div className="md:col-span-2">
              <Card variant="glass" className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <h1 className="text-2xl font-bold text-ink">Edit Member</h1>
                  <div className="flex gap-2">
                    <Button variant="glass" onClick={() => router.push('/admin/members')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" onClick={handleSubmit} disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Saving...' : 'Save Changes'}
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
                  {/* Profile Information */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">Profile Information</h2>
                    
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="displayName">Display Name *</Label>
                        <Input
                          id="displayName"
                          name="displayName"
                          value={formData.displayName}
                          onChange={handleChange}
                          placeholder="John Doe"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="slug">Profile URL Slug *</Label>
                        <Input
                          id="slug"
                          name="slug"
                          value={formData.slug}
                          onChange={handleChange}
                          placeholder="john-doe"
                          required
                        />
                        <p className="text-ink/45 text-sm">Lowercase letters, numbers, hyphens only</p>
                      </div>
                    </div>

                    <div className="grid gap-6 md:grid-cols-2 mt-4">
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
                    </div>

                    <div className="space-y-2 mt-4">
                      <Label htmlFor="currentSchool">Current School/Institution</Label>
                      <Input
                        id="currentSchool"
                        name="currentSchool"
                        value={formData.currentSchool}
                        onChange={handleChange}
                        placeholder="Where the member is currently studying"
                      />
                    </div>
                  </div>

                  {/* About */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-4">About</h2>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="biography">Biography</Label>
                        <Textarea
                          id="biography"
                          name="biography"
                          value={formData.biography}
                          onChange={handleChange}
                          placeholder="Tell us about this member's musical journey..."
                          rows={5}
                        />
                        <p className="text-ink/45 text-sm">Max 5000 characters</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="personalDesc">In Their Words (Public Note)</Label>
                        <Textarea
                          id="personalDesc"
                          name="personalDesc"
                          value={formData.personalDesc}
                          onChange={handleChange}
                          placeholder="A short message, thought, or words of inspiration"
                          rows={3}
                          maxLength={1000}
                        />
                        <p className="text-ink/45 text-sm">Max 1000 characters</p>
                      </div>
                    </div>
                  </div>

                  {/* Password reset */}
                  <div className="pb-6 border-b border-ink/15">
                    <h2 className="text-lg font-semibold text-ink mb-2">Password Reset</h2>
                    <p className="text-sm text-ink/55 mb-4">
                      Resetting requires the member to choose a new password at their next sign-in.
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <Button
                        type="button"
                        variant="glass"
                        onClick={() => handlePasswordReset('initial')}
                        disabled={isResettingPassword || !member.user?.hasInitialPassword}
                      >
                        Reset to Initial Password
                      </Button>
                      {!member.user?.hasInitialPassword && (
                        <span className="text-sm text-ink/50">
                          No initial password is stored for this account.
                        </span>
                      )}
                    </div>
                    <div className="mt-5 grid gap-3 md:grid-cols-[1fr_auto]">
                      <div className="space-y-2">
                        <Label htmlFor="temporaryPassword">New temporary password</Label>
                        <PasswordInput
                          id="temporaryPassword"
                          value={resetPassword}
                          onChange={(event) => setResetPassword(event.target.value)}
                          minLength={8}
                          maxLength={128}
                          autoComplete="new-password"
                          placeholder="At least 8 characters"
                        />
                      </div>
                      <Button
                        type="button"
                        className="self-end"
                        onClick={() => handlePasswordReset('new')}
                        disabled={isResettingPassword || resetPassword.length < 8}
                      >
                        {isResettingPassword ? 'Resetting...' : 'Set Temporary Password'}
                      </Button>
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
                          <SelectItem value="ACTIVE">Active</SelectItem>
                          <SelectItem value="INACTIVE">Inactive</SelectItem>
                          <SelectItem value="PENDING">Pending</SelectItem>
                          <SelectItem value="SUSPENDED">Suspended</SelectItem>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="isPublic">Profile Visibility</Label>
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
                    <div className="mt-5">
                      <label htmlFor="canUploadMemories" className="flex items-center gap-2 text-sm text-ink">
                        <Checkbox
                          id="canUploadMemories"
                          name="canUploadMemories"
                          checked={formData.canUploadMemories}
                          onChange={handleChange}
                        />
                        Allow this member to upload memories
                      </label>
                      <p className="mt-1 text-sm text-ink/50">
                        Members can upload memories by default. Published uploads appear on the site immediately.
                      </p>
                    </div>
                  </div>

                  {/* Submit */}
                  <div className="flex gap-2 pt-6">
                    <Button variant="glass" onClick={() => router.push('/admin/members')}>
                      <X className="w-4 h-4 mr-2" />
                      Cancel
                    </Button>
                    <Button variant="default" type="submit" disabled={isSubmitting}>
                      <Save className="w-4 h-4 mr-2" />
                      {isSubmitting ? 'Saving...' : 'Save Changes'}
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
