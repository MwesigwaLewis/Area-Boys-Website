import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { performanceBookingStorage } from '@/lib/storage';
import { notifyPerformanceBooking } from '@/lib/performance-booking-email';

export async function POST(
  _request: Request,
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
      return NextResponse.json({ success: false, error: 'Booking request not found.' }, { status: 404 });
    }

    const updatedBooking = await notifyPerformanceBooking(booking);
    return NextResponse.json({ success: true, data: updatedBooking, message: 'Performance request notification sent.' });
  } catch (error) {
    console.error('Error retrying performance request notification:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Failed to send performance request notification.' },
      { status: 503 }
    );
  }
}
