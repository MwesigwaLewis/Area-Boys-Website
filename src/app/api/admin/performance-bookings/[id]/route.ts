import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { performanceBookingReplyStorage, performanceBookingStorage } from '@/lib/storage';

export async function DELETE(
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

    const replies = await performanceBookingReplyStorage.list();
    await Promise.all(
      replies
        .filter((reply) => reply.bookingId === id)
        .map((reply) => performanceBookingReplyStorage.delete(reply.id))
    );
    await performanceBookingStorage.delete(id);
    return NextResponse.json({ success: true, message: 'Performance request deleted.' });
  } catch (error) {
    console.error('Error deleting performance request:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete performance request.' }, { status: 500 });
  }
}
