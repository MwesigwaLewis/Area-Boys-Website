import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  mediaEngagementStorage,
  memoryStorage,
  performanceStorage,
  type MediaEngagementContentType,
} from '@/lib/storage';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

export const dynamic = 'force-dynamic';

const VISITOR_COOKIE = 'area-boys-media-visitor';
const LIKE_REQUEST_SCHEMA = z.object({ liked: z.boolean() });

type RouteParams = { params: Promise<{ type: string; id: string }> };

async function loadPublicTarget(type: string, id: string) {
  if (type !== 'memory' && type !== 'performance') return null;

  const contentType = type as MediaEngagementContentType;
  let isPublic = false;
  let likesEnabledForItem = false;
  let downloadsEnabledForItem = false;
  let hasUploadedMedia = false;
  if (contentType === 'memory') {
    const item = await memoryStorage.findById(id);
    if (!item) return null;
    isPublic = item.isPublic;
    likesEnabledForItem = item.likesEnabled !== false;
    downloadsEnabledForItem = item.downloadsEnabled !== false;
    hasUploadedMedia = Boolean(item.mainImageId);
  } else {
    const item = await performanceStorage.findById(id);
    if (!item) return null;
    isPublic = item.isPublic;
    likesEnabledForItem = item.likesEnabled !== false;
    downloadsEnabledForItem = item.downloadsEnabled !== false;
    hasUploadedMedia = Boolean(item.videoId);
  }
  if (!isPublic) return null;

  const [sectionEnabled, likesGloballyEnabled, downloadsGloballyEnabled] = await Promise.all([
    isPublicFeatureEnabled(contentType === 'memory' ? 'memories' : 'performances'),
    isPublicFeatureEnabled('media_likes'),
    isPublicFeatureEnabled('media_download_counts'),
  ]);
  if (!sectionEnabled) return null;

  return {
    contentType,
    likesEnabled: likesEnabledForItem && likesGloballyEnabled,
    downloadsEnabled: downloadsEnabledForItem && downloadsGloballyEnabled && hasUploadedMedia,
  };
}

function getVisitorId(request: NextRequest): string | null {
  const value = request.cookies.get(VISITOR_COOKIE)?.value;
  return value && /^[\da-f]{8}-([\da-f]{4}-){3}[\da-f]{12}$/i.test(value) ? value : null;
}

function setVisitorCookie(response: NextResponse, visitorId: string): void {
  response.cookies.set(VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { type, id } = await params;
    const target = await loadPublicTarget(type, id);
    if (!target || (!target.likesEnabled && !target.downloadsEnabled)) {
      return NextResponse.json({ success: false, error: 'Media interactions are unavailable.' }, { status: 404 });
    }

    const visitorId = target.likesEnabled ? getVisitorId(request) || randomUUID() : null;
    const [likes, downloads, liked] = await Promise.all([
      target.likesEnabled ? mediaEngagementStorage.likeCount(target.contentType, id) : null,
      target.downloadsEnabled ? mediaEngagementStorage.downloadCount(target.contentType, id) : null,
      target.likesEnabled && visitorId
        ? mediaEngagementStorage.hasLiked(target.contentType, id, visitorId)
        : false,
    ]);
    const response = NextResponse.json({
      success: true,
      data: { likes, downloads, liked },
    });
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
    if (target.likesEnabled && visitorId && !getVisitorId(request)) {
      setVisitorCookie(response, visitorId);
    }
    return response;
  } catch (error) {
    console.error('Error fetching media interactions:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to load media interactions.' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const { type, id } = await params;
    const target = await loadPublicTarget(type, id);
    if (!target || !target.likesEnabled) {
      return NextResponse.json({ success: false, error: 'Likes are unavailable for this item.' }, { status: 404 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ success: false, error: 'Invalid like request.' }, { status: 400 });
    }

    const parsed = LIKE_REQUEST_SCHEMA.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid like request.' },
        { status: 400 }
      );
    }

    const visitorId = getVisitorId(request) || randomUUID();
    const likes = await mediaEngagementStorage.setLiked(
      target.contentType,
      id,
      visitorId,
      parsed.data.liked
    );
    const response = NextResponse.json({
      success: true,
      data: { likes, liked: parsed.data.liked },
    });
    response.headers.set('Cache-Control', 'private, no-store, max-age=0');
    if (!getVisitorId(request)) setVisitorCookie(response, visitorId);
    return response;
  } catch (error) {
    console.error('Error updating media like:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update like.' },
      { status: 500 }
    );
  }
}
