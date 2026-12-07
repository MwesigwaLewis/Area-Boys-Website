import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { auth } from '@/lib/auth';
import { featureToggleStorage, getRedisClient } from '@/lib/storage';
import { z } from 'zod';
import { DEFAULT_FEATURE_TOGGLES, ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';

// Schema for creating feature toggle
const CreateFeatureToggleSchema = z.object({
  featureName: z.string().min(1),
  displayName: z.string().min(1),
  description: z.string().optional(),
  category: z.string().min(1),
  status: z.enum(['ENABLED', 'DISABLED', 'HIDDEN']).default('ENABLED'),
  orderIndex: z.number().default(0),
});

const REGISTRY_SYNC_LOCK = 'feature-toggle:registry-sync-lock';

async function syncFeatureToggleRegistry(): Promise<void> {
  const redis = getRedisClient();

  for (let attempt = 0; attempt < 20; attempt += 1) {
    const lockToken = randomUUID();
    const lock = await redis.set(REGISTRY_SYNC_LOCK, lockToken, { nx: true, ex: 30 });
    if (lock !== 'OK') {
      await new Promise((resolve) => setTimeout(resolve, 50));
      continue;
    }

    try {
      const currentFeatures = (await featureToggleStorage.list()).sort(
        (left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id)
      );
      const legacyBookingFeature = currentFeatures.find((feature) => feature.featureName === 'event_booking');
      const bandBookingFeature = currentFeatures.find((feature) => feature.featureName === 'band_booking');
      if (legacyBookingFeature) {
        if (bandBookingFeature) {
          await storage.featureToggle.delete({ where: { id: legacyBookingFeature.id } });
        } else {
          await storage.featureToggle.update({
            where: { id: legacyBookingFeature.id },
            data: {
              featureName: 'band_booking',
              displayName: 'Book the Band',
              description: 'Allow visitors to request a performance by The Area Boys.',
            },
          });
        }
      }

      const migratedFeatures = (await featureToggleStorage.list()).sort(
        (left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id)
      );
      const existingNames = new Set<string>();

      for (const feature of migratedFeatures) {
        if (
          feature.featureName === 'contact_form' ||
          feature.featureName === 'event_booking' ||
          existingNames.has(feature.featureName)
        ) {
          await storage.featureToggle.delete({ where: { id: feature.id } });
          continue;
        }
        existingNames.add(feature.featureName);
      }

      for (const defaultFeature of DEFAULT_FEATURE_TOGGLES) {
        if (!existingNames.has(defaultFeature.featureName)) {
          await storage.featureToggle.create({ data: defaultFeature });
        }
      }
    } finally {
      await redis.del(REGISTRY_SYNC_LOCK);
    }
    return;
  }

  throw new Error('Feature toggle registry synchronization is already in progress.');
}

// GET /api/settings/features - Get all feature toggles
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') as string | undefined;

    if ((await auth())?.user?.role === 'ADMIN') await syncFeatureToggleRegistry();

    const storedFeatures = (await featureToggleStorage.list())
      .filter((feature) => !category || feature.category === category)
      .sort((left, right) =>
        left.category.localeCompare(right.category) || left.orderIndex - right.orderIndex
      );
    const defaults = new Map(DEFAULT_FEATURE_TOGGLES.map((feature) => [feature.featureName, feature]));
    const features = storedFeatures.map((feature) => ({
      ...feature,
      description: feature.description || defaults.get(feature.featureName)?.description,
    }));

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

    if (validatedData.featureName === 'contact_form' || validatedData.featureName === 'event_booking') {
      return NextResponse.json(
        { success: false, error: 'This feature toggle has been retired.' },
        { status: 400 }
      );
    }
    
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
