import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Schema for creating a story section
const CreateStorySectionSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  isActive: z.boolean().default(true),
  orderIndex: z.number().default(0),
});

// Schema for creating a timeline entry
const CreateTimelineEntrySchema = z.object({
  storyId: z.string(),
  date: z.string(),
  title: z.string().min(1).max(200),
  description: z.string().max(5000),
  location: z.string().max(200).optional(),
  isActive: z.boolean().default(true),
  orderIndex: z.number().default(0),
  photographId: z.string().optional(),
});

// GET /api/story - Get all story sections with timeline entries
export async function GET() {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('story', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;

    const storySections = await storage.storySection.findMany({
      where: { isActive: true },
      include: {
        timelineEntries: {
          where: { isActive: true },
          include: { photograph: true },
          orderBy: { date: 'asc' },
        },
      },
      orderBy: { orderIndex: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: storySections,
    });
  } catch (error) {
    console.error('Error fetching story:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch story' },
      { status: 500 }
    );
  }
}

// POST /api/story - Create a new story section (Admin only)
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
    const validatedData = CreateStorySectionSchema.parse(body);

    const storySection = await storage.storySection.create({
      data: validatedData,
      include: { timelineEntries: true },
    });

    return NextResponse.json({
      success: true,
      data: storySection,
      message: 'Story section created successfully',
    });
  } catch (error) {
    console.error('Error creating story section:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create story section' },
      { status: 500 }
    );
  }
}
