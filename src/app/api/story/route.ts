import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';
import { revalidatePublicSiteContent } from '@/lib/public-content-cache';
import { CreateStorySectionSchema } from '@/lib/story-schemas';

// GET /api/story - Get all story sections with timeline entries
export async function GET() {
  try {
    const session = await auth();
    const isAdminRequest = session?.user?.role === 'ADMIN';
    const disabledResponse = await getFeatureNotFoundResponse('story', isAdminRequest);
    if (disabledResponse) return disabledResponse;

    const storySections = await storage.storySection.findMany({
      publicCache: !isAdminRequest,
      where: isAdminRequest ? {} : { isActive: true },
      include: {
        timelineEntries: {
          where: isAdminRequest ? {} : { isActive: true },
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

    const body: unknown = await request.json().catch(() => undefined);
    const parsed = CreateStorySectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid story section.' },
        { status: 400 }
      );
    }

    const storySection = await storage.storySection.create({
      data: parsed.data,
      include: { timelineEntries: true },
    });
    revalidatePublicSiteContent();

    return NextResponse.json(
      { success: true, data: storySection, message: 'Story section created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating story section:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create story section' },
      { status: 500 }
    );
  }
}
