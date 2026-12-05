import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES, FEATURE_STATUS } from '@/lib/constants';
import storage from '@/lib/db-helpers';

// Schema for updating feature toggle
import { UpdateFeatureToggleSchema } from '@/lib/route-schemas';

// Schema for creating feature toggle
const CreateFeatureToggleSchema = z.object({
  featureName: z.string().min(1),
  displayName: z.string().min(1),
  description: z.string().optional(),
  category: z.string().min(1),
  status: z.enum(['ENABLED', 'DISABLED', 'HIDDEN']).default('ENABLED'),
  orderIndex: z.number().default(0),
});

// GET /api/settings/features - Get all feature toggles
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') as string | undefined;
    
    const features = await storage.featureToggle.findMany({
      where: category ? { category } : {},
      orderBy: [{ category: 'asc' }, { orderIndex: 'asc' }],
    });
    
    return NextResponse.json({
      success: true,
      data: features,
    });
  } catch (error) {
    console.error('Error fetching feature toggles:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch feature toggles' },
      { status: 500 }
    );
  }
}

// POST /api/settings/features - Create a new feature toggle (Admin only)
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
    const validatedData = CreateFeatureToggleSchema.parse(body);
    
    // Check if feature already exists
    const existingFeature = await storage.featureToggle.findUnique({
      where: { featureName: validatedData.featureName },
    });
    
    if (existingFeature) {
      return NextResponse.json(
        { success: false, error: 'Feature toggle already exists' },
        { status: 400 }
      );
    }
    
    const feature = await storage.featureToggle.create({
      data: validatedData,
    });
    
    return NextResponse.json({
      success: true,
      data: feature,
      message: 'Feature toggle created successfully',
    });
  } catch (error) {
    console.error('Error creating feature toggle:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create feature toggle' },
      { status: 500 }
    );
  }
}
