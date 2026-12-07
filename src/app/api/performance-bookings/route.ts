import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { performanceBookingStorage, getRedisClient } from '@/lib/storage';
import { getPublicSiteConfig } from '@/lib/public-site-config';
import { notifyPerformanceBooking } from '@/lib/performance-booking-email';
import { getTodayDateInputValue } from '@/lib/utils';

const BookingRequestSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(''),
  location: z.string().trim().min(1).max(120),
  performanceDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Enter a valid performance date.')
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }, 'Enter a valid performance date.')
    .refine((value) => value >= getTodayDateInputValue(), 'Choose today or a future date.'),
  note: z.string().trim().max(2000).optional().default(''),
  website: z.string().max(0).optional().default(''),
});

const RATE_LIMIT = 5;
const RATE_LIMIT_WINDOW_SECONDS = 60 * 60;

async function checkRateLimit(request: NextRequest): Promise<boolean> {
  const forwardedIp = request.headers.get('x-real-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown';
  const key = createHash('sha256').update(forwardedIp).digest('hex');
  const redis = getRedisClient();
  const rateLimitKey = `rate:performance-booking:${key}`;
  const count = await redis.incr(rateLimitKey);
  if (count === 1) await redis.expire(rateLimitKey, RATE_LIMIT_WINDOW_SECONDS);
  return count <= RATE_LIMIT;
}

export async function POST(request: NextRequest) {
  try {
    const { featureFlags } = await getPublicSiteConfig();
    if (!featureFlags.band_booking) {
      return NextResponse.json({ success: false, error: 'Performance booking is unavailable.' }, { status: 404 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'The request body must be valid JSON.' }, { status: 400 });
    }
    const parsed = BookingRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Please check the performance request details.' },
        { status: 400 }
      );
    }
    if (parsed.data.website) {
      return NextResponse.json({ success: false, error: 'Unable to submit this request.' }, { status: 400 });
    }
    if (!(await checkRateLimit(request))) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    const now = new Date().toISOString();
    const booking = await performanceBookingStorage.create({
      createdAt: now,
      updatedAt: now,
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || undefined,
      performanceDate: parsed.data.performanceDate,
      location: parsed.data.location,
      note: parsed.data.note || undefined,
      notificationStatus: 'PENDING',
      notificationRecipientCount: 0,
    });

    try {
      await notifyPerformanceBooking(booking);
    } catch (error) {
      console.error('Performance request saved, but notification failed:', error);
      return NextResponse.json(
        {
          success: false,
          saved: true,
          error: 'Your request was saved, but the notification email could not be sent. Please do not submit it again.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { id: booking.id },
      message: 'Your performance request was received. The band will follow up about availability. This is not a confirmed booking.',
    });
  } catch (error) {
    console.error('Error submitting performance request:', error);
    return NextResponse.json(
      { success: false, error: 'Unable to submit your performance request right now.' },
      { status: 500 }
    );
  }
}
