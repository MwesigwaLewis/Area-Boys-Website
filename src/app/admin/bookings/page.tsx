'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { AlertCircle, Mail, RefreshCw, Send, Trash2 } from 'lucide-react';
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

const payloadSchema = z.object({
  success: z.literal(true),
  data: z.object({
    bookings: z.array(bookingSchema),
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
type MemberRecipient = z.infer<typeof memberSchema>;

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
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
      setSuccess('Performance request email settings and recipients saved.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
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
      setSuccess(`Notification for the request from "${booking.name}" sent.`);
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

      setReplyingBookingId(null);
      setReplyMessage('');
      setSuccess(`Branded reply sent to ${booking.email}.`);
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
      setSuccess('Booking request deleted.');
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

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="hand text-ballpoint text-xl mb-1">requests and email alerts</p>
          <h1 className="text-3xl md:text-4xl font-display text-ink">Performance Requests</h1>
          <p className="mt-2 max-w-3xl text-ink/55">
            These are requests for The Area Boys to perform at a visitor&apos;s event, not reservations for an event on this site. By default, every registered member with an email address receives each request by BCC. New members are included automatically.
          </p>
        </div>

        {error && (
          <div role="alert" className="mb-6 flex items-center gap-2 border border-stamp/30 bg-stamp/5 p-4 text-stamp">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}
        {success && <p role="status" className="mb-6 text-sm text-uniform">{success}</p>}
        {!emailConfigured && (
          <div role="alert" className="mb-6 border border-ballpoint/30 bg-ballpoint/5 p-4 text-sm text-ink">
            Notifications need a Contact To address. Notifications and replies also require a Contact From address verified with Resend and <code>RESEND_API_KEY</code>.
          </div>
        )}

        <Card variant="glass" className="mb-10 p-6">
          <div className="mb-5">
            <h2 className="text-2xl font-display text-ink">Email routing &amp; notification recipients</h2>
            <p className="mt-1 text-sm text-ink/55">
              The Contact To address receives each request directly. Selected members and additional addresses receive a private BCC copy. Contact To is independent of Contact From.
            </p>
          </div>

          <div className="mb-6 grid gap-5 md:grid-cols-2">
            <div>
              <Label htmlFor="booking-contact-to">Contact To Email</Label>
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
              <p className="mt-2 text-xs text-ink/50">Primary inbox for performance request notifications.</p>
            </div>
            <div>
              <Label htmlFor="booking-contact-from">Contact From Email</Label>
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
              <p className="mt-2 text-xs text-ink/50">Sender for notifications and replies. This address must be verified with Resend.</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-medium text-ink">
                Members ({selectedMemberCount} of {members.length} selected)
              </p>
              {members.length > 0 ? (
                <div className="max-h-80 space-y-2 overflow-y-auto border border-ink/15 bg-paper-white p-3">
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
                <p className="border border-ink/15 bg-paper-white p-4 text-sm text-ink/55">No members with email addresses are registered.</p>
              )}
            </div>

            <div>
              <Label htmlFor="additional-recipients">Additional email addresses</Label>
              <Textarea
                id="additional-recipients"
                rows={10}
                value={additionalRecipients}
                onChange={(event) => setAdditionalRecipients(event.target.value)}
                placeholder={'admin@example.com\nbooking-team@example.com'}
                className="mt-2"
              />
              <p className="mt-2 text-xs text-ink/50">
                Enter one address per line. Commas and semicolons are also accepted. {extraRecipientCount} additional recipient{extraRecipientCount === 1 ? '' : 's'}.
              </p>
            </div>
          </div>

          <Button type="button" className="mt-5" disabled={isSaving || !contactEmailsValid} onClick={() => void saveRecipients()}>
            {isSaving ? 'Saving...' : 'Save Email Settings & Recipients'}
          </Button>
        </Card>

        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-display text-ink">Performance requests</h2>
            <p className="mt-1 text-sm text-ink/55">{bookings.length} saved request{bookings.length === 1 ? '' : 's'}</p>
          </div>
          <Button type="button" variant="glass" size="sm" onClick={() => {
            setError(null);
            void loadData().catch((loadError: unknown) => setError(getErrorMessage(loadError)));
          }}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </div>

        {bookings.length === 0 ? (
          <Card variant="glass" className="p-8 text-center text-sm text-ink/55">
            No performance requests have been submitted.
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <Card key={booking.id} variant="glass" className="p-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-semibold text-ink">Performance request from {booking.name}</h3>
                      <Badge variant="subtle" className={
                        booking.notificationStatus === 'SENT' ? 'text-uniform' :
                          booking.notificationStatus === 'FAILED' ? 'text-stamp' : 'text-ballpoint'
                      }>
                        Email {booking.notificationStatus.toLowerCase()}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-ink/50">
                      Request received: {formatDate(booking.createdAt)}
                    </p>
                    <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                      <div><dt className="inline font-medium text-ink">Name: </dt><dd className="inline text-ink/70">{booking.name}</dd></div>
                      <div><dt className="inline font-medium text-ink">Email: </dt><dd className="inline break-all text-ink/70">{booking.email}</dd></div>
                      <div><dt className="inline font-medium text-ink">Phone: </dt><dd className="inline text-ink/70">{booking.phone || 'Not provided'}</dd></div>
                      <div><dt className="inline font-medium text-ink">Performance location / venue: </dt><dd className="inline text-ink/70">{booking.location || 'Not provided'}</dd></div>
                      <div><dt className="inline font-medium text-ink">Requested performance date: </dt><dd className="inline text-ink/70">{booking.performanceDate ? formatDate(new Date(`${booking.performanceDate}T00:00:00`)) : 'Not specified'}</dd></div>
                    </dl>
                    {booking.note && <p className="mt-3 whitespace-pre-wrap text-sm text-ink/70"><span className="font-medium text-ink">Additional performance details: </span>{booking.note}</p>}
                    {booking.notificationStatus === 'SENT' && (
                      <p className="mt-2 text-xs text-ink/45">
                        Sent to the Contact To inbox and {Math.max(0, booking.notificationRecipientCount - 1)} BCC recipient{booking.notificationRecipientCount - 1 === 1 ? '' : 's'}.
                      </p>
                    )}
                    {booking.notificationError && (
                      <p className="mt-2 text-sm text-stamp">{booking.notificationError}</p>
                    )}
                    {replyingBookingId === booking.id && (
                      <form
                        className="mt-5 border-t border-ink/15 pt-4"
                        onSubmit={(event) => {
                          event.preventDefault();
                          void sendReply(booking);
                        }}
                      >
                        <Label htmlFor={`reply-message-${booking.id}`}>Message to requester</Label>
                        <p className="mb-2 mt-1 text-xs text-ink/55">
                          This will be sent to {booking.email} from the site&apos;s configured sender with the Area Boys branding.
                        </p>
                        <Textarea
                          id={`reply-message-${booking.id}`}
                          required
                          rows={5}
                          maxLength={5000}
                          value={replyMessage}
                          onChange={(event) => setReplyMessage(event.target.value)}
                          placeholder="Write your response..."
                        />
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Button
                            type="submit"
                            size="sm"
                            disabled={!senderConfigured || !replyMessage.trim() || workingBookingId === booking.id}
                          >
                            <Send className="mr-2 h-4 w-4" />
                            {workingBookingId === booking.id ? 'Sending...' : 'Send Branded Reply'}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="glass"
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
                  <div className="flex shrink-0 flex-wrap gap-2">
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
                        setReplyingBookingId((current) => current === booking.id ? null : booking.id);
                      }}
                    >
                      <Mail className="mr-2 h-4 w-4" />
                      {replyingBookingId === booking.id ? 'Close Reply' : 'Reply to Requester'}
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
                        {workingBookingId === booking.id ? 'Sending...' : 'Retry Email'}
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
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
