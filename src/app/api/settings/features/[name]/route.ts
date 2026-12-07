import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { UpdateFeatureToggleSchema } from '@/lib/route-schemas';
import { DEFAULT_FEATURE_TOGGLES, ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { z } from 'zod';
import storage from '@/lib/db-helpers';

// GET /api/settings/features/[name] - Get a specific feature toggle
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;
    
    const feature = await storage.featureToggle.findUnique({
      where: { featureName: name },
    });
    
    if (!feature) {
      return NextResponse.json(
        { success: false, error: 'Feature toggle not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: feature,
    });
  } catch (error) {
    console.error('Error fetching feature toggle:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch feature toggle' },
      { status: 500 }
    );
  }
}

// PUT /api/settings/features/[name] - Update a feature toggle (Admin only)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;
    const session = await auth();
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const validatedData = UpdateFeatureToggleSchema.parse(body);
    
    const feature = await storage.featureToggle.findUnique({
      where: { featureName: name },
    });
    
    if (!feature) {
      return NextResponse.json(
        { success: false, error: 'Feature toggle not found' },
        { status: 404 }
      );
    }
    
    const updatedFeature = await storage.featureToggle.update({
      where: { featureName: name },
      data: {
        ...validatedData,
        updatedAt: new Date(),
      },
    });
    
    return NextResponse.json({
      success: true,
      data: updatedFeature,
      message: SUCCESS_MESSAGES.SETTINGS.UPDATED,
    });
  } catch (error) {
    console.error('Error updating feature toggle:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update feature toggle' },
      { status: 500 }
    );
  }
}

// DELETE /api/settings/features/[name] - Delete a feature toggle (Admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  try {
    const { name } = await params;
    const session = await auth();
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    if (DEFAULT_FEATURE_TOGGLES.some((feature) => feature.featureName === name)) {
      return NextResponse.json(
        { success: false, error: 'Built-in feature toggles cannot be deleted. Disable them instead.' },
        { status: 400 }
      );
    }
    
    const feature = await storage.featureToggle.findUnique({
      where: { featureName: name },
    });
    
    if (!feature) {
      return NextResponse.json(
        { success: false, error: 'Feature toggle not found' },
        { status: 404 }
      );
    }
    
    await storage.featureToggle.delete({
      where: { featureName: name },
    });
    
    return NextResponse.json({
      success: true,
      message: 'Feature toggle deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting feature toggle:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete feature toggle' },
      { status: 500 }
    );
  }
}
