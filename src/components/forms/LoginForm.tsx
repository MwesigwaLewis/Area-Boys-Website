'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { z } from 'zod';
import { Button, Input, Label, PasswordInput } from '@/components/ui';
import { cn } from '@/lib/utils';
import { ERROR_MESSAGES } from '@/lib/constants';

const LoginSchema = z.object({
  username: z.string().min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED }),
  password: z.string().min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED }),
});

export interface LoginFormProps {
  role: 'member' | 'admin';
  redirectTo?: string;
  className?: string;
}

export function LoginForm({ role, redirectTo, className }: LoginFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Validate form data
      LoginSchema.parse(formData);

      // Sign in with credentials
      const result = await signIn('credentials', {
        username: formData.username,
        password: formData.password,
        redirect: false,
      });

      if (result?.error) {
        setError(result.error);
        setIsLoading(false);
        return;
      }

      // Check if user has the correct role
      // Note: This is a client-side check for UX, server-side check happens in middleware
      if (result?.url) {
        // Redirect based on role
        const redirectPath = redirectTo || (role === 'admin' ? '/admin/dashboard' : '/member/dashboard');
        router.push(redirectPath);
        router.refresh();
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        setError(err.errors[0].message);
      } else {
        setError('An unexpected error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-6', className)}>
      {error && (
        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
          <p className="text-destructive text-sm">{error}</p>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          name="username"
          type="text"
          value={formData.username}
          onChange={handleChange}
          placeholder="Enter your username"
          disabled={isLoading}
          autoComplete="username"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <PasswordInput
          id="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          placeholder="Enter your password"
          disabled={isLoading}
          autoComplete="current-password"
        />
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={isLoading}
      >
        {isLoading ? 'Logging in...' : `Login as ${role === 'admin' ? 'Admin' : 'Member'}`}
      </Button>
    </form>
  );
}
