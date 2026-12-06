import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getNavigationPathError, UpdateNavigationItemSchema } from '@/lib/navigation-schemas';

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
    const parsed = UpdateNavigationItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid navigation item.' },
        { status: 400 }
      );
    }

    const existing = await storage.navigationItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Navigation item not found.' }, { status: 404 });
    }

    const pathError = getNavigationPathError(
      parsed.data.path ?? existing.path,
      parsed.data.isExternal ?? existing.isExternal
    );
    if (pathError) {
      return NextResponse.json({ success: false, error: pathError }, { status: 400 });
    }

    if (parsed.data.parentId) {
      const parent = await storage.navigationItem.findUnique({ where: { id: parsed.data.parentId } });
      if (!parent || parent.navigationId !== existing.navigationId || parent.parentId || parent.id === id) {
        return NextResponse.json(
          { success: false, error: 'A submenu must belong to a different top-level item in this menu.' },
          { status: 400 }
        );
      }
    }
    if (parsed.data.featureToggleId) {
      const feature = await storage.featureToggle.findUnique({ where: { id: parsed.data.featureToggleId } });
      if (!feature) {
        return NextResponse.json({ success: false, error: 'Feature toggle not found.' }, { status: 400 });
      }
    }

    const { parentId, featureToggleId, ...fields } = parsed.data;
    const data = {
      ...fields,
      ...(parentId !== undefined ? { parentId: parentId || undefined } : {}),
      ...(featureToggleId !== undefined ? { featureToggleId: featureToggleId || undefined } : {}),
    };
    const item = await storage.navigationItem.update({ where: { id }, data });
    return NextResponse.json({ success: true, data: item });
  } catch (error) {
    console.error('Error updating navigation item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update navigation item.' },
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
    const existing = await storage.navigationItem.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Navigation item not found.' }, { status: 404 });
    }

    const children = await storage.navigationItem.findMany({ where: { parentId: id } });
    for (const child of children) {
      await storage.navigationItem.delete({ where: { id: child.id } });
    }
    await storage.navigationItem.delete({ where: { id } });
    return NextResponse.json({ success: true, message: 'Navigation item deleted.' });
  } catch (error) {
    console.error('Error deleting navigation item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete navigation item.' },
      { status: 500 }
    );
  }
}
