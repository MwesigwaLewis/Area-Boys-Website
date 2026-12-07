'use client';

import { useState, useEffect } from 'react';
import { z } from 'zod';
import { Card, Button, Input, Textarea, Label } from '@/components/ui';
import { formatRelativeDate } from '@/lib/utils';
import { ChevronLeft, ChevronRight, User, Clock, Send } from 'lucide-react';
import { useSession } from 'next-auth/react';

const guestbookReplySchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().nullable().optional(),
  message: z.string(),
  isApproved: z.boolean(),
  isPublic: z.boolean(),
  createdAt: z.union([z.string(), z.date()]),
});

const guestbookEntrySchema = guestbookReplySchema.extend({
  replies: z.array(guestbookReplySchema).optional(),
});

const guestbookResponseSchema = z.object({
  success: z.literal(true),
  data: z.array(guestbookEntrySchema),
});

type GuestbookEntry = z.infer<typeof guestbookEntrySchema>;

interface GuestbookProps {
  entries: GuestbookEntry[];
  allowSubmissions?: boolean;
}

export default function Guestbook({
  entries: initialEntries = [],
  allowSubmissions = true,
}: GuestbookProps) {
  const { data: session } = useSession();
  const [entries, setEntries] = useState<GuestbookEntry[]>(initialEntries);
  const [newEntry, setNewEntry] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingEntries, setIsLoadingEntries] = useState(initialEntries.length === 0);
  const [entriesError, setEntriesError] = useState<string | null>(null);
  const [entriesReloadKey, setEntriesReloadKey] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Keep the displayed name aligned with the signed-in account; email stays optional.
  useEffect(() => {
    if (session?.user) {
      setNewEntry((prev) => ({
        ...prev,
        name: session.user.username,
      }));
    }
  }, [session]);

  useEffect(() => {
    let active = true;
    const loadEntries = async () => {
      setIsLoadingEntries(true);
      setEntriesError(null);
      try {
        const response = await fetch('/api/guestbook', { cache: 'no-store' });
        const payload: unknown = await response.json();
        if (!response.ok) {
          const errorPayload = z.object({ error: z.string().optional() }).safeParse(payload);
          throw new Error(errorPayload.success && errorPayload.data.error
            ? errorPayload.data.error
            : 'Could not load guestbook messages.');
        }

        const parsed = guestbookResponseSchema.safeParse(payload);
        if (!parsed.success) throw new Error('The server returned invalid guestbook data.');
        if (active) {
          const fetchedEntries = parsed.data.data;
          const fetchedIds = new Set(fetchedEntries.map((entry) => entry.id));
          setEntries((current) => [
            ...fetchedEntries,
            ...current.filter((entry) => !fetchedIds.has(entry.id)),
          ]);
          setCurrentPage(1);
        }
      } catch (loadError) {
        if (active) {
          setEntriesError(loadError instanceof Error ? loadError.message : 'Could not load guestbook messages.');
        }
      } finally {
        if (active) setIsLoadingEntries(false);
      }
    };

    void loadEntries();
    return () => {
      active = false;
    };
  }, [entriesReloadKey]);

  const displayEntries = entries.filter((entry) => entry.isPublic);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!newEntry.name.trim() || !newEntry.message.trim()) {
      setError('Name and message are required');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEntry),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to submit entry');
      }

      const createdEntry = guestbookEntrySchema.safeParse(result.data);
      if (!createdEntry.success) throw new Error('The server returned invalid guestbook data.');
      setEntries((current) => [
        createdEntry.data,
        ...current.filter((entry) => entry.id !== createdEntry.data.id),
      ]);
      setCurrentPage(1);
      setNewEntry((prev) => ({ ...prev, message: '' }));
      setSuccess(result.message || 'Your message is now live in the guestbook.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit your message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sortedEntries = [...displayEntries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(sortedEntries.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const visibleEntries = sortedEntries.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-14 max-w-2xl">
          <p className="hand text-ballpoint text-xl mb-1">sign the register</p>
          <h2 className="text-4xl md:text-5xl text-ink">Guestbook</h2>
          <p className="text-ink/60 text-lg mt-3">Leave us a message or share your thoughts</p>
        </div>

        {/* Submit Form */}
        {allowSubmissions && (
          <Card variant="default" className="p-6 md:p-8 mb-16 max-w-2xl">
            <h3 className="text-2xl text-ink mb-6">Leave a Message</h3>

            {error && (
              <div className="p-3 border-2 border-stamp bg-stamp-light mb-6">
                <p className="text-stamp text-sm">{error}</p>
              </div>
            )}

            {success && (
              <div className="p-3 border-2 border-uniform bg-uniform-light mb-6">
                <p className="text-uniform text-sm">{success}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-ink/70 text-xs font-display uppercase tracking-wider">
                    Name {session ? `(logged in as ${session.user.username})` : ''}
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    value={newEntry.name}
                    onChange={(e) => setNewEntry({ ...newEntry, name: e.target.value })}
                    placeholder="Your name"
                    disabled={isSubmitting || !!session}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-ink/70 text-xs font-display uppercase tracking-wider">Email (optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newEntry.email}
                    onChange={(e) => setNewEntry({ ...newEntry, email: e.target.value })}
                    placeholder="your@email.com"
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="message" className="text-ink/70 text-xs font-display uppercase tracking-wider">Message</Label>
                <Textarea
                  id="message"
                  value={newEntry.message}
                  onChange={(e) => setNewEntry({ ...newEntry, message: e.target.value })}
                  placeholder="Share your thoughts, memories, or well-wishes..."
                  rows={5}
                  disabled={isSubmitting}
                  required
                />
              </div>
              <Button type="submit" disabled={isSubmitting} className="w-full md:w-auto">
                {isSubmitting ? (
                  'Submitting...'
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" />
                    Submit Message
                  </>
                )}
              </Button>
            </form>
          </Card>
        )}

        {/* Entries List — register rows */}
        {entriesError && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-stamp/30 bg-stamp/5 p-3 text-sm text-stamp">
            <p>{entriesError}</p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEntriesReloadKey((key) => key + 1)}
            >
              Retry loading messages
            </Button>
          </div>
        )}
        <div>
          {sortedEntries.length === 0 ? (
            <p className="text-ink/40 text-sm">
              {isLoadingEntries
                ? 'Loading messages...'
                : entriesError
                  ? 'Guestbook messages are temporarily unavailable.'
                  : 'No messages yet. Be the first to sign the register.'}
            </p>
          ) : (
            <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleEntries.map((entry) => (
                <Card key={entry.id} variant="default" className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-full bg-uniform-light border border-uniform/30 flex items-center justify-center shrink-0">
                      <User className="w-5 h-5 text-uniform" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <h4 className="text-ink font-medium">{entry.name}</h4>
                        <span className="text-ink/40 text-xs flex items-center gap-1 shrink-0">
                          <Clock className="w-3.5 h-3.5" />
                          {formatRelativeDate(entry.createdAt)}
                        </span>
                      </div>
                      <p className="text-ink/70 text-sm whitespace-pre-wrap leading-relaxed">{entry.message}</p>
                    </div>
                  </div>

                  {entry.replies && entry.replies.length > 0 && (
                    <div className="mt-5 ml-14 space-y-4 border-l-2 border-rule pl-4">
                      {entry.replies.map((reply) => (
                        <div key={reply.id} className="flex items-start gap-3">
                          <div className="w-8 h-8 rounded-full bg-ballpoint-light border border-ballpoint/30 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-ballpoint" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <h5 className="text-ink/80 font-medium text-sm">{reply.name}</h5>
                              <span className="text-ink/35 text-xs shrink-0">{formatRelativeDate(reply.createdAt)}</span>
                            </div>
                            <p className="text-ink/60 text-sm whitespace-pre-wrap">{reply.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>

        {sortedEntries.length > 0 && (
          <nav className="mt-6 flex w-full flex-wrap items-center justify-between gap-3" aria-label="Guestbook pages">
            <p className="text-sm text-ink/55">
              Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sortedEntries.length)} of {sortedEntries.length}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={safePage === 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                aria-label="Previous guestbook page"
              >
                <ChevronLeft className="h-4 w-4 sm:mr-1" />
                <span className="hidden sm:inline">Previous</span>
              </Button>
              <span className="min-w-20 text-center text-xs text-ink/55">
                Page {safePage} of {totalPages}
              </span>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                aria-label="Next guestbook page"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4 sm:ml-1" />
              </Button>
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}
