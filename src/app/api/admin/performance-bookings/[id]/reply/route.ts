import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { performanceBookingReplyStorage, performanceBookingStorage } from '@/lib/storage';
import { sendPerformanceBookingReply } from '@/lib/performance-booking-email';

const ReplySchema = z.object({
  message: z.string().trim().min(1).max(5000),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'You are not authorized to access this resource.' }, { status: 403 });
    }

    const { id } = await params;
    const booking = await performanceBookingStorage.findById(id);
    if (!booking) {
      return NextResponse.json({ success: false, error: 'Performance request not found.' }, { status: 404 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'The request body must be valid JSON.' }, { status: 400 });
    }
    const parsed = ReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Enter a message to send.' },
        { status: 400 }
      );
    }

    await sendPerformanceBookingReply(booking, parsed.data.message);
    const sentAt = new Date().toISOString();
    let reply: Awaited<ReturnType<typeof performanceBookingReplyStorage.create>>;
    try {
      reply = await performanceBookingReplyStorage.create({
        bookingId: booking.id,
        message: parsed.data.message,
        sentAt,
        createdAt: sentAt,
        updatedAt: sentAt,
      });
    } catch (historyError) {
      console.error('Performance reply was sent but its history could not be saved:', historyError);
      return NextResponse.json({
        success: true,
        historySaved: false,
        message: 'The reply email was sent, but its Sent history could not be saved. Do not send it again.',
      });
    }

    return NextResponse.json({
      success: true,
      historySaved: true,
      reply,
      message: `Branded reply sent to ${booking.email}.`,
    });
  } catch (error) {
    console.error('Error sending performance request reply:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to send the reply.' },
      { status: 503 }
    );
  }
}
