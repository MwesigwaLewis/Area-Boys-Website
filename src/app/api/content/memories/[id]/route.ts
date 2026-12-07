import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { CreateMemorySchema } from '@/lib/route-schemas';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Helper to create update schema from create schema
const UpdateMemorySchema = CreateMemorySchema.partial().omit({ slug: true });

// GET /api/content/memories/[id] - Get a specific memory
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('memories', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;

    const memory = await storage.memory.findUnique({
      where: { id },
      include: {
        mainImage: true,
        members: true,
        songs: true,
        events: true,
      },
    });

    if (!memory) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMORY },
        { status: 404 }
      );
    }

    // Check if memory is public or user has permission
    if (!memory.isPublic && !session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMORY },
        { status: 404 }
      );
    }

    if (!memory.isPublic && session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    const responseMemory = { ...memory };
    if (session?.user?.role !== 'ADMIN') {
      delete responseMemory.publishedByUserId;
      delete responseMemory.publishedByName;
      delete responseMemory.publishedByUsername;
    }

    return NextResponse.json({
      success: true,
      data: responseMemory,
    });
  } catch (error) {
    console.error('Error fetching memory:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch memory' },
      { status: 500 }
    );
  }
}

// PUT /api/content/memories/[id] - Update a memory (Admin only)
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
    const validatedData = UpdateMemorySchema.parse(body);

    const existingMemory = await storage.memory.findUnique({
      where: { id },
    });

    if (!existingMemory) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMORY },
        { status: 404 }
      );
    }

    // Parse date if provided
    let dateValue: Date | undefined = existingMemory.date;
    if (validatedData.date) {
      dateValue = new Date(validatedData.date);
      if (isNaN(dateValue.getTime())) {
        dateValue = undefined;
      }
    }

    const memory = await storage.memory.update({
      where: { id },
      data: {
        ...validatedData,
        date: dateValue,
        members: validatedData.memberIds ? {
          set: validatedData.memberIds.map((id) => ({ id })),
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
      data: memory,
      message: 'Memory updated successfully',
    });
  } catch (error) {
    console.error('Error updating memory:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update memory' },
      { status: 500 }
    );
  }
}

// DELETE /api/content/memories/[id] - Delete a memory (Admin only)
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

    const existingMemory = await storage.memory.findUnique({
      where: { id },
    });

    if (!existingMemory) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMORY },
        { status: 404 }
      );
    }

    await storage.memory.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: 'Memory deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting memory:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete memory' },
      { status: 500 }
    );
  }
}
