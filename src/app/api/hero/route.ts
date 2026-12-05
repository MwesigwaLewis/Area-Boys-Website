import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';

// Schema for updating hero section
const UpdateHeroSectionSchema = z.object({
  title: z.string().min(1).max(200),
  subtitle: z.string().max(200),
  ctaText: z.string().max(100).optional(),
  ctaPath: z.string().max(200).optional(),
  description: z.string().max(500).optional(),
  isActive: z.boolean().default(true),
  backgroundImageId: z.string().optional(),
});

// GET /api/hero - Get the hero section
export async function GET() {
  try {
    const session = await auth();
    const disabledResponse = await getFeatureNotFoundResponse('homepage', session?.user?.role === 'ADMIN');
    if (disabledResponse) return disabledResponse;

    const heroSection = await storage.heroSection.findFirst({
      include: { backgroundImage: true },
    });

    if (!heroSection) {
      // Return default hero section
      return NextResponse.json({
        success: true,
        data: {
          id: 'default',
          title: 'The Area Boys',
          subtitle: 'Different schools. Same sound.',
          ctaText: 'Explore Our Journey',
          ctaPath: '/story',
          isActive: true,
          backgroundImageId: null,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: heroSection,
    });
  } catch (error) {
    console.error('Error fetching hero section:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch hero section' },
      { status: 500 }
    );
  }
}

// PUT /api/hero - Update the hero section (Admin only)
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = UpdateHeroSectionSchema.parse(body);

    const heroSection = await storage.heroSection.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...validatedData,
      },
      update: {
        ...validatedData,
        updatedAt: new Date(),
      },
      include: { backgroundImage: true },
    });

    return NextResponse.json({
      success: true,
      data: heroSection,
      message: 'Hero section updated successfully',
    });
  } catch (error) {
    console.error('Error updating hero section:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update hero section' },
      { status: 500 }
    );
  }
}
