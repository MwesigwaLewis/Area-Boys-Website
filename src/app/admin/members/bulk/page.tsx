'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, Users } from 'lucide-react';
import { Button, Card, Label, PasswordInput, Textarea } from '@/components/ui';

interface CreatedMember {
  username: string;
  displayName: string;
  instrument?: string;
}

export default function BulkAddMembersPage() {
  const router = useRouter();
  const [memberLines, setMemberLines] = useState('');
  const [password, setPassword] = useState('');
  const [created, setCreated] = useState<CreatedMember[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setCreated([]);

    const members = memberLines
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const separator = line.indexOf('|');
        return separator === -1
          ? { displayName: line }
          : {
              displayName: line.slice(0, separator).trim(),
              instrument: line.slice(separator + 1).trim(),
            };
      });

    if (members.length === 0) {
      setError('Enter at least one member name.');
      return;
    }

    if (members.length > 100) {
      setError('Create up to 100 accounts per batch.');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/members/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ members, password }),
      });
      const result = await response.json();

      if (result.data?.created) {
        setCreated(result.data.created);
      }
      if (!response.ok) {
        throw new Error(result.error || 'Failed to create member accounts.');
      }

      setMemberLines('');
      setPassword('');
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'An error occurred while creating member accounts.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="container mx-auto max-w-3xl px-4">
        <Button variant="glass" size="sm" asChild className="mb-8">
          <Link href="/admin/members">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Members
          </Link>
        </Button>

        <Card variant="glass" className="p-8">
          <div className="mb-6 flex items-center gap-3">
            <Users className="h-7 w-7 text-stamp" />
            <div>
              <h1 className="text-2xl font-bold text-ink">Bulk Add Members</h1>
              <p className="text-sm text-ink/60">
                Usernames and profile links are generated from each name.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/10 p-4">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {created.length > 0 && (
            <div className="mb-6 rounded-lg border border-green-500/20 bg-green-500/10 p-4">
              <h2 className="mb-3 font-semibold text-ink">
                Created {created.length} account{created.length === 1 ? '' : 's'}
              </h2>
              <ul className="space-y-2 text-sm text-ink/80">
                {created.map((member) => (
                  <li key={member.username}>
                    <span className="font-medium">{member.displayName}</span>
                    {member.instrument ? ` - ${member.instrument}` : ''}: @{member.username}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-ink/60">
                Share these usernames and the batch password with their members.
                They must change it when they first sign in.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="members">Members</Label>
              <Textarea
                id="members"
                value={memberLines}
                onChange={(event) => setMemberLines(event.target.value)}
                placeholder={'Alex Smith | Guitar, Vocals\nJamie Jones | Vocals\nTaylor Lee | Drums'}
                rows={9}
                required
              />
              <p className="text-sm text-ink/55">
                One member per line: <code>Name | Instrument(s)</code>. Separate multiple instruments with commas; the instrument is optional.
                Duplicate names receive unique usernames and profile links.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="shared-password">Shared initial password</Label>
              <PasswordInput
                id="shared-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
              <p className="text-sm text-ink/55">
                At least 8 characters. Every account in this batch starts with this password
                and must replace it before using the site.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Creating accounts...' : 'Create Accounts'}
              </Button>
              <Button
                type="button"
                variant="glass"
                onClick={() => router.push('/admin/members')}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  );
}
