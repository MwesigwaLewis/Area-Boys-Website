import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { UpdateMemberSchema } from '@/lib/route-schemas';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { z } from 'zod';
import storage from '@/lib/db-helpers';

// GET /api/members/me - Get current user's member profile
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 401 }
      );
    }
    
    const member = await storage.memberProfile.findUnique({
      where: { userId: session.user.id },
      include: {
        user: {
          select: { id: true, username: true, email: true, role: true, canUploadMemories: true },
        },
        profilePhoto: true,
        additionalPhotos: true,
        socialMedia: true,
        musicContributions: true,
        selectedMemories: true,
        events: true,
      },
    });
    
    if (!member) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: member,
    });
  } catch (error) {
    console.error('Error fetching member profile:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch member profile' },
      { status: 500 }
    );
  }
}

// PUT /api/members/me - Update current user's member profile
export async function PUT(request: NextRequest) {
  try {
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 401 }
      );
    }
    
    const member = await storage.memberProfile.findUnique({
      where: { userId: session.user.id },
    });
    
    if (!member) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }
    
    const body = await request.json();
    const validatedData = UpdateMemberSchema.parse(body);
    const updateData = { ...validatedData };
    if (
      validatedData.profilePhotoId !== undefined &&
      validatedData.profilePhotoId !== member.profilePhotoId &&
      (validatedData.profilePhotoPositionX === undefined || validatedData.profilePhotoPositionY === undefined)
    ) {
      updateData.profilePhotoPositionX = 50;
      updateData.profilePhotoPositionY = 50;
    }

    if (validatedData.showEmail === true) {
      const user = await userStorage.findById(session.user.id);
      if (!user?.email) {
        return NextResponse.json(
          { success: false, error: 'Add an email address to your account before showing it publicly.' },
          { status: 400 }
        );
      }
    }
    
    // Check if slug is being changed and if it's already taken
    if (validatedData.slug && validatedData.slug !== member.slug) {
      const existingSlug = await storage.memberProfile.findUnique({
        where: { slug: validatedData.slug },
      });
      
      if (existingSlug) {
        return NextResponse.json(
          { success: false, error: ERROR_MESSAGES.DUPLICATE.SLUG },
          { status: 400 }
        );
      }
    }
    
    // Update member profile
    const updatedMember = await storage.memberProfile.update({
      where: { id: member.id },
      data: {
        ...updateData,
        updatedAt: new Date(),
      },
      include: {
        user: true,
        profilePhoto: true,
        socialMedia: true,
      },
    });
    
    return NextResponse.json({
      success: true,
      data: updatedMember,
      message: SUCCESS_MESSAGES.MEMBER.UPDATED,
    });
  } catch (error) {
    console.error('Error updating member profile:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update member profile' },
      { status: 500 }
    );
  }
}
