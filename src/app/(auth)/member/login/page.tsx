'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { ArrowLeft, Music } from 'lucide-react';
import { Button, Card, Input, Label, PasswordInput } from '@/components/ui';

interface LoginFormState {
  username: string;
  password: string;
  isLoading: boolean;
  error: string | null;
}

function getSafeCallbackUrl(): string {
  const requestedUrl = new URLSearchParams(window.location.search).get('callbackUrl');
  if (!requestedUrl) return '/';

  try {
    const destination = new URL(requestedUrl, window.location.origin);
    if (destination.origin !== window.location.origin) return '/';
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return '/';
  }
}

export default function MemberLoginPage() {
  const [form, setForm] = useState<LoginFormState>({
    username: '',
    password: '',
    isLoading: false,
    error: null,
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value, error: null }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForm((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await signIn('credentials', {
        username: form.username,
        password: form.password,
        redirect: false,
        callbackUrl: getSafeCallbackUrl(),
      });

      if (result?.error) {
        setForm((prev) => ({
          ...prev,
          isLoading: false,
          error: result.error === 'CredentialsSignin'
            ? 'Invalid username or password'
            : result.error ?? 'Something went wrong. Please try again.',
        }));
      } else if (result?.url) {
        window.location.assign(result.url);
      } else {
        setForm((prev) => ({
          ...prev,
          isLoading: false,
          error: 'Unable to sign in right now. Please try again.',
        }));
      }
    } catch {
      setForm((prev) => ({
        ...prev,
        isLoading: false,
        error: 'An unexpected error occurred. Please try again.',
      }));
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 text-sm text-ink/60 hover:text-ballpoint">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to the public site
        </Link>

        <Card className="p-6 sm:p-8">
          <div className="mb-8 text-center">
            <div className="stamp mx-auto mb-4 flex h-14 w-14 items-center justify-center text-stamp">
              <Music className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mb-2 font-display text-2xl text-ink">Sign in</h1>
            <p className="text-sm text-ink/60">Enter your account details to continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" aria-busy={form.isLoading}>
            {form.error && (
              <p role="alert" className="border border-stamp/30 bg-stamp/5 p-3 text-sm text-stamp">
                {form.error}
              </p>
            )}

            <div className="space-y-2">
              <Label htmlFor="username">Username or email</Label>
              <Input
                id="username"
                name="username"
                type="text"
                value={form.username}
                onChange={handleChange}
                placeholder="Enter your username or email"
                className="placeholder:text-ink/55"
                required
                autoComplete="username"
                autoFocus
                disabled={form.isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <PasswordInput
                id="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="placeholder:text-ink/55"
                required
                autoComplete="current-password"
                disabled={form.isLoading}
              />
            </div>

            <Button type="submit" size="lg" className="w-full disabled:opacity-80" disabled={form.isLoading || !form.username || !form.password}>
              {form.isLoading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-paper-white border-t-transparent" aria-hidden="true" />
                  Signing in...
                </span>
              ) : (
                'Sign in'
              )}
            </Button>
          </form>

          <div className="mt-6 border-t border-ink/15 pt-5 text-center text-sm text-ink/55">
            <p>Need help signing in? Contact Lewis.</p>
          </div>
        </Card>
      </div>
    </main>
  );
}
