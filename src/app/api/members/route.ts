import { NextRequest, NextResponse } from 'next/server';
import { auth, isAdmin, canEditMember } from '@/lib/auth';
import { mediaStorage, storyStorage, memberStorage, sessionStorage, userStorage, siteSettingsStorage, featureToggleStorage, eventStorage, songStorage, albumStorage, memoryStorage, updateStorage, updateCategoryStorage, guestbookStorage, timelineStorage } from '@/lib/storage';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import storage from '@/lib/db-helpers';
import { getPublicSiteConfig } from '@/lib/public-site-config';
import { getFeatureNotFoundResponse } from '@/lib/public-api';
import { getLastSeenAt, MEMBER_PRESENCE_ACTIVE_WINDOW_MS } from '@/lib/member-presence';

// Schema for creating a member
const CreateMemberSchema = z.object({
  username: z.string().min(3).max(30),
  email: z.preprocess(
    (value) => value === '' ? undefined : value,
    z.string().email().optional()
  ),
  password: z.string().min(8),
  displayName: z.string().min(1),
  slug: z.string().min(1),
  instrument: z.string().optional(),
  role: z.string().optional(),
  currentSchool: z.string().optional(),
  biography: z.string().optional(),
  personalDesc: z.string().max(1000, 'Public note must be 1000 characters or fewer.').optional(),
  isPublic: z.boolean().default(true),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED']).default('PENDING'),
  profilePhotoId: z.string().optional(),
  profilePhotoPositionX: z.number().min(0).max(100).default(50),
  profilePhotoPositionY: z.number().min(0).max(100).default(50),
});

// Schema for updating a member
import { UpdateMemberSchema } from '@/lib/route-schemas';

// GET /api/members - Get all members (public or admin)
export async function GET() {
  try {
    const session = await auth();
    const isAdminUser = session?.user?.role === 'ADMIN';
    
    // Public endpoint - only return public members
    if (!isAdminUser) {
      const { featureFlags } = await getPublicSiteConfig();
      const disabledResponse = !featureFlags.band || !featureFlags.member_profiles
        ? await getFeatureNotFoundResponse(!featureFlags.band ? 'band' : 'member_profiles', false)
        : null;
      if (disabledResponse) return disabledResponse;

      const members = await storage.memberProfile.findMany({
        publicCache: true,
        where: { isPublic: true, status: 'ACTIVE' },
        include: {
          user: {
            select: { id: true, username: true },
          },
          profilePhoto: featureFlags.member_photos,
          socialMedia: featureFlags.social_links,
        },
        orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }, { displayName: 'asc' }],
      });
      
      return NextResponse.json({
        success: true,
        data: members,
      });
    }
    
    // Admin endpoint - return all members
    const [members, users] = await Promise.all([
      storage.memberProfile.findMany({
        include: {
          user: {
            select: { id: true, username: true, email: true, role: true, isActive: true, canUploadMemories: true },
          },
          profilePhoto: true,
          socialMedia: true,
        },
        orderBy: [{ featured: 'desc' }, { orderIndex: 'asc' }, { displayName: 'asc' }],
      }),
      userStorage.list(),
    ]);

    const now = Date.now();
    const activeSince = now - MEMBER_PRESENCE_ACTIVE_WINDOW_MS;
    const memberPresenceEntries = await Promise.all(
      users
        .filter((user) => user.role === 'MEMBER')
        .map(async (user) => {
          const sessions = await sessionStorage.listByUserId(user.id);
          return [user.id, {
            isSignedIn: sessions.some((memberSession) =>
              Date.parse(memberSession.expires) > now &&
              Date.parse(memberSession.lastSeen || '') >= activeSince
            ),
            lastSeen: getLastSeenAt(user.lastLogin, sessions),
          }] as const;
        })
    );
    const memberPresenceByUserId = new Map(memberPresenceEntries);

    const linkedUserIds = new Set(members.map((member: { userId: string }) => member.userId));
    const unlinkedAccounts = users
      .filter((user) => user.role === 'MEMBER' && !linkedUserIds.has(user.id))
      .map((user) => ({
        id: user.id,
        username: user.username,
        email: user.email,
        canUploadMemories: user.canUploadMemories !== false,
        isSignedIn: memberPresenceByUserId.get(user.id)?.isSignedIn ?? false,
        lastSeen: memberPresenceByUserId.get(user.id)?.lastSeen ?? null,
      }));
    
    return NextResponse.json({
      success: true,
      data: members.map((member: { userId: string }) => ({
        ...member,
        isSignedIn: memberPresenceByUserId.get(member.userId)?.isSignedIn ?? false,
        lastSeen: memberPresenceByUserId.get(member.userId)?.lastSeen ?? null,
      })),
      unlinkedAccounts,
    });
  } catch (error) {
    console.error('Error fetching members:', error);
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
      { status: 500 }
    );
  }
}

// PATCH /api/members - Update memory upload permission for an unlinked member account
export async function PATCH(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }

    const body = z.object({
      userId: z.string().min(1),
      canUploadMemories: z.boolean(),
    }).parse(await request.json());
    const user = await userStorage.findById(body.userId);
    if (!user || user.role !== 'MEMBER') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
        { status: 404 }
      );
    }

    const updatedUser = await userStorage.update(user.id, {
      canUploadMemories: body.canUploadMemories,
    });
    if (!updatedUser) throw new Error('Member account was not found while updating memory upload permission');

    return NextResponse.json({
      success: true,
      data: {
        id: updatedUser.id,
        username: updatedUser.username,
        canUploadMemories: updatedUser.canUploadMemories !== false,
      },
    });
  } catch (error) {
    console.error('Error updating unlinked member upload permission:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update memory upload permission' },
      { status: 500 }
    );
  }
}

// POST /api/members - Create a new member (Admin only)
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    
    // Only admins can create members
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }
    
    const body = await request.json();
    const validatedData = CreateMemberSchema.parse(body);
    
    // Check if username already exists
    const existingUser = await storage.user.findUnique({
      where: { username: validatedData.username },
    });
    
    if (existingUser) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.DUPLICATE.USERNAME },
        { status: 400 }
      );
    }
    
    // Check if email already exists
    if (validatedData.email) {
      const existingEmail = await storage.user.findUnique({
        where: { email: validatedData.email },
      });
      
      if (existingEmail) {
        return NextResponse.json(
          { success: false, error: ERROR_MESSAGES.DUPLICATE.EMAIL },
          { status: 400 }
        );
      }
    }
    
    // Check if slug already exists
    const existingSlug = await storage.memberProfile.findUnique({
      where: { slug: validatedData.slug },
    });
    
    if (existingSlug) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.DUPLICATE.SLUG },
        { status: 400 }
      );
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(validatedData.password, 12);
    
    // Create the user account first, then the linked member profile.
    // (This used to pass a Prisma-style nested `memberProfile: { create: {...} } }`
    // straight into storage.user.create() — but the Redis-backed storage
    // layer has no relation-write support, so that nested object was just
    // being stored as a literal, useless field on the User record. No
    // MemberProfile was ever actually created, silently. This is very
    // likely why some accounts end up with no linked profile.)
    const user = await storage.user.create({
      data: {
        username: validatedData.username,
        email: validatedData.email,
        passwordHash: hashedPassword,
        initialPasswordHash: hashedPassword,
        mustChangePassword: true,
        role: 'MEMBER',
        isActive: validatedData.status === 'ACTIVE',
      },
    });

    let memberProfile;
    try {
      memberProfile = await storage.memberProfile.create({
        data: {
          userId: user.id,
          displayName: validatedData.displayName,
          slug: validatedData.slug,
          instrument: validatedData.instrument,
          role: validatedData.role,
          currentSchool: validatedData.currentSchool,
          biography: validatedData.biography,
          personalDesc: validatedData.personalDesc,
          isPublic: validatedData.isPublic,
          status: validatedData.status,
          profilePhotoId: validatedData.profilePhotoId,
          profilePhotoPositionX: validatedData.profilePhotoPositionX,
          profilePhotoPositionY: validatedData.profilePhotoPositionY,
        },
      });
    } catch (error) {
      try {
        const partialProfile = await memberStorage.findByUserId(user.id);
        if (partialProfile) await memberStorage.delete(partialProfile.id);
        await userStorage.delete(user.id);
      } catch (rollbackError) {
        console.error('Failed to remove member account after profile creation failed:', rollbackError);
      }
      throw error;
    }

    const member = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      isActive: user.isActive,
      lastLogin: user.lastLogin,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      memberProfile,
    };
    
    return NextResponse.json({
      success: true,
      data: member,
      message: SUCCESS_MESSAGES.MEMBER.CREATED,
    });
  } catch (error) {
    console.error('Error creating member:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create member' },
      { status: 500 }
    );
  }
}
