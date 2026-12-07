'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Mail,
  RefreshCw,
  Search,
  Send,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { Badge, Button, Card, Checkbox, Input, Label, LoadingScreen, Textarea } from '@/components/ui';
import { formatDate } from '@/lib/utils';

const memberSchema = z.object({
  id: z.string(),
  username: z.string(),
  email: z.string(),
});

const bookingSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string().optional(),
  performanceDate: z.string().optional(),
  location: z.string(),
  note: z.string().optional(),
  notificationStatus: z.enum(['PENDING', 'SENT', 'FAILED']),
  notificationRecipientCount: z.number(),
  notificationError: z.string().optional(),
  notificationSentAt: z.string().optional(),
  createdAt: z.string(),
});

const bookingReplySchema = z.object({
  id: z.string(),
  bookingId: z.string(),
  message: z.string(),
  sentAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const payloadSchema = z.object({
  success: z.literal(true),
  data: z.object({
    bookings: z.array(bookingSchema),
    replies: z.array(bookingReplySchema),
    members: z.array(memberSchema),
    excludedMemberIds: z.array(z.string()),
    additionalRecipients: z.array(z.string()),
    contactToEmail: z.string(),
    contactFromEmail: z.string(),
    emailConfigured: z.boolean(),
    senderConfigured: z.boolean(),
  }),
});

type Booking = z.infer<typeof bookingSchema>;
type BookingReply = z.infer<typeof bookingReplySchema>;
type MemberRecipient = z.infer<typeof memberSchema>;

const PAGE_SIZE = 25;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function formatInboxDate(value: string): string {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
}

async function readResponse(response: Response): Promise<Record<string, unknown>> {
  const payload: unknown = await response.json();
  if (payload === null || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('The server returned an invalid response.');
  }
  return payload as Record<string, unknown>;
}

export default function AdminPerformanceBookingsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [replies, setReplies] = useState<BookingReply[]>([]);
  const [members, setMembers] = useState<MemberRecipient[]>([]);
  const [excludedMemberIds, setExcludedMemberIds] = useState<string[]>([]);
  const [additionalRecipients, setAdditionalRecipients] = useState('');
  const [contactToEmail, setContactToEmail] = useState('');
  const [contactFromEmail, setContactFromEmail] = useState('');
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [senderConfigured, setSenderConfigured] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [workingBookingId, setWorkingBookingId] = useState<string | null>(null);
  const [replyingBookingId, setReplyingBookingId] = useState<string | null>(null);
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  const [expandedReplyId, setExpandedReplyId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeFolder, setActiveFolder] = useState<'requests' | 'sent'>('requests');
  const [requestFilter, setRequestFilter] = useState<'all' | 'unreplied' | 'replied'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [replyMessage, setReplyMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const response = await fetch('/api/admin/performance-bookings', { cache: 'no-store' });
    const payload = await readResponse(response);
    if (!response.ok || payload.success !== true) {
      throw new Error(typeof payload.error === 'string' ? payload.error : 'Failed to load bookings.');
    }

    const parsed = payloadSchema.safeParse(payload);
    if (!parsed.success) throw new Error('Booking data returned by the server is invalid.');
    setBookings(parsed.data.data.bookings);
    setReplies(parsed.data.data.replies);
    setMembers(parsed.data.data.members);
    setExcludedMemberIds(parsed.data.data.excludedMemberIds);
    setAdditionalRecipients(parsed.data.data.additionalRecipients.join('\n'));
    setContactToEmail(parsed.data.data.contactToEmail);
    setContactFromEmail(parsed.data.data.contactFromEmail);
    setEmailConfigured(parsed.data.data.emailConfigured);
    setSenderConfigured(parsed.data.data.senderConfigured);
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
    loadData()
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadData, router, session?.user?.role, status]);

  const selectedMemberCount = useMemo(
    () => members.filter((member) => !excludedMemberIds.includes(member.id)).length,
    [excludedMemberIds, members]
  );
  const extraRecipientCount = useMemo(
    () => new Set(additionalRecipients.split(/[\n,;]+/).map((email) => email.trim().toLowerCase()).filter(Boolean)).size,
    [additionalRecipients]
  );
  const contactEmailsValid = useMemo(
    () => z.string().email().safeParse(contactToEmail.trim()).success &&
      z.string().email().safeParse(contactFromEmail.trim()).success,
    [contactFromEmail, contactToEmail]
  );
  const bookingById = useMemo(
    () => new Map(bookings.map((booking) => [booking.id, booking])),
    [bookings]
  );
  const repliesByBooking = useMemo(() => {
    const grouped = new Map<string, BookingReply[]>();
    for (const reply of replies) {
      const current = grouped.get(reply.bookingId) || [];
      current.push(reply);
      grouped.set(reply.bookingId, current);
    }
    for (const bookingReplies of grouped.values()) {
      bookingReplies.sort((a, b) => b.sentAt.localeCompare(a.sentAt));
    }
    return grouped;
  }, [replies]);
  const normalizedSearch = searchQuery.trim().toLocaleLowerCase();
  const repliedBookingCount = useMemo(
    () => bookings.filter((booking) => (repliesByBooking.get(booking.id)?.length || 0) > 0).length,
    [bookings, repliesByBooking]
  );
  const filteredBookings = useMemo(() => bookings
    .filter((booking) => {
      const hasReplies = (repliesByBooking.get(booking.id)?.length || 0) > 0;
      if (requestFilter === 'replied' && !hasReplies) return false;
      if (requestFilter === 'unreplied' && hasReplies) return false;
      if (!normalizedSearch) return true;

      const replyText = (repliesByBooking.get(booking.id) || [])
        .map((reply) => reply.message)
        .join(' ');
      const searchable = [
        booking.name,
        booking.email,
        booking.phone,
        booking.location,
        booking.note,
        replyText,
      ].filter(Boolean).join(' ').toLocaleLowerCase();
      return searchable.includes(normalizedSearch);
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  [bookings, normalizedSearch, repliesByBooking, requestFilter]);
  const filteredReplies = useMemo(() => replies
    .filter((reply) => {
      const booking = bookingById.get(reply.bookingId);
      if (!booking) return false;
      if (!normalizedSearch) return true;
      return [
        booking.name,
        booking.email,
        booking.location,
        reply.message,
      ].join(' ').toLocaleLowerCase().includes(normalizedSearch);
    })
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt)),
  [bookingById, normalizedSearch, replies]);
  const activeItemCount = activeFolder === 'requests' ? filteredBookings.length : filteredReplies.length;
  const totalPages = Math.max(1, Math.ceil(activeItemCount / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const firstItemIndex = (safePage - 1) * PAGE_SIZE;
  const visibleBookings = filteredBookings.slice(firstItemIndex, firstItemIndex + PAGE_SIZE);
  const visibleReplies = filteredReplies.slice(firstItemIndex, firstItemIndex + PAGE_SIZE);

  const saveRecipients = async () => {
    setIsSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const emails = [...new Set(additionalRecipients.split(/[\n,;]+/).map((email) => email.trim()).filter(Boolean))];
      const response = await fetch('/api/admin/performance-bookings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactToEmail,
          contactFromEmail,
          excludedMemberIds,
          additionalRecipients: emails,
        }),
      });
      const payload = await readResponse(response);
      if (!response.ok || payload.success !== true) {
        throw new Error(typeof payload.error === 'string' ? payload.error : 'Failed to save performance request email settings.');
      }

      setAdditionalRecipients(emails.join('\n'));
      await loadData();
      setSuccess('Email settings saved.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const refreshData = async () => {
    setError(null);
    try {
      await loadData();
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    }
  };

  const resendNotification = async (booking: Booking) => {
    setWorkingBookingId(booking.id);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/admin/performance-bookings/${encodeURIComponent(booking.id)}/resend`, { method: 'POST' });
      const payload = await readResponse(response);
      if (!response.ok || payload.success !== true) {
        throw new Error(typeof payload.error === 'string' ? payload.error : 'Failed to send the notification.');
      }
      await loadData();
      setSuccess(`Request email sent to ${booking.name}.`);
    } catch (sendError) {
      setError(getErrorMessage(sendError));
    } finally {
      setWorkingBookingId(null);
    }
  };

  const sendReply = async (booking: Booking) => {
    setWorkingBookingId(booking.id);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/admin/performance-bookings/${encodeURIComponent(booking.id)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: replyMessage }),
      });
      const payload = await readResponse(response);
      if (!response.ok || payload.success !== true) {
        throw new Error(typeof payload.error === 'string' ? payload.error : 'Failed to send the reply.');
      }

      if (payload.historySaved === false) {
        setReplyingBookingId(null);
        setReplyMessage('');
        setError(typeof payload.message === 'string'
          ? payload.message
          : 'The reply was sent, but its Sent history could not be saved. Do not send it again.');
        return;
      }

      const parsedReply = bookingReplySchema.safeParse(payload.reply);
      if (!parsedReply.success) throw new Error('The reply was sent, but its Sent history response was invalid.');
      setReplies((current) => [parsedReply.data, ...current]);
      setReplyingBookingId(null);
      setReplyMessage('');
      setSuccess(`Reply sent to ${booking.email}.`);
    } catch (replyError) {
      setError(getErrorMessage(replyError));
    } finally {
      setWorkingBookingId(null);
    }
  };

  const deleteBooking = async (booking: Booking) => {
    if (!window.confirm(`Delete the booking request from ${booking.name}? This cannot be undone.`)) return;
    setWorkingBookingId(booking.id);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/admin/performance-bookings/${encodeURIComponent(booking.id)}`, { method: 'DELETE' });
      const payload = await readResponse(response);
      if (!response.ok || payload.success !== true) {
        throw new Error(typeof payload.error === 'string' ? payload.error : 'Failed to delete the booking.');
      }
      setBookings((current) => current.filter((entry) => entry.id !== booking.id));
      setReplies((current) => current.filter((reply) => reply.bookingId !== booking.id));
      setExpandedBookingId(null);
      setSuccess('Request deleted.');
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setWorkingBookingId(null);
    }
  };

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading performance requests..." />;
  }
  if (!session?.user || session.user.role !== 'ADMIN') return null;

  const pageStart = activeItemCount === 0 ? 0 : firstItemIndex + 1;
  const pageEnd = Math.min(firstItemIndex + PAGE_SIZE, activeItemCount);
  const requestFilters: Array<{
    id: 'all' | 'unreplied' | 'replied';
    label: string;
    count: number;
  }> = [
    { id: 'all', label: 'All', count: bookings.length },
    { id: 'unreplied', label: 'Needs reply', count: bookings.length - repliedBookingCount },
    { id: 'replied', label: 'Replied', count: repliedBookingCount },
  ];

  return (
    <div className="px-4 py-6 md:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="hand mb-1 text-lg text-ballpoint">Bookings from visitors</p>
            <h1 className="font-display text-3xl text-ink md:text-4xl">Performance Requests</h1>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              type="button"
              size="icon"
              variant="secondary"
              onClick={() => void refreshData()}
              aria-label="Refresh requests and sent replies"
              title="Refresh"
            >
              <RefreshCw className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant={settingsOpen ? 'default' : 'secondary'}
              onClick={() => setSettingsOpen((open) => !open)}
              aria-label={settingsOpen ? 'Close email settings' : 'Open email settings'}
              aria-expanded={settingsOpen}
              aria-controls="performance-booking-settings"
              title="Email settings"
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </header>

        {error && (
          <div role="alert" className="mb-4 flex items-start gap-2 break-words border border-stamp/30 bg-stamp/5 p-3 text-stamp">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}
        {success && (
          <p role="status" className="mb-4 rounded border border-uniform/20 bg-uniform/5 p-3 text-sm text-uniform">
            {success}
          </p>
        )}
        {!emailConfigured && (
          <div role="alert" className="mb-4 flex items-start gap-2 border border-ballpoint/30 bg-ballpoint/5 p-3 text-sm text-ink">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-ballpoint" />
            <p>Email delivery needs Contact To, a verified Contact From address, and the Resend API key. Open settings to configure them.</p>
          </div>
        )}

        {settingsOpen && (
          <Card id="performance-booking-settings" variant="glass" className="mb-6 p-5 md:p-6">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-xl text-ink">Email delivery settings</h2>
                <p className="mt-1 text-sm text-ink/60">
                  Requests go to Contact To. Selected members and additional addresses receive BCC copies.
                </p>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => setSettingsOpen(false)}
                aria-label="Close email settings"
                title="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="mb-6 grid min-w-0 gap-5 md:grid-cols-2">
              <div className="min-w-0">
                <Label htmlFor="booking-contact-to">Contact To</Label>
                <Input
                  id="booking-contact-to"
                  type="email"
                  required
                  maxLength={254}
                  value={contactToEmail}
                  onChange={(event) => setContactToEmail(event.target.value)}
                  placeholder="bookings@your-domain.com"
                  className="mt-2"
                />
                <p className="mt-1 text-xs text-ink/50">Primary inbox for new requests.</p>
              </div>
              <div className="min-w-0">
                <Label htmlFor="booking-contact-from">Contact From</Label>
                <Input
                  id="booking-contact-from"
                  type="email"
                  required
                  maxLength={254}
                  value={contactFromEmail}
                  onChange={(event) => setContactFromEmail(event.target.value)}
                  placeholder="bookings@your-verified-domain.com"
                  className="mt-2"
                />
                <p className="mt-1 text-xs text-ink/50">Verified sender address.</p>
              </div>
            </div>

            <div className="grid min-w-0 gap-6 lg:grid-cols-2">
              <div className="min-w-0">
                <p className="mb-2 text-sm font-medium text-ink">
                  Member copies <span className="text-ink/55">({selectedMemberCount}/{members.length})</span>
                </p>
                {members.length > 0 ? (
                  <div className="max-h-64 space-y-2 overflow-y-auto border border-ink/15 bg-paper-white p-3">
                    {members.map((member) => {
                      const selected = !excludedMemberIds.includes(member.id);
                      return (
                        <label key={member.id} className="flex cursor-pointer items-start gap-3 border-b border-ink/10 pb-2 last:border-0 last:pb-0">
                          <Checkbox
                            checked={selected}
                            onChange={(event) => {
                              setExcludedMemberIds((current) => event.target.checked
                                ? current.filter((id) => id !== member.id)
                                : [...current, member.id]
                              );
                            }}
                          />
                          <span className="min-w-0">
                            <span className="block text-sm text-ink">{member.username}</span>
                            <span className="block break-all text-xs text-ink/55">{member.email}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <p className="border border-ink/15 bg-paper-white p-4 text-sm text-ink/55">
                    No members with email addresses.
                  </p>
                )}
              </div>

              <div className="min-w-0">
                <Label htmlFor="additional-recipients">Additional recipients ({extraRecipientCount})</Label>
                <Textarea
                  id="additional-recipients"
                  rows={6}
                  value={additionalRecipients}
                  onChange={(event) => setAdditionalRecipients(event.target.value)}
                  placeholder={'admin@example.com\nbooking-team@example.com'}
                  className="mt-2"
                />
                <p className="mt-1 text-xs text-ink/50">Separate addresses with new lines, commas, or semicolons.</p>
              </div>
            </div>

            <Button type="button" className="mt-5" disabled={isSaving || !contactEmailsValid} onClick={() => void saveRecipients()}>
              {isSaving ? 'Saving...' : 'Save email settings'}
            </Button>
          </Card>
        )}

        <nav className="mb-4 flex border-b border-ink/15" aria-label="Performance email folders">
          <button
            type="button"
            aria-pressed={activeFolder === 'requests'}
            onClick={() => {
              setActiveFolder('requests');
              setCurrentPage(1);
              setExpandedReplyId(null);
            }}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeFolder === 'requests'
                ? 'border-ballpoint text-ballpoint'
                : 'border-transparent text-ink/55 hover:text-ink'
            }`}
          >
            <Mail className="h-4 w-4" />
            Requests <span className="text-xs">({bookings.length})</span>
          </button>
          <button
            type="button"
            aria-pressed={activeFolder === 'sent'}
            onClick={() => {
              setActiveFolder('sent');
              setCurrentPage(1);
              setExpandedBookingId(null);
              setReplyingBookingId(null);
            }}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeFolder === 'sent'
                ? 'border-ballpoint text-ballpoint'
                : 'border-transparent text-ink/55 hover:text-ink'
            }`}
          >
            <Send className="h-4 w-4" />
            Sent replies <span className="text-xs">({replies.length})</span>
          </button>
        </nav>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setCurrentPage(1);
              }}
              placeholder={activeFolder === 'requests' ? 'Search requests...' : 'Search sent replies...'}
              aria-label={activeFolder === 'requests' ? 'Search requests' : 'Search sent replies'}
              className="pl-9"
            />
          </div>
          <p className="shrink-0 text-sm text-ink/55">
            {activeItemCount} {activeFolder === 'requests' ? 'requests' : 'replies'}
          </p>
        </div>

        {activeFolder === 'requests' && (
          <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter requests">
            {requestFilters.map((filter) => (
              <Button
                key={filter.id}
                type="button"
                size="sm"
                variant={requestFilter === filter.id ? 'subtle' : 'ghost'}
                aria-pressed={requestFilter === filter.id}
                onClick={() => {
                  setRequestFilter(filter.id);
                  setCurrentPage(1);
                }}
              >
                {filter.label} <span className="ml-1 text-ink/50">{filter.count}</span>
              </Button>
            ))}
          </div>
        )}

        {activeFolder === 'requests' ? (
          filteredBookings.length === 0 ? (
            <Card variant="glass" className="p-8 text-center text-sm text-ink/55">
              {bookings.length === 0 ? 'No performance requests yet.' : 'No requests match your search or filter.'}
            </Card>
          ) : (
            <div className="overflow-hidden rounded-[3px] border border-ink/15 bg-paper-white">
              {visibleBookings.map((booking) => {
                const bookingReplies = repliesByBooking.get(booking.id) || [];
                const expanded = expandedBookingId === booking.id;
                return (
                  <article key={booking.id} className="border-b border-ink/10 last:border-b-0">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => {
                        setExpandedReplyId(null);
                        setExpandedBookingId(expanded ? null : booking.id);
                        if (expanded) {
                          setReplyingBookingId(null);
                          setReplyMessage('');
                        }
                      }}
                      className={`block w-full px-4 py-3 text-left transition-colors hover:bg-paper/60 sm:px-5 ${
                        expanded ? 'bg-paper/60' : ''
                      }`}
                    >
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                        <div className="flex min-w-0 items-center gap-2 sm:w-56 sm:shrink-0">
                          <span className="truncate text-sm font-semibold text-ink">{booking.name}</span>
                          <span className="truncate text-xs text-ink/50 sm:hidden">{booking.email}</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-ink">
                            <span className="font-semibold">{booking.location}</span>
                            <span className="text-ink/60">
                              {' — '}{booking.note || (booking.performanceDate
                                ? `Performance request for ${formatDate(new Date(`${booking.performanceDate}T00:00:00`))}`
                                : 'Performance request')}
                            </span>
                          </p>
                          <p className="hidden truncate text-xs text-ink/45 sm:block">{booking.email}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 sm:justify-end">
                          {bookingReplies.length > 0 && (
                            <Badge variant="subtle" className="text-uniform">
                              Replied{bookingReplies.length > 1 ? ` · ${bookingReplies.length}` : ''}
                            </Badge>
                          )}
                          {booking.notificationStatus === 'FAILED' && (
                            <Badge variant="subtle" className="text-stamp">Delivery issue</Badge>
                          )}
                          <time dateTime={booking.createdAt} className="text-xs text-ink/55">
                            {formatInboxDate(booking.createdAt)}
                          </time>
                        </div>
                      </div>
                    </button>

                    {expanded && (
                      <div className="border-t border-ink/10 bg-paper/35 px-4 py-4 sm:px-5">
                        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <div className="min-w-0">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Email</dt>
                            <dd className="mt-1 break-all text-sm text-ink">{booking.email}</dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Phone</dt>
                            <dd className="mt-1 break-words text-sm text-ink">{booking.phone || 'Not provided'}</dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Venue</dt>
                            <dd className="mt-1 break-words text-sm text-ink">{booking.location}</dd>
                          </div>
                          <div className="min-w-0">
                            <dt className="text-xs font-semibold uppercase tracking-wide text-ink/45">Preferred date</dt>
                            <dd className="mt-1 break-words text-sm text-ink">
                              {booking.performanceDate
                                ? formatDate(new Date(`${booking.performanceDate}T00:00:00`))
                                : 'Not specified'}
                            </dd>
                          </div>
                        </dl>

                        {booking.note && (
                          <div className="mt-4 rounded border border-ink/10 bg-paper-white p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Event details</p>
                            <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/80">{booking.note}</p>
                          </div>
                        )}

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3">
                          <Badge
                            variant="subtle"
                            className={
                              booking.notificationStatus === 'SENT' ? 'text-uniform' :
                                booking.notificationStatus === 'FAILED' ? 'text-stamp' : 'text-ballpoint'
                            }
                          >
                            Request email {booking.notificationStatus.toLowerCase()}
                          </Badge>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={!senderConfigured || workingBookingId === booking.id}
                              title={!senderConfigured ? 'Configure the booking email sender before replying.' : undefined}
                              onClick={() => {
                                setError(null);
                                setSuccess(null);
                                setReplyMessage('');
                                setReplyingBookingId(booking.id);
                              }}
                            >
                              <Mail className="mr-2 h-4 w-4" /> Reply
                            </Button>
                            {booking.notificationStatus === 'FAILED' && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={workingBookingId === booking.id}
                                onClick={() => void resendNotification(booking)}
                              >
                                <RefreshCw className="mr-2 h-4 w-4" />
                                {workingBookingId === booking.id ? 'Sending...' : 'Retry request email'}
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="glass"
                              disabled={workingBookingId === booking.id}
                              onClick={() => void deleteBooking(booking)}
                              aria-label={`Delete performance request from ${booking.name}`}
                            >
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </Button>
                          </div>
                        </div>

                        {booking.notificationError && (
                          <p role="alert" className="mt-3 break-words rounded border border-stamp/20 bg-stamp/5 p-3 text-sm text-stamp">
                            {booking.notificationError}
                          </p>
                        )}

                        {bookingReplies.length > 0 && (
                          <div className="mt-4 space-y-3">
                            {bookingReplies.map((reply) => (
                              <div key={reply.id} className="border-l-2 border-ballpoint bg-paper-white p-3">
                                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-ballpoint">You replied</span>
                                  <time dateTime={reply.sentAt} className="text-xs text-ink/50">{formatDate(reply.sentAt)}</time>
                                </div>
                                <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-ink/80">{reply.message}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        {replyingBookingId === booking.id && (
                          <form
                            className="mt-4 border-t border-ink/10 pt-4"
                            onSubmit={(event) => {
                              event.preventDefault();
                              void sendReply(booking);
                            }}
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <Label htmlFor={`reply-message-${booking.id}`}>Reply to requester</Label>
                              <span className="break-all text-xs text-ink/55">{booking.email}</span>
                            </div>
                            <Textarea
                              id={`reply-message-${booking.id}`}
                              required
                              rows={4}
                              maxLength={5000}
                              value={replyMessage}
                              onChange={(event) => setReplyMessage(event.target.value)}
                              placeholder="Write your response..."
                              className="mt-2"
                            />
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                type="submit"
                                size="sm"
                                disabled={!senderConfigured || !replyMessage.trim() || workingBookingId === booking.id}
                              >
                                <Send className="mr-2 h-4 w-4" />
                                {workingBookingId === booking.id ? 'Sending...' : 'Send reply'}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={workingBookingId === booking.id}
                                onClick={() => {
                                  setReplyingBookingId(null);
                                  setReplyMessage('');
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )
        ) : filteredReplies.length === 0 ? (
          <Card variant="glass" className="p-8 text-center text-sm text-ink/55">
            {replies.length === 0 ? 'Replies you send will appear here.' : 'No sent replies match your search.'}
          </Card>
        ) : (
          <div className="overflow-hidden rounded-[3px] border border-ink/15 bg-paper-white">
            {visibleReplies.map((reply) => {
              const booking = bookingById.get(reply.bookingId);
              if (!booking) return null;
              const expanded = expandedReplyId === reply.id;
              return (
                <article key={reply.id} className="border-b border-ink/10 last:border-b-0">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => {
                      setExpandedBookingId(null);
                      setExpandedReplyId(expanded ? null : reply.id);
                    }}
                    className={`block w-full px-4 py-3 text-left transition-colors hover:bg-paper/60 sm:px-5 ${
                      expanded ? 'bg-paper/60' : ''
                    }`}
                  >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
                      <span className="shrink-0 text-sm font-semibold text-ink sm:w-36">The Area Boys</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm text-ink">
                          <span className="font-medium">To {booking.name}</span>
                          <span className="text-ink/55"> · {booking.email}</span>
                        </p>
                        <p className="truncate text-xs text-ink/55">
                          <span className="font-medium">Re: Performance request</span>
                          <span> — {reply.message}</span>
                        </p>
                      </div>
                      <time dateTime={reply.sentAt} className="shrink-0 text-xs text-ink/55">
                        {formatInboxDate(reply.sentAt)}
                      </time>
                    </div>
                  </button>

                  {expanded && (
                    <div className="border-t border-ink/10 bg-paper/35 px-4 py-4 sm:px-5">
                      <p className="text-xs text-ink/55">To: {booking.name} &lt;{booking.email}&gt;</p>
                      <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">{reply.message}</p>
                      <div className="mt-4 border-t border-ink/10 pt-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Original request</p>
                        <p className="mt-1 text-sm text-ink/75">
                          {booking.location}
                          {booking.performanceDate
                            ? ` · ${formatDate(new Date(`${booking.performanceDate}T00:00:00`))}`
                            : ''}
                        </p>
                        {booking.note && <p className="mt-1 line-clamp-2 text-sm text-ink/60">{booking.note}</p>}
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="mt-3"
                          onClick={() => {
                            setActiveFolder('requests');
                            setRequestFilter('all');
                            setSearchQuery('');
                            setCurrentPage(1);
                            setExpandedReplyId(null);
                            setExpandedBookingId(booking.id);
                          }}
                        >
                          <Mail className="mr-2 h-4 w-4" /> Open request
                        </Button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {activeItemCount > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink/55">
              Showing {pageStart}–{pageEnd} of {activeItemCount}
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                aria-label="Previous page"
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
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                aria-label="Next page"
              >
                <span className="hidden sm:inline">Next</span>
                <ChevronRight className="h-4 w-4 sm:ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
