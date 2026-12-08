import { NextRequest, NextResponse } from 'next/server';
import { auth, canEditMember } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import { UpdateMemberSchema } from '@/lib/route-schemas';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage, { deleteMember } from '@/lib/db-helpers';
import { getFeatureNotFoundResponse } from '@/lib/public-api';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// GET /api/members/[id] - Get a specific member
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    const isAdminUser = session?.user?.role === 'ADMIN';
    const { featureFlags } = await getPublicSiteConfig();
    if (!isAdminUser) {
      for (const featureName of ['band', 'member_profiles']) {
        const disabledResponse = await getFeatureNotFoundResponse(featureName, false);
        if (disabledResponse) return disabledResponse;
      }
    }
    
    const member = await storage.memberProfile.findUnique({
      where: { id },
      include: {
        user: {
          select: isAdminUser
            ? { id: true, username: true, email: true, role: true, canUploadMemories: true }
            : { id: true, username: true },
        },
        profilePhoto: isAdminUser || featureFlags.member_photos,
        additionalPhotos: isAdminUser || featureFlags.member_photos,
        socialMedia: isAdminUser || featureFlags.social_links,
        musicContributions: isAdminUser || featureFlags.music,
        selectedMemories: isAdminUser || featureFlags.memories,
        events: isAdminUser || featureFlags.events,
      },
    });
    
    if (!member) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }
    
    // Check if member is public or user has permission
    if (!member.isPublic && !session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }
    
    // Check if user can view this member (admin or own profile)
    if (!member.isPublic && session?.user?.id !== member.userId) {
      const canView = await canEditMember(session!.user.id, member.userId);
      if (!canView) {
        return NextResponse.json(
          { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
          { status: 403 }
        );
      }
    }
    
    const storedUser = isAdminUser ? await userStorage.findById(member.userId) : null;
    const responseMember = isAdminUser
      ? {
          ...member,
          user: member.user
            ? {
                ...member.user,
                canUploadMemories: storedUser?.canUploadMemories !== false,
                hasInitialPassword: Boolean(storedUser?.initialPasswordHash),
              }
            : member.user,
        }
      : member;

    return NextResponse.json({
      success: true,
      data: responseMember,
    });
  } catch (error) {
    console.error('Error fetching member:', error);
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
      { status: 500 }
    );
  }
}

// PUT /api/members/[id] - Update a member
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    
    if (!session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 401 }
      );
    }
    
    // Check if user can edit this member
    const member = await storage.memberProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    
    if (!member) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }
    
    const canEdit = await canEditMember(session.user.id, member.userId);
    if (!canEdit) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const permissionUpdate = z.object({
      canUploadMemories: z.boolean().optional(),
    }).safeParse(body);
    if (!permissionUpdate.success) {
      return NextResponse.json(
        { success: false, error: permissionUpdate.error.errors[0].message },
        { status: 400 }
      );
    }
    const hasPermissionUpdate = body !== null
      && typeof body === 'object'
      && !Array.isArray(body)
      && Object.prototype.hasOwnProperty.call(body, 'canUploadMemories');
    if (hasPermissionUpdate && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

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

    if (validatedData.status !== undefined && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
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
    let updatedMember = await storage.memberProfile.update({
      where: { id },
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

    if (validatedData.status !== undefined) {
      await storage.user.update({
        where: { id: member.userId },
        data: { isActive: validatedData.status === 'ACTIVE' },
      });
      const refreshedMember = await storage.memberProfile.findUnique({
        where: { id },
        include: { user: true, profilePhoto: true, socialMedia: true },
      });
      if (!refreshedMember) {
        throw new Error('Member profile was not found after its status update');
      }
      updatedMember = refreshedMember;
    }

    if (hasPermissionUpdate) {
      const permissionUpdatedUser = await userStorage.update(member.userId, {
        canUploadMemories: permissionUpdate.data.canUploadMemories,
      });
      if (!permissionUpdatedUser) {
        throw new Error('Member account was not found while updating memory upload permission');
      }
    }

    const updatedUser = updatedMember.user
      ? await userStorage.findById(member.userId)
      : null;
    const safeUser = updatedMember.user
      ? {
          id: updatedMember.user.id,
          username: updatedMember.user.username,
          email: updatedMember.user.email,
          role: updatedMember.user.role,
          isActive: updatedMember.user.isActive,
          canUploadMemories: updatedUser?.canUploadMemories !== false,
          hasInitialPassword: Boolean(updatedUser?.initialPasswordHash),
        }
      : updatedMember.user;
    
    return NextResponse.json({
      success: true,
      data: { ...updatedMember, user: safeUser },
      message: SUCCESS_MESSAGES.MEMBER.UPDATED,
    });
  } catch (error) {
    console.error('Error updating member:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update member' },
      { status: 500 }
    );
  }
}

// DELETE /api/members/[id] - Delete a member (Admin only)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    
    // Only admins can delete members
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }
    
    const member = await storage.memberProfile.findUnique({
      where: { id },
      include: { user: true },
    });
    
    if (!member) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }
    
    await deleteMember(id);
    
    return NextResponse.json({
      success: true,
      message: SUCCESS_MESSAGES.MEMBER.DELETED,
    });
  } catch (error) {
    console.error('Error deleting member:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete member' },
      { status: 500 }
    );
  }
}
