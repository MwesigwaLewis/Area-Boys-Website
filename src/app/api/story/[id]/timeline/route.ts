import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { revalidatePublicSiteContent } from '@/lib/public-content-cache';
import { timelineStorage } from '@/lib/storage';
import { CreateTimelineEntrySchema } from '@/lib/story-schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
      { status: 403 }
    );
  }

  try {
    const { id: storyId } = await params;
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = CreateTimelineEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid timeline entry.' },
        { status: 400 }
      );
    }

    const story = await storage.storySection.findUnique({ where: { id: storyId } });
    if (!story) {
      return NextResponse.json({ success: false, error: 'Story section not found.' }, { status: 404 });
    }

    const timestamp = new Date().toISOString();
    const entry = await timelineStorage.create({
      ...parsed.data,
      date: parsed.data.date || '',
      storyId,
      createdAt: timestamp,
      updatedAt: timestamp,
    });
    revalidatePublicSiteContent();
    return NextResponse.json({ success: true, data: entry }, { status: 201 });
  } catch (error) {
    console.error('Error creating timeline entry:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create timeline entry.' },
      { status: 500 }
    );
  }
}
