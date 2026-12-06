import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { auth } from '@/lib/auth';
import { memberStorage, userStorage } from '@/lib/storage';
import { revalidatePublicSiteContent } from '@/lib/public-content-cache';

const BulkMemberSchema = z.object({
  password: z.string().min(8).max(128),
  members: z.array(
    z.object({
      displayName: z.string().trim().min(1).max(100),
      instrument: z.string().trim().max(100).optional(),
    })
  ).min(1).max(100),
});

function slugify(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'member';
}

function uniqueValue(base: string, used: Set<string>, maxLength: number) {
  let candidate = base.slice(0, maxLength);
  let suffix = 2;
  while (used.has(candidate)) {
    const tail = `-${suffix}`;
    candidate = `${base.slice(0, maxLength - tail.length)}${tail}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (session?.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { password, members } = BulkMemberSchema.parse(body);
    const [existingUsers, existingMembers] = await Promise.all([
      userStorage.list(),
      memberStorage.listAll(),
    ]);

    const usernames = new Set(existingUsers.map((user) => user.username.toLowerCase()));
    const slugs = new Set(existingMembers.map((member) => member.slug.toLowerCase()));
    const accounts = members.map(({ displayName, instrument }) => {
      const base = slugify(displayName);
      const usernameBase = base.length < 3 ? `member-${base}` : base;
      return {
        displayName,
        instrument: instrument || undefined,
        username: uniqueValue(usernameBase, usernames, 30),
        slug: uniqueValue(base, slugs, 80),
      };
    });

    const passwordHash = await bcrypt.hash(password, 12);
    const created: Array<{ username: string; displayName: string; instrument?: string }> = [];

    for (const account of accounts) {
      let userId: string | undefined;
      try {
        const user = await userStorage.create({
          username: account.username,
          passwordHash,
          initialPasswordHash: passwordHash,
          mustChangePassword: true,
          role: 'MEMBER',
          isActive: true,
          lastLogin: null,
        });
        userId = user.id;

        await memberStorage.create({
          userId: user.id,
          displayName: account.displayName,
          slug: account.slug,
          instrument: account.instrument,
          isPublic: true,
          status: 'ACTIVE',
          featured: false,
          orderIndex: 0,
          socialLinks: {},
        });

        created.push({
          username: account.username,
          displayName: account.displayName,
          instrument: account.instrument,
        });
      } catch (error) {
        console.error(`Error creating bulk member ${account.username}:`, error);
        if (userId) {
          try {
            const profile = await memberStorage.findByUserId(userId);
            if (profile) await memberStorage.delete(profile.id);
            await userStorage.delete(userId);
          } catch (rollbackError) {
            console.error(`Error rolling back bulk member ${account.username}:`, rollbackError);
          }
        }

        if (created.length > 0) revalidatePublicSiteContent();
        return NextResponse.json(
          {
            success: false,
            error: `Creation stopped at ${account.displayName}. ${created.length} account(s) were created.`,
            data: { created },
          },
          { status: 500 }
        );
      }
    }

    revalidatePublicSiteContent();
    return NextResponse.json(
      { success: true, data: { created } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating bulk members:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: 'Failed to create member accounts' },
      { status: 500 }
    );
  }
}
