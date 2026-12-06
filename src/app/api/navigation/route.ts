import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { CreateNavigationSchema } from '@/lib/navigation-schemas';

// GET /api/navigation - Get all navigation menus
export async function GET() {
  try {
    const session = await auth();
    if (session?.user?.role === 'ADMIN') {
      const navigations = await storage.navigation.findMany({
        orderBy: { orderIndex: 'asc' },
      });
      const items = await storage.navigationItem.findMany({
        orderBy: { orderIndex: 'asc' },
      });

      return NextResponse.json({
        success: true,
        data: navigations.map((navigation: { id: string }) => ({
          ...navigation,
          items: items.filter((item: { navigationId: string }) => item.navigationId === navigation.id),
        })),
      });
    }

    const navigations = await storage.navigation.findMany({
      where: { isActive: true },
      include: {
        items: {
          where: { isActive: true, parentId: null },
          include: {
            children: {
              where: { isActive: true },
              orderBy: { orderIndex: 'asc' },
            },
            featureToggle: true,
          },
          orderBy: { orderIndex: 'asc' },
        },
      },
      orderBy: { orderIndex: 'asc' },
    });

    return NextResponse.json({
      success: true,
      data: navigations,
    });
  } catch (error) {
    console.error('Error fetching navigation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch navigation' },
      { status: 500 }
    );
  }
}

// POST /api/navigation - Create a new navigation menu (Admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    const body: unknown = await request.json().catch(() => undefined);
    const parsed = CreateNavigationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || 'Invalid navigation menu.' },
        { status: 400 }
      );
    }
    const validatedData = parsed.data;

    // Check if navigation with this name already exists
    const existingNavigation = await storage.navigation.findUnique({
      where: { name: validatedData.name },
    });

    if (existingNavigation) {
      return NextResponse.json(
        { success: false, error: 'A navigation with this name already exists' },
        { status: 400 }
      );
    }

    const navigation = await storage.navigation.create({
      data: validatedData,
      include: { items: true },
    });

    return NextResponse.json(
      { success: true, data: navigation, message: 'Navigation created successfully' },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating navigation:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create navigation' },
      { status: 500 }
    );
  }
}
