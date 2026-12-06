import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { timelineStorage } from '@/lib/storage';
import { revalidatePublicSiteContent } from '@/lib/public-content-cache';
import { UpdateStorySectionSchema } from '@/lib/story-schemas';

type RouteContext = { params: Promise<{ id: string }> };

function validationResponse(message: string) {
  return NextResponse.json({ success: false, error: message }, { status: 400 });
}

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
    const parsed = UpdateStorySectionSchema.safeParse(body);
    if (!parsed.success) return validationResponse(parsed.error.issues[0]?.message || 'Invalid story section.');

    const existing = await storage.storySection.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Story section not found.' }, { status: 404 });
    }

    const updated = await storage.storySection.update({
      where: { id },
      data: parsed.data,
      include: { timelineEntries: true },
    });
    revalidatePublicSiteContent();
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error('Error updating story section:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update story section.' },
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
    const existing = await storage.storySection.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Story section not found.' }, { status: 404 });
    }

    const entries = await timelineStorage.list();
    for (const entry of entries.filter((item) => item.storyId === id)) {
      await timelineStorage.delete(entry.id);
    }
    await storage.storySection.delete({ where: { id } });
    revalidatePublicSiteContent();

    return NextResponse.json({ success: true, message: 'Story section and its timeline entries deleted.' });
  } catch (error) {
    console.error('Error deleting story section:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete story section.' },
      { status: 500 }
    );
  }
}
