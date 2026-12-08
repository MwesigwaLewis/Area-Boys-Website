import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { sessionStorage, userStorage } from '@/lib/storage';
import { getLastSeenAt, MEMBER_PRESENCE_ACTIVE_WINDOW_MS } from '@/lib/member-presence';
import { ERROR_MESSAGES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const users = await userStorage.list();
    const now = Date.now();
    const activeSince = now - MEMBER_PRESENCE_ACTIVE_WINDOW_MS;
    const memberPresence = await Promise.all(
      users
        .filter((user) => user.role === 'MEMBER')
        .map(async (user) => {
          const sessions = await sessionStorage.listByUserId(user.id);
          return {
            userId: user.id,
            isSignedIn: sessions.some((memberSession) =>
              Date.parse(memberSession.expires) > now &&
              Date.parse(memberSession.lastSeen || '') >= activeSince
            ),
            lastSeen: getLastSeenAt(user.lastLogin, sessions),
          };
        })
    );
    const activeUserIds = memberPresence
      .filter((presence) => presence.isSignedIn)
      .map((presence) => presence.userId);
    const lastSeenByUserId = Object.fromEntries(
      memberPresence.map(({ userId, lastSeen }) => [userId, lastSeen])
    );

    return NextResponse.json(
      { success: true, data: { activeUserIds, lastSeenByUserId } },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('Error fetching active member presence:', error);
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.NOT_FOUND.MEMBER },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
