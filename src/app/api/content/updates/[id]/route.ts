import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { CreateUpdateSchema } from '@/lib/route-schemas';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Helper to create update schema from create schema
const UpdateUpdateSchema = CreateUpdateSchema.partial().omit({ slug: true });

// GET /api/content/updates/[id] - Get a specific update
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('updates', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;

    const update = await storage.update.findUnique({
      where: { id },
      include: {
        mainImage: true,
        author: true,
        categories: true,
      },
    });

    if (!update) {
      return NextResponse.json(
        { success: false, error: 'Update not found' },
        { status: 404 }
      );
    }

    // Check if update is public or user has permission
    if (!update.isPublic && !session?.user) {
      return NextResponse.json(
        { success: false, error: 'Update not found' },
        { status: 404 }
      );
    }

    if (!update.isPublic && session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: update,
    });
  } catch (error) {
    console.error('Error fetching update:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch update' },
      { status: 500 }
    );
  }
}

// PUT /api/content/updates/[id] - Update an update (Admin only)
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
    const validatedData = UpdateUpdateSchema.parse(body);

    const existingUpdate = await storage.update.findUnique({
      where: { id },
    });

    if (!existingUpdate) {
      return NextResponse.json(
        { success: false, error: 'Update not found' },
        { status: 404 }
      );
    }

    // Parse publish date
    let publishDate = existingUpdate.publishDate;
    if (validatedData.publishDate) {
      publishDate = new Date(validatedData.publishDate);
      if (isNaN(publishDate.getTime())) {
        publishDate = undefined;
      }
    }

    const update = await storage.update.update({
      where: { id },
      data: {
        ...validatedData,
        publishDate,
        author: validatedData.authorId ? {
          connect: { id: validatedData.authorId },
        } : undefined,
        categories: validatedData.categoryIds ? {
          set: validatedData.categoryIds.map((id) => ({ id })),
        } : undefined,
        updatedAt: new Date(),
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
      message: 'Update updated successfully',
    });
  } catch (error) {
    console.error('Error updating update:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update update' },
      { status: 500 }
    );
  }
}

// DELETE /api/content/updates/[id] - Delete an update (Admin only)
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

    const existingUpdate = await storage.update.findUnique({
      where: { id },
    });

    if (!existingUpdate) {
      return NextResponse.json(
        { success: false, error: 'Update not found' },
        { status: 404 }
      );
    }

    await storage.update.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Update deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting update:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete update' },
      { status: 500 }
    );
  }
}
