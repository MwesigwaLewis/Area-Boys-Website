import { NextResponse } from 'next/server';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

export async function getFeatureNotFoundResponse(featureName: string, isAdminUser: boolean) {
  if (isAdminUser || await isPublicFeatureEnabled(featureName)) return null;
  return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
}
