'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card, Input, Label, Textarea } from '@/components/ui';
import { getTodayDateInputValue } from '@/lib/utils';

interface ApiResponse {
  success?: boolean;
  saved?: boolean;
  message?: string;
  error?: string;
}

export function PerformanceBookingForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [minimumPerformanceDate, setMinimumPerformanceDate] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    performanceDate: '',
    location: '',
    note: '',
    website: '',
  });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const updateField = (field: keyof typeof formData, value: string) => {
    setFormData((current) => ({ ...current, [field]: value }));
    setFeedback(null);
  };

  const openForm = () => {
    setMinimumPerformanceDate(getTodayDateInputValue());
    setFeedback(null);
    setIsOpen(true);
  };

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch('/api/performance-bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const result = await response.json() as ApiResponse;

      if (!response.ok || result.success !== true) {
        setFeedback({
          type: 'error',
          message: result.error || 'Unable to send your performance request.',
        });
        return;
      }

      setFormData({ name: '', email: '', phone: '', performanceDate: '', location: '', note: '', website: '' });
      setFeedback({
        type: 'success',
        message: result.message || 'Your performance request was received. The band will follow up about availability.',
      });
    } catch {
      setFeedback({ type: 'error', message: 'A network error prevented your request from being sent.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      {!isOpen ? (
        <div className="flex flex-col gap-4 border border-ink/15 bg-paper-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="min-w-0">
            <p className="hand text-sm text-ballpoint">Live music for your occasion</p>
            <h2 className="mt-1 font-display text-xl text-ink">Planning a special event?</h2>
            <p className="mt-1 text-sm text-ink/55">
              Ask The Area Boys about performing at your event.
            </p>
          </div>
          <Button type="button" size="sm" variant="outline" onClick={openForm} className="shrink-0">
            Book the band
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="hand text-sm text-ballpoint">Performance request</p>
              <h2 className="font-display text-2xl text-ink">Tell us about your event</h2>
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={() => setIsOpen(false)}>
              Close form
            </Button>
          </div>
          <Card variant="default" className="p-5">
            <p className="mb-4 text-sm text-ink/60">
              Share the details and we&apos;ll follow up about availability. This is an inquiry, not a confirmed booking.
            </p>

            <form onSubmit={submitBooking} className="space-y-4">
              <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
                <Label htmlFor="performance-booking-website">Website</Label>
                <Input
                  id="performance-booking-website"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.website}
                  onChange={(event) => updateField('website', event.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="performance-booking-name">Name</Label>
                <Input
                  id="performance-booking-name"
                  required
                  maxLength={100}
                  value={formData.name}
                  onChange={(event) => updateField('name', event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="performance-booking-email">Email</Label>
                <Input
                  id="performance-booking-email"
                  type="email"
                  required
                  maxLength={254}
                  value={formData.email}
                  onChange={(event) => updateField('email', event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="performance-booking-phone">Phone</Label>
                <Input
                  id="performance-booking-phone"
                  type="tel"
                  maxLength={40}
                  value={formData.phone}
                  onChange={(event) => updateField('phone', event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="performance-booking-location">Performance location / Venue</Label>
                <Input
                  id="performance-booking-location"
                  required
                  maxLength={120}
                  value={formData.location}
                  onChange={(event) => updateField('location', event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="performance-booking-date">Preferred performance date *</Label>
                <Input
                  id="performance-booking-date"
                  type="date"
                  required
                  min={minimumPerformanceDate || undefined}
                  value={formData.performanceDate}
                  onFocus={() => setMinimumPerformanceDate(getTodayDateInputValue())}
                  onChange={(event) => updateField('performanceDate', event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="performance-booking-note">Additional performance details</Label>
                <Textarea
                  id="performance-booking-note"
                  rows={4}
                  maxLength={2000}
                  placeholder="Tell us what kind of event it is and any other details we should know."
                  value={formData.note}
                  onChange={(event) => updateField('note', event.target.value)}
                />
              </div>

              {feedback && (
                <p role={feedback.type === 'error' ? 'alert' : 'status'} className={`text-sm ${feedback.type === 'error' ? 'text-stamp' : 'text-uniform'}`}>
                  {feedback.message}
                </p>
              )}

              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? 'Sending...' : 'Send Performance Request'}
              </Button>
            </form>
          </Card>
        </>
      )}
    </div>
  );
}
