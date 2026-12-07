import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getPublicSiteConfig } from '@/lib/public-site-config';

const publicAssetUrl = z.string().refine((value) => {
  if (!value || (value.startsWith('/') && !value.startsWith('//'))) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
});

// Schema for updating site settings
const UpdateSiteSettingsSchema = z.object({
  siteName: z.string().optional(),
  siteTagline: z.string().optional(),
  siteDescription: z.string().optional(),
  logoUrl: publicAssetUrl.optional(),
  faviconUrl: publicAssetUrl.optional(),
  primaryColor: z.string().regex(/^#[\da-f]{6}$/i).optional().or(z.literal('')),
  secondaryColor: z.string().regex(/^#[\da-f]{6}$/i).optional().or(z.literal('')),
  accentColor: z.string().regex(/^#[\da-f]{6}$/i).optional().or(z.literal('')),
  contactEmail: z.string().email().optional().or(z.literal('')),
  contactPhone: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  googleAnalytics: z.string().regex(/^G-[A-Z0-9]+$/i).optional().or(z.literal('')),
  googleVerification: z.string().optional().or(z.literal('')),
});

function filterPublicContactSettings<T extends { contactEmail?: string | null; contactPhone?: string | null; address?: string | null }>(
  settings: T,
  featureFlags: Record<string, boolean>
) {
  return {
    ...settings,
    contactEmail: featureFlags.contact && featureFlags.contact_email ? settings.contactEmail : undefined,
    contactPhone: featureFlags.contact && featureFlags.contact_whatsapp ? settings.contactPhone : undefined,
    address: featureFlags.contact ? settings.address : undefined,
  };
}

// GET /api/settings/site - Get site settings
export async function GET() {
  try {
    const [session, { featureFlags }] = await Promise.all([auth(), getPublicSiteConfig()]);
    const settings = await storage.siteSettings.findFirst({
      where: { id: 'default' },
    });
    const isAdminUser = session?.user?.role === 'ADMIN';
    
    if (!settings) {
      const defaultSettings = {
        id: 'default',
        siteName: 'The Area Boys',
        siteTagline: 'Different schools. Same sound.',
        siteDescription: 'A group of friends brought together by music, united by friendship, and driven by a shared passion for making music and seeing just how far it can take them.',
        logoUrl: null,
        faviconUrl: null,
        primaryColor: '#1a1a1a',
        secondaryColor: '#f5f5f0',
        accentColor: '#8b5cf6',
        contactEmail: null,
        contactPhone: null,
        address: null,
        googleAnalytics: null,
        googleVerification: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Return default settings if none exist
      return NextResponse.json({
        success: true,
        data: isAdminUser ? defaultSettings : filterPublicContactSettings(defaultSettings, featureFlags),
      });
    }
    
    return NextResponse.json({
      success: true,
      data: isAdminUser ? settings : filterPublicContactSettings(settings, featureFlags),
    });
  } catch (error) {
    console.error('Error fetching site settings:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch site settings' },
      { status: 500 }
    );
  }
}

// PUT /api/settings/site - Update site settings (Admin only)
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
    const validatedData = UpdateSiteSettingsSchema.parse(body);
    
    // Clean up empty strings
    const cleanData = Object.fromEntries(
      Object.entries(validatedData).map(([key, value]) => [
        key,
        value === '' && key !== 'googleAnalytics' && key !== 'googleVerification' ? undefined : value,
      ])
    );
    
    const settings = await storage.siteSettings.upsert({
      where: { id: 'default' },
      create: {
        id: 'default',
        ...cleanData,
      },
      update: {
        ...cleanData,
        updatedAt: new Date(),
      },
    });
    
    return NextResponse.json({
      success: true,
      data: settings,
      message: SUCCESS_MESSAGES.SETTINGS.UPDATED,
    });
  } catch (error) {
    console.error('Error updating site settings:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update site settings' },
      { status: 500 }
    );
  }
}
