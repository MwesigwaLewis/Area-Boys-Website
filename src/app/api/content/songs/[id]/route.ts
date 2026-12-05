import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { UpdateMemberSchema } from '@/lib/route-schemas';
import { CreateSongSchema } from '@/utils/validation';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Helper to create update schema from create schema
const UpdateSongSchema = CreateSongSchema.partial().omit({ slug: true });

// GET /api/content/songs/[id] - Get a specific song
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('music', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;

    const song = await storage.song.findUnique({
      where: { id },
      include: {
        artwork: true,
        album: true,
        contributors: true,
        memories: true,
        events: true,
      },
    });

    if (!song) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.SONG },
        { status: 404 }
      );
    }

    // Check if song is public or user has permission
    if (!song.isPublic && !session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.SONG },
        { status: 404 }
      );
    }

    if (!song.isPublic && session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: song,
    });
  } catch (error) {
    console.error('Error fetching song:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch song' },
      { status: 500 }
    );
  }
}

// PUT /api/content/songs/[id] - Update a song (Admin only)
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
    const validatedData = UpdateSongSchema.parse(body);

    const existingSong = await storage.song.findUnique({
      where: { id },
    });

    if (!existingSong) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.SONG },
        { status: 404 }
      );
    }

    const song = await storage.song.update({
      where: { id },
      data: {
        ...validatedData,
        updatedAt: new Date(),
      },
      include: {
        artwork: true,
        album: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: song,
      message: SUCCESS_MESSAGES.MEDIA.UPLOADED,
    });
  } catch (error) {
    console.error('Error updating song:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update song' },
      { status: 500 }
    );
  }
}

// DELETE /api/content/songs/[id] - Delete a song (Admin only)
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

    const existingSong = await storage.song.findUnique({
      where: { id },
    });

    if (!existingSong) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.SONG },
        { status: 404 }
      );
    }

    await storage.song.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Song deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting song:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete song' },
      { status: 500 }
    );
  }
}
