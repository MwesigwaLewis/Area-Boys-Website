import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { z } from 'zod';
import { SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

// Schema for guestbook entry
const GuestbookEntrySchema = z.object({
  name: z.string().min(1, { message: 'Name is required' }).max(100),
  email: z.string().email().optional(),
  message: z.string().min(1, { message: 'Message is required' }).max(2000),
});

export type GuestbookEntryData = z.infer<typeof GuestbookEntrySchema>;

// GET /api/guestbook - Get all guestbook entries
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const isAdmin = session?.user?.role === 'ADMIN';
    if (!(await isPublicFeatureEnabled('guestbook')) && !isAdmin) {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const isApproved = searchParams.get('approved') === 'true';
    const isPublic = searchParams.get('public') === 'true';
    
    const entries = await storage.guestbookEntry.findMany({
      where: isAdmin
        ? {
            isApproved: isApproved ? true : undefined,
            isPublic: isPublic ? true : undefined,
          }
        : { isApproved: true, isPublic: true },
      include: {
        replies: {
          where: isAdmin ? {} : { isApproved: true, isPublic: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const topLevelEntries = entries.filter((entry: { parentId?: string }) => !entry.parentId);
    const publicEntries = isAdmin
      ? topLevelEntries
      : topLevelEntries.map((entry: { email?: string; replies?: Array<{ email?: string }> }) => ({
          ...entry,
          email: undefined,
          replies: entry.replies?.map((reply) => ({ ...reply, email: undefined })),
        }));

    return NextResponse.json({
      success: true,
      data: publicEntries,
    });
  } catch (error) {
    console.error('Error fetching guestbook entries:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch guestbook entries' },
      { status: 500 }
    );
  }
}

// POST /api/guestbook - Create a new guestbook entry
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!(await isPublicFeatureEnabled('guestbook')) && session?.user?.role !== 'ADMIN') {
      return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
    }

    const body: unknown = await request.json();
    const validatedData = GuestbookEntrySchema.parse(body);

    // Check if user is authenticated
    const isAdmin = session?.user?.role === 'ADMIN';
    const isMember = session?.user?.role === 'MEMBER';
    
    // If user is authenticated, use their info
    const entry = await storage.guestbookEntry.create({
      data: {
        name: isAdmin || isMember ? session.user.username : validatedData.name,
        email: isAdmin || isMember ? session.user.email : validatedData.email,
        message: validatedData.message,
        isApproved: isAdmin, // Auto-approve if admin
        isPublic: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: entry,
      message: isAdmin ? SUCCESS_MESSAGES.MEDIA.UPLOADED : 'Your message is pending approval',
    });
  } catch (error) {
    console.error('Error creating guestbook entry:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create guestbook entry' },
      { status: 500 }
    );
  }
}
