import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { performanceBookingStorage } from '@/lib/storage';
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
    return NextResponse.json({
      success: true,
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
