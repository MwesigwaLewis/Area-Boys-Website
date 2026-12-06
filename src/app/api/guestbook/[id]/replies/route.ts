import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { z } from 'zod';

type RouteContext = { params: Promise<{ id: string }> };

const CreateReplySchema = z.object({
  message: z.string().trim().min(1).max(2000),
});

export async function POST(request: NextRequest, { params }: RouteContext) {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') {
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
      { status: 403 }
    );
  }

  try {
    const { id: parentId } = await params;
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = CreateReplySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid reply.' },
        { status: 400 }
      );
    }

    const parent = await storage.guestbookEntry.findUnique({ where: { id: parentId } });
    if (!parent || parent.parentId) {
      return NextResponse.json({ success: false, error: 'Guestbook entry not found.' }, { status: 404 });
    }

    const reply = await storage.guestbookEntry.create({
      data: {
        name: session.user.username,
        email: session.user.email || undefined,
        message: parsed.data.message,
        isApproved: true,
        isPublic: true,
        parentId,
      },
    });
    return NextResponse.json({ success: true, data: reply }, { status: 201 });
  } catch (error) {
    console.error('Error creating guestbook reply:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create guestbook reply.' },
      { status: 500 }
    );
  }
}
