import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import { revalidatePublicSiteContent } from '@/lib/public-content-cache';
import { timelineStorage, type TimelineEntry } from '@/lib/storage';
import { UpdateTimelineEntrySchema } from '@/lib/story-schemas';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = UpdateTimelineEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid timeline entry.' },
        { status: 400 }
      );
    }

    const existing = await timelineStorage.findById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Timeline entry not found.' }, { status: 404 });
    }

    const { photographId, ...fields } = parsed.data;
    const update: Partial<TimelineEntry> = { ...fields };
    if (photographId !== undefined) update.photographId = photographId || undefined;

    const entry = await timelineStorage.update(id, update);
    revalidatePublicSiteContent();
    return NextResponse.json({ success: true, data: entry });
  } catch (error) {
    console.error('Error updating timeline entry:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update timeline entry.' },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const existing = await timelineStorage.findById(id);
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Timeline entry not found.' }, { status: 404 });
    }

    await timelineStorage.delete(id);
    revalidatePublicSiteContent();
    return NextResponse.json({ success: true, message: 'Timeline entry deleted.' });
  } catch (error) {
    console.error('Error deleting timeline entry:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete timeline entry.' },
      { status: 500 }
    );
  }
}
