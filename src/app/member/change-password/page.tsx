'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { AlertCircle, KeyRound } from 'lucide-react';
import { Button, Card, Label, LoadingScreen, PasswordInput } from '@/components/ui';

export default function ChangePasswordPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const isFirstPasswordChange = session?.user?.mustChangePassword === true;

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/member/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'MEMBER') {
      router.replace(session?.user?.role === 'ADMIN' ? '/admin/dashboard' : '/member/login');
    }
  }, [status, session, router]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (newPassword.length < 8) {
      setError('Your new password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.');
      return;
    }
    if (!isFirstPasswordChange && newPassword === currentPassword) {
      setError('Choose a password different from your temporary password.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/members/me/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(isFirstPasswordChange ? {} : { currentPassword }),
          newPassword,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Failed to update your password.');
      }

      // Passing data makes NextAuth POST the session update and refresh JWT claims.
      const updatedSession = await update({});
      if (!updatedSession || updatedSession.user.mustChangePassword) {
        throw new Error('Password changed, but your session could not be refreshed. Please reload this page.');
      }
      router.replace('/member/dashboard');
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'An error occurred while updating your password.'
      );
      setIsSaving(false);
    }
  };

  if (status === 'loading' || status === 'unauthenticated' || session?.user?.role !== 'MEMBER') {
    return <LoadingScreen message="Loading..." />;
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-12">
      <Card variant="glass" className="w-full max-w-lg p-8">
        <div className="mb-6 flex items-center gap-3">
          <KeyRound className="h-7 w-7 text-stamp" />
          <div>
            <h1 className="text-2xl font-bold text-ink">Change your password</h1>
            <p className="mt-1 text-sm text-ink/60">
              You must choose a personal password before continuing.
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            {isFirstPasswordChange && (
              <p className="text-sm text-ink/55">
                You&apos;ve signed in with your temporary password. Choose a new password to continue.
              </p>
            )}
            {!isFirstPasswordChange && (
              <>
                <Label htmlFor="currentPassword">Current password</Label>
                <PasswordInput
                  id="currentPassword"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="newPassword">New password</Label>
            <PasswordInput
              id="newPassword"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <PasswordInput
              id="confirmPassword"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              required
            />
          </div>
          <p className="text-sm text-ink/55">
            After saving, you&apos;ll continue to your member dashboard.
          </p>
          <Button type="submit" className="w-full" disabled={isSaving}>
            {isSaving ? 'Updating password...' : 'Save new password'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
