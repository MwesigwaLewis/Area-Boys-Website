'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { Check, Eye, EyeOff, MessageSquareReply, Trash2, X } from 'lucide-react';
import { Button, Card, Checkbox, Label, LoadingScreen, Textarea } from '@/components/ui';
import { formatDate, formatRelativeDate } from '@/lib/utils';

const replySchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable().optional(),
  message: z.string(),
  isApproved: z.boolean(),
  isPublic: z.boolean(),
  createdAt: z.string(),
});

const entrySchema = replySchema.extend({
  replies: z.array(replySchema).optional(),
});

const entriesSchema = z.array(entrySchema);
type GuestbookEntry = z.infer<typeof entrySchema>;
type GuestbookReply = z.infer<typeof replySchema>;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

async function sendRequest(
  url: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: Record<string, unknown>
): Promise<void> {
  const response = await fetch(url, {
    method,
    ...(body ? {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    } : {}),
  });
  const payload: unknown = await response.json();
  const result = asRecord(payload);
  if (!response.ok || result?.success !== true) {
    throw new Error(typeof result?.error === 'string' ? result.error : 'The request failed.');
  }
}

export default function AdminGuestbookPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    const response = await fetch('/api/guestbook', { cache: 'no-store' });
    const payload: unknown = await response.json();
    const result = asRecord(payload);
    if (!response.ok || result?.success !== true) {
      throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to load guestbook entries.');
    }

    const parsed = entriesSchema.safeParse(result.data);
    if (!parsed.success) throw new Error('Guestbook data returned by the server is invalid.');
    setEntries(parsed.data);
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/admin/login');
      return;
    }
    if (status !== 'authenticated') return;
    if (session?.user?.role !== 'ADMIN') {
      router.replace('/member/dashboard');
      return;
    }

    let active = true;
    setIsLoading(true);
    loadEntries()
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadEntries, router, session?.user?.role, status]);

  const refresh = async () => {
    await loadEntries();
    setError(null);
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading guestbook..." />;
  }

  if (!session?.user || session.user.role !== 'ADMIN') return null;

  const pendingCount = entries.filter((entry) => !entry.isApproved).length;

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <p className="hand text-ballpoint text-xl mb-1">messages from the community</p>
          <h1 className="text-3xl md:text-4xl font-display text-ink">Guestbook moderation</h1>
          <p className="text-ink/55 mt-2">
            Review submissions, control what is public, and reply as the site team.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-4 border border-stamp/30 bg-stamp/5 text-stamp mb-6">
            <p>{error}</p>
            <Button type="button" variant="glass" size="sm" className="mt-3" onClick={() => {
              setError(null);
              setIsLoading(true);
              loadEntries()
                .catch((loadError: unknown) => setError(getErrorMessage(loadError)))
                .finally(() => setIsLoading(false));
            }}>
              Try again
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-3 mb-6 text-sm">
          <span className="px-3 py-1 border border-ink/20 text-ink/65">{entries.length} messages</span>
          <span className="px-3 py-1 border border-stamp/30 text-stamp">{pendingCount} awaiting approval</span>
        </div>

        {entries.length === 0 ? (
          <Card variant="default" className="p-8 text-center text-ink/55">No guestbook messages yet.</Card>
        ) : (
          <div className="space-y-5">
            {entries.map((entry) => (
              <GuestbookEntryCard key={entry.id} entry={entry} onChanged={refresh} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function GuestbookEntryCard({
  entry,
  onChanged,
}: {
  entry: GuestbookEntry;
  onChanged: () => Promise<void>;
}) {
  const [reply, setReply] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsReplying(true);
    setError(null);
    try {
      await sendRequest(`/api/guestbook/${encodeURIComponent(entry.id)}/replies`, 'POST', { message: reply });
      setReply('');
      await onChanged();
    } catch (replyError) {
      setError(getErrorMessage(replyError));
    } finally {
      setIsReplying(false);
    }
  };

  const deleteEntry = async () => {
    if (!window.confirm(`Delete the message from ${entry.name}, including its replies?`)) return;
    setIsDeleting(true);
    setError(null);
    try {
      await sendRequest(`/api/guestbook/${encodeURIComponent(entry.id)}`, 'DELETE');
      await onChanged();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Card variant="default" className="p-5 md:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 className="text-lg font-medium text-ink">{entry.name}</h2>
            <time className="text-xs text-ink/45" dateTime={entry.createdAt} title={formatDate(entry.createdAt)}>
              {formatRelativeDate(entry.createdAt)}
            </time>
          </div>
          {entry.email && <a className="text-xs text-ballpoint underline" href={`mailto:${entry.email}`}>{entry.email}</a>}
          <p className="mt-3 text-ink/75 text-sm whitespace-pre-wrap leading-relaxed">{entry.message}</p>
        </div>
        <Button type="button" variant="glass" size="sm" onClick={deleteEntry} disabled={isDeleting} aria-label={`Delete message from ${entry.name}`}>
          <Trash2 className="w-4 h-4 mr-2" /> {isDeleting ? 'Deleting...' : 'Delete'}
        </Button>
      </div>

      <EntryStatusControls entry={entry} onChanged={onChanged} />

      {entry.replies && entry.replies.length > 0 && (
        <div className="ml-2 md:ml-6 mt-5 border-l-2 border-rule pl-4 space-y-4">
          {entry.replies.map((item) => (
            <ReplyModerationRow key={item.id} reply={item} onChanged={onChanged} />
          ))}
        </div>
      )}

      <form onSubmit={createReply} className="mt-6 pt-5 border-t border-ink/15">
        <Label htmlFor={`guestbook-reply-${entry.id}`} className="flex items-center gap-2 text-sm text-ink mb-2">
          <MessageSquareReply className="w-4 h-4" /> Reply as site team
        </Label>
        <div className="flex flex-col sm:flex-row gap-3">
          <Textarea
            id={`guestbook-reply-${entry.id}`}
            value={reply}
            maxLength={2000}
            rows={2}
            required
            placeholder="Write a reply..."
            onChange={(event) => setReply(event.target.value)}
            disabled={isReplying}
          />
          <Button type="submit" className="sm:self-end" disabled={isReplying || !reply.trim()}>
            {isReplying ? 'Sending...' : 'Send reply'}
          </Button>
        </div>
      </form>

      {error && <p role="alert" className="mt-3 text-sm text-stamp">{error}</p>}
    </Card>
  );
}

function EntryStatusControls({
  entry,
  onChanged,
}: {
  entry: GuestbookEntry | GuestbookReply;
  onChanged: () => Promise<void>;
}) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateStatus = async (field: 'isApproved' | 'isPublic', value: boolean) => {
    setIsSaving(true);
    setError(null);
    try {
      await sendRequest(`/api/guestbook/${encodeURIComponent(entry.id)}`, 'PATCH', { [field]: value });
      await onChanged();
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-ink/10 pt-4">
      <label className="flex items-center gap-2 text-sm text-ink/70">
        <Checkbox checked={entry.isApproved} disabled={isSaving} onChange={(event) => updateStatus('isApproved', event.target.checked)} />
        Approved
        {entry.isApproved ? <Check className="w-3.5 h-3.5 text-uniform" /> : <X className="w-3.5 h-3.5 text-stamp" />}
      </label>
      <label className="flex items-center gap-2 text-sm text-ink/70">
        <Checkbox checked={entry.isPublic} disabled={isSaving} onChange={(event) => updateStatus('isPublic', event.target.checked)} />
        Public
        {entry.isPublic ? <Eye className="w-3.5 h-3.5 text-uniform" /> : <EyeOff className="w-3.5 h-3.5 text-stamp" />}
      </label>
      {error && <span role="alert" className="text-xs text-stamp">{error}</span>}
    </div>
  );
}

function ReplyModerationRow({
  reply,
  onChanged,
}: {
  reply: GuestbookReply;
  onChanged: () => Promise<void>;
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const deleteReply = async () => {
    if (!window.confirm(`Delete the reply from ${reply.name}?`)) return;
    setIsDeleting(true);
    setError(null);
    try {
      await sendRequest(`/api/guestbook/${encodeURIComponent(reply.id)}`, 'DELETE');
      await onChanged();
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="border-b border-ink/10 pb-4 last:border-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink">{reply.name} <span className="font-normal text-ink/45">· {formatRelativeDate(reply.createdAt)}</span></p>
          <p className="text-sm text-ink/65 mt-1 whitespace-pre-wrap">{reply.message}</p>
        </div>
        <Button type="button" variant="glass" size="sm" onClick={deleteReply} disabled={isDeleting} aria-label={`Delete reply from ${reply.name}`}>
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
      <EntryStatusControls entry={reply} onChanged={onChanged} />
      {error && <p role="alert" className="mt-2 text-xs text-stamp">{error}</p>}
    </div>
  );
}
