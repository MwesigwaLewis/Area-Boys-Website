import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';

// Schema for updating password
const UpdatePasswordSchema = z.object({
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, { message: 'New password must be at least 8 characters' }),
});

// PUT /api/members/me/password - Update current user's password
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { currentPassword, newPassword } = UpdatePasswordSchema.parse(body);

    const isFirstPasswordChange =
      session.user.role === 'MEMBER' && session.user.mustChangePassword;

    if (currentPassword === newPassword) {
      return NextResponse.json(
        { success: false, error: 'New password must be different from the current password' },
        { status: 400 }
      );
    }

    // Get current user
    const user = await storage.user.findUnique({
      where: { id: session.user.id },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }

    if (
      isFirstPasswordChange &&
      await bcrypt.compare(newPassword, user.passwordHash)
    ) {
      return NextResponse.json(
        { success: false, error: 'New password must be different from the current password' },
        { status: 400 }
      );
    }

    if (!isFirstPasswordChange) {
      if (!currentPassword) {
        return NextResponse.json(
          { success: false, error: 'Current password is required' },
          { status: 400 }
        );
      }

      const isCurrentPasswordValid = await bcrypt.compare(
        currentPassword,
        user.passwordHash
      );

      if (!isCurrentPasswordValid) {
        return NextResponse.json(
          { success: false, error: 'Current password is incorrect' },
          { status: 400 }
        );
      }
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update password
    await storage.user.update({
      where: { id: session.user.id },
      data: { passwordHash: hashedPassword, mustChangePassword: false },
    });

    return NextResponse.json({
      success: true,
      message: SUCCESS_MESSAGES.AUTH.PASSWORD_RESET,
    });
  } catch (error) {
    console.error('Error updating password:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update password' },
      { status: 500 }
    );
  }
}
