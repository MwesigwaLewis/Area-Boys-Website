import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { userStorage } from '@/lib/storage';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const UpdateEmailSchema = z.object({
  email: z.preprocess(
    (value) => typeof value === 'string' ? value.trim() : value,
    z.union([
      z.string().max(254).email('Enter a valid email address'),
      z.literal(''),
    ])
  ),
});

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'MEMBER') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const user = await userStorage.findById(session.user.id);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Member account not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, data: { email: user.email ?? '' } });
  } catch (error) {
    console.error('Error fetching member email:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch email address' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'MEMBER') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const user = await userStorage.findById(session.user.id);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Member account not found' }, { status: 404 });
    }

    const { email: submittedEmail } = UpdateEmailSchema.parse(await request.json());
    const email = submittedEmail.toLowerCase();

    if (email) {
      const users = await userStorage.list();
      const isAlreadyInUse = users.some(
        (candidate) =>
          candidate.id !== user.id &&
          candidate.email?.trim().toLowerCase() === email
      );

      if (isAlreadyInUse) {
        return NextResponse.json(
          { success: false, error: 'That email address is already in use' },
          { status: 409 }
        );
      }
    }

    const updatedUser = await userStorage.update(user.id, { email: email || null });
    if (!updatedUser) {
      return NextResponse.json({ success: false, error: 'Member account not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      data: { email: updatedUser.email ?? '' },
      message: 'Email address updated successfully',
    });
  } catch (error) {
    console.error('Error updating member email:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json({ success: false, error: 'Failed to update email address' }, { status: 500 });
  }
}
