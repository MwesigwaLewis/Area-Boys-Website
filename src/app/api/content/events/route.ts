import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Schema for creating an event
import { CreateEventSchema } from '@/lib/route-schemas';

// GET /api/content/events - Get all events
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('events', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;
    const { searchParams } = new URL(request.url);
    
    const isPublic = searchParams.get('public') !== 'false';
    const status = searchParams.get('status') as 'UPCOMING' | 'PAST' | 'CANCELLED' | undefined;
    const isFeatured = searchParams.get('featured') === 'true';
    const limit = parseInt(searchParams.get('limit') || '100');
    
    const where: any = {};
    
    // If not admin, only return public events
    if (!session?.user || session.user.role !== 'ADMIN') {
      where.isPublic = true;
    } else if (isPublic) {
      where.isPublic = true;
    }
    
    if (status) {
      where.status = status;
    }
    
    if (isFeatured) {
      where.isFeatured = true;
    }

    const events = await storage.event.findMany({
      publicCache: !session?.user || session.user.role !== 'ADMIN',
      where,
      include: {
        mainImage: true,
        members: {
          include: { member: true },
        },
        songs: true,
        memories: true,
      },
      orderBy: [{ startDate: 'asc' }, { orderIndex: 'asc' }],
      take: limit,
    });

    return NextResponse.json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch events' },
      { status: 500 }
    );
  }
}

// POST /api/content/events - Create a new event (Admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = CreateEventSchema.parse(body);

    // Check if slug already exists
    const existingEvent = await storage.event.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingEvent) {
      return NextResponse.json(
        { success: false, error: 'An event with this slug already exists' },
        { status: 400 }
      );
    }

    // Parse dates
    const startDate = new Date(validatedData.startDate);
    let endDate: Date | undefined;
    if (validatedData.endDate) {
      endDate = new Date(validatedData.endDate);
    }

    // Determine status based on dates
    let status = validatedData.status;
    if (status !== 'CANCELLED') {
      const eventStart = new Date(startDate);
      if (validatedData.startTime) {
        const [hours, minutes] = validatedData.startTime.split(':').map(Number);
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

    const event = await storage.event.create({
      data: {
        ...validatedData,
        startDate,
        endDate,
        status,
        members: validatedData.memberIds ? {
          create: validatedData.memberIds.map((memberId) => ({
            memberId,
            role: 'Performer',
          })),
        } : undefined,
        songs: validatedData.songIds ? {
          connect: validatedData.songIds.map((id) => ({ id })),
        } : undefined,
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
      message: 'Event created successfully',
    });
  } catch (error) {
    console.error('Error creating event:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create event' },
      { status: 500 }
    );
  }
}
