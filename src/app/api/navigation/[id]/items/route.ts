import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { CreateNavigationItemSchema } from '@/lib/navigation-schemas';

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
    const { id: navigationId } = await params;
    const body: unknown = await request.json().catch(() => undefined);
    const parsed = CreateNavigationItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid navigation item.' },
        { status: 400 }
      );
    }

    const navigation = await storage.navigation.findUnique({ where: { id: navigationId } });
    if (!navigation) {
      return NextResponse.json({ success: false, error: 'Navigation menu not found.' }, { status: 404 });
    }

    if (parsed.data.parentId) {
      const parent = await storage.navigationItem.findUnique({ where: { id: parsed.data.parentId } });
      if (!parent || parent.navigationId !== navigationId || parent.parentId) {
        return NextResponse.json(
          { success: false, error: 'A submenu must belong to a top-level item in this menu.' },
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

    const item = await storage.navigationItem.create({
      data: { ...parsed.data, navigationId },
    });
    return NextResponse.json({ success: true, data: item }, { status: 201 });
  } catch (error) {
    console.error('Error creating navigation item:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create navigation item.' },
      { status: 500 }
    );
  }
}
