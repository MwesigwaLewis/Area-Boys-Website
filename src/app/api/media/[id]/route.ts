import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { memberStorage, deleteFromBlob } from '@/lib/storage';
import { UpdateMediaSchema } from '@/lib/route-schemas';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '@/lib/constants';
import { z } from 'zod';
import storage from '@/lib/db-helpers';

async function belongsToMemberProfile(
  userId: string,
  media: { relatedTo?: string; relatedId?: string; relatedReferences?: { relatedTo: string; relatedId: string }[] }
) {
  const references = [...(media.relatedReferences || [])];
  if (media.relatedTo && media.relatedId) {
    references.push({ relatedTo: media.relatedTo, relatedId: media.relatedId });
  }
  const memberIds = [...new Set(
    references
      .filter((reference) => reference.relatedTo === 'MemberProfile')
      .map((reference) => reference.relatedId)
  )];
  const members = await Promise.all(memberIds.map((memberId) => memberStorage.findById(memberId)));
  return members.some((member) => member?.userId === userId);
}

// GET /api/media/[id] - Get a specific media item
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    
    const media = await storage.media.findUnique({
      where: { id },
    });
    
    if (!media) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEDIA },
        { status: 404 }
      );
    }
    
    // Check if media is public or user has permission
    if (!media.isPublic && !session?.user) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEDIA },
        { status: 404 }
      );
    }
    
    // Check if user can view this media
    if (!media.isPublic && session?.user?.role !== 'ADMIN') {
      if (!session?.user || !(await belongsToMemberProfile(session.user.id, media))) {
        return NextResponse.json(
          { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
          { status: 403 }
        );
      }
    }
    
    return NextResponse.json({
      success: true,
      data: media,
    });
  } catch (error) {
    console.error('Error fetching media:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch media' },
      { status: 500 }
    );
  }
}

// PUT /api/media/[id] - Update media metadata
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
    
    const media = await storage.media.findUnique({
      where: { id },
    });
    
    if (!media) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEDIA },
        { status: 404 }
      );
    }
    
    // Check permissions
    if (session.user.role !== 'ADMIN') {
      if (!(await belongsToMemberProfile(session.user.id, media))) {
        return NextResponse.json(
          { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
          { status: 403 }
        );
      }
    }
    
    const body = await request.json();
    const validatedData = UpdateMediaSchema.parse(body);

    if (validatedData.title !== undefined && session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403 }
      );
    }
    
    const updatedMedia = await storage.media.update({
      where: { id },
      data: {
        ...validatedData,
        updatedAt: new Date(),
      },
    });
    
    return NextResponse.json({
      success: true,
      data: updatedMedia,
      message: SUCCESS_MESSAGES.MEDIA.UPDATED,
    });
  } catch (error) {
    console.error('Error updating media:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to update media' },
      { status: 500 }
    );
  }
}

// DELETE /api/media/[id] - Delete media
export async function DELETE(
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
    
    const media = await storage.media.findUnique({
      where: { id },
    });
    
    if (!media) {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEDIA },
        { status: 404 }
      );
    }
    
    // Check permissions
    if (session.user.role !== 'ADMIN') {
      if (!(await belongsToMemberProfile(session.user.id, media))) {
        return NextResponse.json(
          { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
          { status: 403 }
        );
      }
    }
    
    // Delete the file(s) from Blob storage
    try {
      await deleteFromBlob(media.path);
      if (media.thumbnailUrl) {
        await deleteFromBlob(media.thumbnailUrl).catch(() => {});
      }
    } catch (error) {
      console.error('Error deleting file from storage:', error);
    }
    
    // Delete from database
    await storage.media.delete({
      where: { id },
    });
    
    return NextResponse.json({
      success: true,
      message: SUCCESS_MESSAGES.MEDIA.DELETED,
    });
  } catch (error) {
    console.error('Error deleting media:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete media' },
      { status: 500 }
    );
  }
}
