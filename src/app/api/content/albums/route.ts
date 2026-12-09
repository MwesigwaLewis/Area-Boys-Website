import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Schema for creating an album
import { CreateAlbumSchema } from '@/lib/route-schemas';

// GET /api/content/albums - Get all albums
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('music', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;
    const { searchParams } = new URL(request.url);
    
    const isPublic = searchParams.get('public') !== 'false';
    const limit = parseInt(searchParams.get('limit') || '100');
    
    const where: any = {};
    
    // If not admin, only return public albums
    if (!session?.user || session.user.role !== 'ADMIN') {
      where.isPublic = true;
    } else if (isPublic) {
      where.isPublic = true;
    }

    const albums = await storage.album.findMany({
      publicCache: !session?.user || session.user.role !== 'ADMIN',
      where,
      include: {
        artwork: true,
        songs: {
          where: { isPublic: true },
          orderBy: { orderIndex: 'asc' },
        },
      },
      orderBy: [{ orderIndex: 'asc' }, { title: 'asc' }],
      take: limit,
    });

    return NextResponse.json({
      success: true,
      data: albums,
    });
  } catch (error) {
    console.error('Error fetching albums:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch albums' },
      { status: 500 }
    );
  }
}

// POST /api/content/albums - Create a new album (Admin only)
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
    const validatedData = CreateAlbumSchema.parse(body);

    // Check if slug already exists
    const existingAlbum = await storage.album.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingAlbum) {
      return NextResponse.json(
        { success: false, error: 'An album with this slug already exists' },
        { status: 400 }
      );
    }

    const album = await storage.album.create({
      data: validatedData,
      include: {
        artwork: true,
        songs: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: album,
      message: 'Album created successfully',
    });
  } catch (error) {
    console.error('Error creating album:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create album' },
      { status: 500 }
    );
  }
}
