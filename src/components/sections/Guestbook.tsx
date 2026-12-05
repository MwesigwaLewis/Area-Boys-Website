'use client';

import { useState, useEffect } from 'react';
import { Card, Button, Input, Textarea, Label } from '@/components/ui';
import { cn, formatRelativeDate } from '@/lib/utils';
import { User, Clock, Send } from 'lucide-react';
import { useSession } from 'next-auth/react';

interface GuestbookEntry {
  id: string;
  name: string;
  email?: string | null;
  message: string;
  isApproved: boolean;
  isPublic: boolean;
  createdAt: Date;
  replies?: GuestbookEntry[];
}

interface GuestbookProps {
  entries: GuestbookEntry[];
  allowSubmissions?: boolean;
  requireApproval?: boolean;
}

export default function Guestbook({
  entries: initialEntries = [],
  allowSubmissions = true,
  requireApproval = false,
}: GuestbookProps) {
  const { data: session } = useSession();
  const [entries, setEntries] = useState<GuestbookEntry[]>(initialEntries);
  const [newEntry, setNewEntry] = useState({ name: '', email: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // When logged in, the name/email fields are disabled and shown from the
  // session — but they still need real values in state, otherwise the
  // required-field check below always fails and logged-in users could never
  // submit anything.
  useEffect(() => {
    if (session?.user) {
      setNewEntry((prev) => ({
        ...prev,
        name: session.user.username,
        email: session.user.email || '',
      }));
    }
  }, [session]);

  const displayEntries = requireApproval
    ? entries.filter((e) => e.isApproved && e.isPublic)
    : entries.filter((e) => e.isPublic);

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

      // The API wraps the created entry as { success, data, message } —
      // unwrap it before adding to local state, or the new row renders blank.
      setEntries([result.data, ...entries]);
      setNewEntry((prev) => ({ ...prev, message: '' }));
      setSuccess(result.message || (requireApproval ? 'Your message is pending approval and will appear soon.' : 'Your message has been submitted!'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit your message. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sortedEntries = [...displayEntries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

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
                    disabled={isSubmitting || !!session}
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
        <div>
          {sortedEntries.length === 0 ? (
            <p className="text-ink/40 text-sm">No messages yet. Be the first to sign the register.</p>
          ) : (
            <div className="space-y-5 max-w-2xl">
              {sortedEntries.map((entry) => (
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
      </div>
    </section>
  );
}
