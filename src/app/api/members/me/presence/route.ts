import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { ERROR_MESSAGES } from '@/lib/constants';

export async function POST() {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
      { status: 401 }
    );
  }

  if (session.user.role !== 'MEMBER') {
    return NextResponse.json(
      { success: false, error: ERROR_MESSAGES.AUTH.UNAUTHORIZED },
      { status: 403 }
    );
  }

  return new NextResponse(null, {
    status: 204,
    headers: { 'Cache-Control': 'no-store' },
  });
}
