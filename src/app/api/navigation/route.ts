import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';

// Schema for creating navigation
const CreateNavigationSchema = z.object({
  name: z.string().min(1).max(50),
  label: z.string().min(1).max(100),
  isActive: z.boolean().default(true),
  orderIndex: z.number().default(0),
});

// Schema for creating navigation item
const CreateNavigationItemSchema = z.object({
  navigationId: z.string(),
  label: z.string().min(1).max(100),
  path: z.string().min(1).max(500),
  isExternal: z.boolean().default(false),
  isActive: z.boolean().default(true),
  orderIndex: z.number().default(0),
  parentId: z.string().optional(),
  featureToggleId: z.string().optional(),
});

// GET /api/navigation - Get all navigation menus
export async function GET(request: NextRequest) {
  try {
    const navigations = await storage.navigation.findMany({
      where: { isActive: true },
      include: {
        items: {
          where: { isActive: true, parentId: null },
          include: {
            children: {
              where: { isActive: true },
              orderBy: { orderIndex: 'asc' },
            },
            featureToggle: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
      orderBy: { orderIndex: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: navigations,
    });
  } catch (error) {
    console.error('Error fetching navigation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch navigation' },
      { status: 500 }
    );
  }
}

// POST /api/navigation - Create a new navigation menu (Admin only)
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
    const validatedData = CreateNavigationSchema.parse(body);

    // Check if navigation with this name already exists
    const existingNavigation = await storage.navigation.findUnique({
      where: { name: validatedData.name },
    });

    if (existingNavigation) {
      return NextResponse.json(
        { success: false, error: 'A navigation with this name already exists' },
        { status: 400 }
      );
    }

    const navigation = await storage.navigation.create({
      data: validatedData,
      include: { items: true },
    });

    return NextResponse.json({
      success: true,
      data: navigation,
      message: 'Navigation created successfully',
    });
  } catch (error) {
    console.error('Error creating navigation:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create navigation' },
      { status: 500 }
    );
  }
}
