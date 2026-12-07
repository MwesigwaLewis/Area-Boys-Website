import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { eventStorage, mediaStorage } from '@/lib/storage';
import storage from '@/lib/db-helpers';
import { UpdatePerformanceSchema } from '@/lib/route-schemas';
import { ZodError } from 'zod';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    const performance = await storage.performance.findUnique({
      where: { id },
      include: { video: true, event: true, includePrivateEvents: true },
    });
    if (!performance) {
      return NextResponse.json({ success: false, error: 'Performance not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: performance });
  } catch (error) {
    console.error('Error fetching performance:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch performance' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    const existing = await storage.performance.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Performance not found' }, { status: 404 });
    }

    const validatedData = UpdatePerformanceSchema.parse(await request.json());
    const nextVideoId = validatedData.videoId !== undefined ? validatedData.videoId : existing.videoId;
    const nextYouTubeUrl = validatedData.youtubeUrl !== undefined ? validatedData.youtubeUrl : existing.youtubeUrl;
    if (Boolean(nextVideoId) === Boolean(nextYouTubeUrl?.trim())) {
      return NextResponse.json(
        { success: false, error: 'Choose either an uploaded video or a YouTube URL.' },
        { status: 400 }
      );
    }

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

    const performance = await storage.performance.update({
      where: { id },
      data: {
        ...validatedData,
        ...(validatedData.videoId !== undefined ? { videoId: validatedData.videoId || null } : {}),
        ...(validatedData.youtubeUrl !== undefined ? { youtubeUrl: validatedData.youtubeUrl?.trim() || null } : {}),
        ...(validatedData.date !== undefined ? { date: validatedData.date || null } : {}),
        ...(validatedData.location !== undefined ? { location: validatedData.location || null } : {}),
        ...(validatedData.eventId !== undefined ? { eventId: validatedData.eventId || null } : {}),
        updatedAt: new Date(),
      },
      include: { video: true, event: true, includePrivateEvents: true },
    });

    return NextResponse.json({
      success: true,
      data: performance,
      message: 'Performance updated successfully',
    });
  } catch (error) {
    console.error('Error updating performance:', error);
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, error: 'Please check the performance details and try again' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update performance' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const { id } = await params;
    const performance = await storage.performance.findUnique({ where: { id } });
    if (!performance) {
      return NextResponse.json({ success: false, error: 'Performance not found' }, { status: 404 });
    }

    await storage.performance.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Performance deleted successfully' });
  } catch (error) {
    console.error('Error deleting performance:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete performance' },
      { status: 500 }
    );
  }
}
