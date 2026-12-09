import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Schema for creating an update
import { CreateUpdateSchema } from '@/lib/route-schemas';

// GET /api/content/updates - Get all updates
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('updates', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;
    const { searchParams } = new URL(request.url);
    
    const isPublic = searchParams.get('public') !== 'false';
    const isFeatured = searchParams.get('featured') === 'true';
    const categorySlug = searchParams.get('category');
    const limit = parseInt(searchParams.get('limit') || '100');
    
    const where: any = {};
    
    // If not admin, only return public updates
    if (!session?.user || session.user.role !== 'ADMIN') {
      where.isPublic = true;
    } else if (isPublic) {
      where.isPublic = true;
    }
    
    if (isFeatured) {
      where.isFeatured = true;
    }

    const updates = await storage.update.findMany({
      publicCache: !session?.user || session.user.role !== 'ADMIN',
      where,
      include: {
        mainImage: true,
        author: true,
        categories: true,
      },
      orderBy: [{ isFeatured: 'desc' }, { publishDate: 'desc' }, { orderIndex: 'asc' }],
      take: limit,
    });

    return NextResponse.json({
      success: true,
      data: updates,
    });
  } catch (error) {
    console.error('Error fetching updates:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch updates' },
      { status: 500 }
    );
  }
}

// POST /api/content/updates - Create a new update (Admin only)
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
    const validatedData = CreateUpdateSchema.parse(body);

    // Check if slug already exists
    const existingUpdate = await storage.update.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingUpdate) {
      return NextResponse.json(
        { success: false, error: 'An update with this slug already exists' },
        { status: 400 }
      );
    }

    // Parse publish date
    let publishDate: Date | undefined;
    if (validatedData.publishDate) {
      publishDate = new Date(validatedData.publishDate);
      if (isNaN(publishDate.getTime())) {
        publishDate = undefined;
      }
    }

    const update = await storage.update.create({
      data: {
        ...validatedData,
        publishDate,
        author: validatedData.authorId ? {
          connect: { id: validatedData.authorId },
        } : undefined,
        categories: validatedData.categoryIds ? {
          connect: validatedData.categoryIds.map((id) => ({ id })),
        } : undefined,
      },
      include: {
        mainImage: true,
        author: true,
        categories: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: update,
      message: 'Update created successfully',
    });
  } catch (error) {
    console.error('Error creating update:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create update' },
      { status: 500 }
    );
  }
}
