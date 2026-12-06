import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { UpdateNavigationSchema } from '@/lib/navigation-schemas';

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
    const parsed = UpdateNavigationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid navigation menu.' },
        { status: 400 }
      );
    }

    const existing = await storage.navigation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Navigation menu not found.' }, { status: 404 });
    }

    if (parsed.data.name && parsed.data.name !== existing.name) {
      const duplicate = await storage.navigation.findUnique({ where: { name: parsed.data.name } });
      if (duplicate) {
        return NextResponse.json({ success: false, error: 'A navigation with this name already exists.' }, { status: 409 });
      }
    }

    const navigation = await storage.navigation.update({
      where: { id },
      data: parsed.data,
    });
    return NextResponse.json({ success: true, data: navigation });
  } catch (error) {
    console.error('Error updating navigation menu:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update navigation menu.' },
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
    const existing = await storage.navigation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Navigation menu not found.' }, { status: 404 });
    }

    const items = await storage.navigationItem.findMany({ where: { navigationId: id } });
    for (const item of items) {
      await storage.navigationItem.delete({ where: { id: item.id } });
    }
    await storage.navigation.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Navigation menu deleted.' });
  } catch (error) {
    console.error('Error deleting navigation menu:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete navigation menu.' },
      { status: 500 }
    );
  }
}
