import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { CreateSongSchema } from '@/utils/validation';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// GET /api/content/songs - Get all songs
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('music', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;
    const { searchParams } = new URL(request.url);
    
    const isPublic = searchParams.get('public') !== 'false';
    const isFeatured = searchParams.get('featured') === 'true';
    const albumId = searchParams.get('albumId');
    const limit = parseInt(searchParams.get('limit') || '100');
    
    const where: any = {};
    
    // If not admin, only return public songs
    if (!session?.user || session.user.role !== 'ADMIN') {
      where.isPublic = true;
    } else if (isPublic) {
      where.isPublic = true;
    }
    
    if (isFeatured) {
      where.isFeatured = true;
    }
    
    if (albumId) {
      where.albumId = albumId;
    }

    const songs = await storage.song.findMany({
      publicCache: !session?.user || session.user.role !== 'ADMIN',
      where,
      include: {
        artwork: true,
        album: true,
        contributors: true,
      },
      orderBy: [{ isFeatured: 'desc' }, { orderIndex: 'asc' }, { title: 'asc' }],
      take: limit,
    });

    return NextResponse.json({
      success: true,
      data: songs,
    });
  } catch (error) {
    console.error('Error fetching songs:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch songs' },
      { status: 500 }
    );
  }
}

// POST /api/content/songs - Create a new song (Admin only)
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
    const validatedData = CreateSongSchema.parse(body);

    // Check if slug already exists
    const existingSong = await storage.song.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingSong) {
      return NextResponse.json(
        { success: false, error: 'A song with this slug already exists' },
        { status: 400 }
      );
    }

    const song = await storage.song.create({
      data: validatedData,
      include: {
        artwork: true,
        album: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: song,
      message: 'Song created successfully',
    });
  } catch (error) {
    console.error('Error creating song:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create song' },
      { status: 500 }
    );
  }
}
