import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Schema for creating a memory
import { CreateMemorySchema } from '@/lib/route-schemas';

// GET /api/content/memories - Get all memories
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('memories', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;
    const { searchParams } = new URL(request.url);
    
    const isPublic = searchParams.get('public') !== 'false';
    const isFeatured = searchParams.get('featured') === 'true';
    const limitParam = searchParams.get('limit') || '100';
    const limit = limitParam === 'all' ? undefined : parseInt(limitParam);
    const isAdminUser = session?.user?.role === 'ADMIN';
    
    const where: any = {};
    
    // If not admin, only return public memories
    if (!isAdminUser) {
      where.isPublic = true;
    } else if (isPublic) {
      where.isPublic = true;
    }
    
    if (isFeatured) {
      where.isFeatured = true;
    }

    const memories = await storage.memory.findMany({
      publicCache: !isAdminUser,
      where,
      include: {
        mainImage: true,
        members: true,
        songs: true,
        events: true,
        publisher: isAdminUser,
      },
      orderBy: [{ isFeatured: 'desc' }, { orderIndex: 'asc' }, { date: 'desc' }],
      take: limit,
    });
    const responseMemories = isAdminUser
      ? memories
      : memories.map((memory: any) => {
          const publicMemory = { ...memory };
          delete publicMemory.publishedByUserId;
          delete publicMemory.publishedByName;
          delete publicMemory.publishedByUsername;
          return publicMemory;
        });

    return NextResponse.json({
      success: true,
      data: responseMemories,
    });
  } catch (error) {
    console.error('Error fetching memories:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch memories' },
      { status: 500 }
    );
  }
}

// POST /api/content/memories - Create a memory
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const isAdminUser = session?.user?.role === 'ADMIN';

    if (!session?.user || (!isAdminUser && session.user.role !== 'MEMBER')) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    if (!isAdminUser) {
      const disabledResponse = await getFeatureNotFoundResponse('memories', false);
      if (disabledResponse) return disabledResponse;

      const user = await userStorage.findById(session.user.id);
      if (!user || user.canUploadMemories === false) {
        return NextResponse.json(
          { success: false, error: 'Memory uploads are disabled for this account' },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const validatedData = CreateMemorySchema.parse(body);
    if (!isAdminUser) {
      if (!validatedData.mainImageId) {
        return NextResponse.json(
          { success: false, error: 'Upload a photo or video before sharing your memory' },
          { status: 400 }
        );
      }

      const media = await mediaStorage.findById(validatedData.mainImageId);
      if (!media || !['IMAGE', 'VIDEO'].includes(media.mediaType) || !media.isPublic) {
        return NextResponse.json(
          { success: false, error: 'Select a public photo or video for your memory' },
          { status: 400 }
        );
      }
    }

    // Check if slug already exists
    const existingMemory = await storage.memory.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingMemory) {
      return NextResponse.json(
        { success: false, error: 'A memory with this slug already exists' },
        { status: 400 }
      );
    }

    const publisherMember = await memberStorage.findByUserId(session.user.id);
    // Parse date if provided
    let dateValue: Date | undefined;
    if (validatedData.date) {
      dateValue = new Date(validatedData.date);
      if (isNaN(dateValue.getTime())) {
        dateValue = undefined;
      }
    }

    const memory = await storage.memory.create({
      data: {
        ...validatedData,
        likesEnabled: isAdminUser ? validatedData.likesEnabled : true,
        downloadsEnabled: isAdminUser ? validatedData.downloadsEnabled : true,
        publishedByUserId: session.user.id,
        publishedByName: publisherMember?.displayName || session.user.username,
        publishedByUsername: session.user.username,
        isPublic: isAdminUser ? validatedData.isPublic : true,
        isFeatured: isAdminUser ? validatedData.isFeatured : false,
        date: dateValue,
        members: validatedData.memberIds ? {
          connect: validatedData.memberIds.map((id) => ({ id })),
        } : undefined,
        songs: validatedData.songIds ? {
          connect: validatedData.songIds.map((id) => ({ id })),
        } : undefined,
      },
      include: {
        mainImage: true,
        members: true,
        songs: true,
        publisher: isAdminUser,
      },
    });
    const responseMemory = { ...memory };
    if (!isAdminUser) {
      delete responseMemory.publishedByUserId;
      delete responseMemory.publishedByName;
      delete responseMemory.publishedByUsername;
    }

    return NextResponse.json({
      success: true,
      data: responseMemory,
      message: 'Memory created successfully',
    });
  } catch (error) {
    console.error('Error creating memory:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create memory' },
      { status: 500 }
    );
  }
}
