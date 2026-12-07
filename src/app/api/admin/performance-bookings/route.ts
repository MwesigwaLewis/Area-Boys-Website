import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import {
  performanceBookingSettingsStorage,
  performanceBookingStorage,
  performanceBookingReplyStorage,
  userStorage,
} from '@/lib/storage';

const RecipientSettingsSchema = z.object({
  contactToEmail: z.string().trim().email().max(254),
  contactFromEmail: z.string().trim().email().max(254),
  excludedMemberIds: z.array(z.string().min(1)).max(1000),
  additionalRecipients: z.array(z.string().trim().email()).max(100),
});

export async function GET() {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'You are not authorized to access this resource.' }, { status: 403 });
    }

    const [bookings, replies, users, settings] = await Promise.all([
      performanceBookingStorage.list(),
      performanceBookingReplyStorage.list(),
      userStorage.list(),
      performanceBookingSettingsStorage.get(),
    ]);
    const members = users.flatMap((user) => {
      if (user.role !== 'MEMBER' || !user.email || !z.string().email().safeParse(user.email).success) return [];
      return [{ id: user.id, username: user.username, email: user.email }];
    }).sort((a, b) => a.username.localeCompare(b.username));
    const contactToEmail = settings.contactToEmail || process.env.BOOKING_TO_EMAIL?.trim() || '';
    const contactFromEmail = settings.contactFromEmail || process.env.BOOKING_FROM_EMAIL?.trim() || '';

    return NextResponse.json({
      success: true,
      data: {
        bookings: bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        replies: replies.sort((a, b) => b.sentAt.localeCompare(a.sentAt)),
        members,
        excludedMemberIds: settings.excludedMemberIds,
        additionalRecipients: settings.additionalRecipients,
        contactToEmail,
        contactFromEmail,
        emailConfigured: Boolean(
          process.env.RESEND_API_KEY?.trim() &&
          z.string().email().safeParse(contactToEmail).success &&
          z.string().email().safeParse(contactFromEmail).success
        ),
        senderConfigured: Boolean(
          process.env.RESEND_API_KEY?.trim() &&
          z.string().email().safeParse(contactFromEmail).success
        ),
      },
    });
  } catch (error) {
    console.error('Error loading performance requests:', error);
    return NextResponse.json({ success: false, error: 'Failed to load performance requests.' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'You are not authorized to access this resource.' }, { status: 403 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'The request body must be valid JSON.' }, { status: 400 });
    }
    const parsed = RecipientSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid recipient settings.' },
        { status: 400 }
      );
    }

    const members = await userStorage.list();
    const eligibleMemberIds = new Set(
      members.filter((user) =>
        user.role === 'MEMBER' &&
        typeof user.email === 'string' &&
        z.string().email().safeParse(user.email).success
      ).map((user) => user.id)
    );
    const invalidMemberIds = parsed.data.excludedMemberIds.filter((id) => !eligibleMemberIds.has(id));
    if (invalidMemberIds.length > 0) {
      return NextResponse.json(
        { success: false, error: 'One or more selected accounts are not eligible member recipients.' },
        { status: 400 }
      );
    }

    const settings = await performanceBookingSettingsStorage.upsert({
      contactToEmail: parsed.data.contactToEmail.toLowerCase(),
      contactFromEmail: parsed.data.contactFromEmail.toLowerCase(),
      excludedMemberIds: [...new Set(parsed.data.excludedMemberIds)],
      additionalRecipients: [...new Set(parsed.data.additionalRecipients.map((email) => email.toLowerCase()))],
    });

    return NextResponse.json({ success: true, data: settings, message: 'Performance request email settings and recipients saved.' });
  } catch (error) {
    console.error('Error saving performance request recipients:', error);
    return NextResponse.json({ success: false, error: 'Failed to save performance request email settings.' }, { status: 500 });
  }
}
