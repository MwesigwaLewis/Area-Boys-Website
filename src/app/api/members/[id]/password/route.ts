import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { memberStorage, userStorage } from '@/lib/storage';

const ResetPasswordSchema = z.discriminatedUnion('mode', [
  z.object({ mode: z.literal('initial') }),
  z.object({
    mode: z.literal('new'),
    newPassword: z.string().min(8).max(128),
  }),
]);

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const member = await memberStorage.findById(id);
    if (!member) {
      return NextResponse.json(
        { success: false, error: 'Member not found' },
        { status: 404 }
      );
    }

    const user = await userStorage.findById(member.userId);
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Member account not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const reset = ResetPasswordSchema.parse(body);
    let passwordHash: string;

    if (reset.mode === 'initial') {
      if (!user.initialPasswordHash) {
        return NextResponse.json(
          { success: false, error: 'No initial password is stored for this account. Set a new temporary password instead.' },
          { status: 409 }
        );
      }
      passwordHash = user.initialPasswordHash;
    } else {
      passwordHash = await bcrypt.hash(reset.newPassword, 12);
    }

    const updatedUser = await userStorage.update(user.id, {
      passwordHash,
      mustChangePassword: true,
    });
    if (!updatedUser) {
      throw new Error('Member account was not found after password reset');
    }

    return NextResponse.json({
      success: true,
      message: 'Password reset. The member must change it after signing in.',
    });
  } catch (error) {
    console.error('Error resetting member password:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to reset member password' },
      { status: 500 }
    );
  }
}
