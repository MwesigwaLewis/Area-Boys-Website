'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, PasswordInput } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { Save, X, KeyRound, AlertCircle } from 'lucide-react';

export default function MemberSettingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [accountEmail, setAccountEmail] = useState('');
  const [isEmailLoading, setIsEmailLoading] = useState(true);
  const [isEmailSaving, setIsEmailSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/member/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'MEMBER') {
      router.push('/admin/dashboard');
    } else {
      setIsLoading(false);
    }
  }, [status, session, router]);

  useEffect(() => {
    if (status !== 'authenticated' || session?.user?.role !== 'MEMBER') return;

    let isCurrent = true;
    const fetchAccountEmail = async () => {
      try {
        const response = await fetch('/api/members/me/email');
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Failed to load email address');
        }
        if (isCurrent) setAccountEmail(data.data.email || '');
      } catch (err) {
        if (isCurrent) {
          setEmailError(err instanceof Error ? err.message : 'Failed to load email address');
        }
      } finally {
        if (isCurrent) setIsEmailLoading(false);
      }
    };

    void fetchAccountEmail();
    return () => {
      isCurrent = false;
    };
  }, [status, session?.user?.role]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailSuccess(null);
    setIsEmailSaving(true);

    try {
      const response = await fetch('/api/members/me/email', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: accountEmail }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update email address');
      }

      setAccountEmail(data.data.email || '');
      setEmailSuccess(data.message || 'Email address updated successfully');
    } catch (err) {
      setEmailError(err instanceof Error ? err.message : 'Failed to update email address');
    } finally {
      setIsEmailSaving(false);
    }
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAccountEmail(e.target.value);
    setEmailError(null);
    setEmailSuccess(null);
  };

  const handleSubmitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (formData.newPassword !== formData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    if (formData.newPassword.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    setIsSaving(true);

    try {
      const response = await fetch('/api/members/me/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update password');
      }

      setSuccess('Password updated successfully!');
      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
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
          <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Loading Settings...</p>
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
        <header className="mb-8">
          <p className="hand mb-1 text-xl text-ballpoint">your member workspace</p>
          <h1 className="text-3xl text-ink md:text-4xl">Account settings</h1>
          <p className="mt-2 text-sm text-ink/55">
            Manage your sign-in details and keep your account secure.
          </p>
        </header>

        <div className="mb-6 grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
          <Card className="p-5 md:p-6">
            <h2 className="mb-4 text-lg text-ink">Account information</h2>
            <dl className="divide-y divide-ink/10">
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-ink/55">Username</dt>
                <dd className="break-all text-right font-medium text-ink">{session.user.username}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-ink/55">Role</dt>
                <dd className="text-right font-medium text-ink">{session.user.role}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-3">
                <dt className="text-sm text-ink/55">Last login</dt>
                <dd className="text-right font-medium text-ink">
                  {session.user.lastLogin ? formatDate(session.user.lastLogin) : 'Never'}
                </dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5 md:p-6">
            <h2 className="mb-1 text-lg text-ink">Email address</h2>
            <p className="mb-5 text-sm text-ink/55">
              Sign in with your username or email. Email is optional.
            </p>
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="accountEmail">Email address</Label>
                <Input
                  id="accountEmail"
                  name="email"
                  type="email"
                  value={accountEmail}
                  onChange={handleEmailChange}
                  placeholder={isEmailLoading ? 'Loading email...' : 'Enter your email address'}
                  autoComplete="email"
                  maxLength={254}
                  disabled={isEmailLoading || isEmailSaving}
                />
                <p className="text-xs text-ink/45">Leave blank to remove your email address.</p>
              </div>
              {emailError && <p role="alert" className="text-sm text-stamp">{emailError}</p>}
              {emailSuccess && <p role="status" className="text-sm text-uniform">{emailSuccess}</p>}
              <Button type="submit" disabled={isEmailLoading || isEmailSaving}>
                {isEmailSaving ? 'Saving...' : 'Save email'}
              </Button>
            </form>
          </Card>
        </div>

        <Card className="p-5 md:p-6">
          <div className="mb-5 flex items-center gap-3 border-b border-ink/15 pb-4">
            <KeyRound className="h-5 w-5 text-ballpoint" />
            <div>
              <h2 className="text-lg text-ink">Change password</h2>
              <p className="mt-1 text-sm text-ink/55">Choose a strong password of at least 8 characters.</p>
            </div>
          </div>

          {error && (
            <p role="alert" className="mb-5 flex items-center gap-2 border border-stamp/25 bg-stamp/5 p-4 text-sm text-stamp">
              <AlertCircle className="h-5 w-5 shrink-0" />
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="mb-5 border border-uniform/25 bg-uniform/5 p-4 text-sm text-uniform">
              {success}
            </p>
          )}

          <form onSubmit={handleSubmitPassword} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <PasswordInput
                id="currentPassword"
                name="currentPassword"
                autoComplete="current-password"
                value={formData.currentPassword}
                onChange={handleChange}
                placeholder="Enter your current password"
                required
              />
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="newPassword">New password</Label>
                <PasswordInput
                  id="newPassword"
                  name="newPassword"
                  autoComplete="new-password"
                  minLength={8}
                  value={formData.newPassword}
                  onChange={handleChange}
                  placeholder="Enter new password"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm new password</Label>
                <PasswordInput
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  minLength={8}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm new password"
                  required
                />
              </div>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-ink/10 pt-5 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => router.push('/member/dashboard')}>
                <X className="mr-2 h-4 w-4" />
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                <Save className="mr-2 h-4 w-4" />
                {isSaving ? 'Updating...' : 'Update password'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </main>
  );
}
