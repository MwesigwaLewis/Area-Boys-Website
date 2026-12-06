import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { z } from 'zod';
import { ERROR_MESSAGES } from '@/lib/constants';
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
  backgroundImageId: z.string().nullable().optional(),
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

    const body: unknown = await request.json().catch(() => undefined);
    const parsed = UpdateHeroSectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid hero section.' },
        { status: 400 }
      );
    }

    const heroSection = await storage.heroSection.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...parsed.data,
      },
      update: {
        ...parsed.data,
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
    return NextResponse.json(
      { success: false, error: 'Failed to update hero section' },
      { status: 500 }
    );
  }
}
