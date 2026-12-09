import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Schema for creating a category.
// Not exported: Next.js route.ts files may only export HTTP method handlers
// and a small set of reserved config fields (dynamic, revalidate, runtime,
// etc.) — any other named export, like this schema used to be, fails the
// build's route-shape validation. Nothing outside this file imports it.
const CreateCategorySchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).optional(),
  color: z.string().optional(),
});

// GET /api/content/categories - Get all categories
export async function GET() {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('updates', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;

    const categories = await storage.updateCategory.findMany({
      publicCache: session?.user?.role !== 'ADMIN',
      orderBy: { orderIndex: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: categories,
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

// POST /api/content/categories - Create a new category (Admin only)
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
    const validatedData = CreateCategorySchema.parse(body);

    // Check if slug already exists
    const existingCategory = await storage.updateCategory.findUnique({
      where: { slug: validatedData.slug },
    });

    if (existingCategory) {
      return NextResponse.json(
        { success: false, error: 'A category with this slug already exists' },
        { status: 400 }
      );
    }

    const category = await storage.updateCategory.create({
      data: validatedData,
    });

    return NextResponse.json({
      success: true,
      data: category,
      message: 'Category created successfully',
    });
  } catch (error) {
    console.error('Error creating category:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create category' },
      { status: 500 }
    );
  }
}
