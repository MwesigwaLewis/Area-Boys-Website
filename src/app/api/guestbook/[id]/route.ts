import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { z } from 'zod';

type RouteContext = { params: Promise<{ id: string }> };

const UpdateGuestbookEntrySchema = z.object({
  message: z.string().trim().min(1).max(2000).optional(),
  isApproved: z.boolean().optional(),
  isPublic: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, 'At least one field is required.');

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
    const parsed = UpdateGuestbookEntrySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid guestbook update.' },
        { status: 400 }
      );
    }

    const existing = await storage.guestbookEntry.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Guestbook entry not found.' }, { status: 404 });
    }

    const entry = await storage.guestbookEntry.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ success: true, data: entry });
  } catch (error) {
    console.error('Error updating guestbook entry:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update guestbook entry.' },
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
    const existing = await storage.guestbookEntry.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Guestbook entry not found.' }, { status: 404 });
    }

    const replies = await storage.guestbookEntry.findMany({ where: { parentId: id } });
    for (const reply of replies) {
      await storage.guestbookEntry.delete({ where: { id: reply.id } });
    }
    await storage.guestbookEntry.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Guestbook entry deleted.' });
  } catch (error) {
    console.error('Error deleting guestbook entry:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete guestbook entry.' },
      { status: 500 }
    );
  }
}
