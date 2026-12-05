import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { CreateEventSchema } from '@/lib/route-schemas';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Helper to create update schema from create schema.
// Only `slug` is immutable post-creation — startDate must stay editable so
// admins can reschedule events (and so the auto UPCOMING/PAST status below works).
const UpdateEventSchema = CreateEventSchema.partial().omit({ slug: true });

// GET /api/content/events/[id] - Get a specific event
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('events', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;

    const event = await storage.event.findUnique({
      where: { id },
      include: {
        mainImage: true,
        members: {
          include: { member: true },
        },
        songs: true,
        memories: true,
      },
    });

    if (!event) {
      return NextResponse.json(
        { success: false, error: 'Event not found' },
        { status: 404 }
      );
    }

    // Check if event is public or user has permission
    if (!event.isPublic && !session?.user) {
      return NextResponse.json(
        { success: false, error: 'Event not found' },
        { status: 404 }
      );
    }

    if (!event.isPublic && session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error('Error fetching event:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch event' },
      { status: 500 }
    );
  }
}

// PUT /api/content/events/[id] - Update an event (Admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = UpdateEventSchema.parse(body);

    const existingEvent = await storage.event.findUnique({
      where: { id },
      include: { members: true },
    });

    if (!existingEvent) {
      return NextResponse.json(
        { success: false, error: 'Event not found' },
        { status: 404 }
      );
    }

    // Parse dates
    let startDate = existingEvent.startDate;
    let endDate = existingEvent.endDate;
    
    if (validatedData.startDate) {
      startDate = new Date(validatedData.startDate);
    }
    if (validatedData.endDate) {
      endDate = new Date(validatedData.endDate);
    }

    // Determine status based on dates
    let status = validatedData.status || existingEvent.status;
    if (status !== 'CANCELLED') {
      const eventStart = new Date(startDate);
      const startTime = validatedData.startTime ?? existingEvent.startTime;
      if (startTime) {
        const [hours, minutes] = startTime.split(':').map(Number);
        if (Number.isInteger(hours) && Number.isInteger(minutes)) {
          eventStart.setHours(hours, minutes, 0, 0);
        }
      } else {
        eventStart.setHours(23, 59, 59, 999);
      }

      if (eventStart < new Date()) {
        status = 'PAST';
      } else if (status === 'PAST') {
        status = 'UPCOMING';
      }
    }

    const event = await storage.event.update({
      where: { id },
      data: {
        ...validatedData,
        startDate,
        endDate,
        status,
        members: validatedData.memberIds ? {
          deleteMany: {},
          create: validatedData.memberIds.map((memberId) => ({
            memberId,
            role: 'Performer',
          })),
        } : undefined,
        songs: validatedData.songIds ? {
          set: validatedData.songIds.map((id) => ({ id })),
        } : undefined,
        updatedAt: new Date(),
      },
      include: {
        mainImage: true,
        members: true,
        songs: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: event,
      message: 'Event updated successfully',
    });
  } catch (error) {
    console.error('Error updating event:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update event' },
      { status: 500 }
    );
  }
}

// DELETE /api/content/events/[id] - Delete an event (Admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();

    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    const existingEvent = await storage.event.findUnique({
      where: { id },
    });

    if (!existingEvent) {
      return NextResponse.json(
        { success: false, error: 'Event not found' },
        { status: 404 }
      );
    }

    await storage.event.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Event deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting event:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete event' },
      { status: 500 }
    );
  }
}
