import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { eventStorage, mediaStorage } from '@/lib/storage';
import storage from '@/lib/db-helpers';
import { CreatePerformanceSchema } from '@/lib/route-schemas';
import { ZodError } from 'zod';

export async function GET() {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const performances = await storage.performance.findMany({
      include: { video: true, event: true, includePrivateEvents: true },
      orderBy: [{ date: 'desc' }, { orderIndex: 'asc' }],
    });

    return NextResponse.json({ success: true, data: performances });
  } catch (error) {
    console.error('Error fetching performances:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch performances' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const validatedData = CreatePerformanceSchema.parse(await request.json());
    if (validatedData.videoId) {
      const video = await mediaStorage.findById(validatedData.videoId);
      if (!video || (video.mediaType !== 'VIDEO' && !video.mimeType.startsWith('video/'))) {
        return NextResponse.json(
          { success: false, error: 'Select a valid video clip' },
          { status: 400 }
        );
      }
    }

    if (validatedData.eventId) {
      const event = await eventStorage.findById(validatedData.eventId);
      if (!event) {
        return NextResponse.json(
          { success: false, error: 'The selected event could not be found' },
          { status: 400 }
        );
      }
    }

    const performance = await storage.performance.create({
      data: {
        ...validatedData,
        videoId: validatedData.videoId || null,
        youtubeUrl: validatedData.youtubeUrl?.trim() || null,
        date: validatedData.date || null,
        location: validatedData.location || null,
        eventId: validatedData.eventId || null,
      },
      include: { video: true, event: true, includePrivateEvents: true },
    });

    return NextResponse.json({
      success: true,
      data: performance,
      message: 'Performance created successfully',
    });
  } catch (error) {
    console.error('Error creating performance:', error);
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: 'Please check the performance details and try again' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create performance' },
      { status: 500 }
    );
  }
}
