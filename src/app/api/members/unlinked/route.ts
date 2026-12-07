import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { memberStorage, userStorage } from '@/lib/storage';

export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 403 }
      );
    }

    const [users, members] = await Promise.all([
      userStorage.list(),
      memberStorage.listAll(),
    ]);
    const linkedUserIds = new Set(members.map((member) => member.userId));
    const unlinkedUsers = users.filter(
      (user) => user.role === 'MEMBER' && !linkedUserIds.has(user.id)
    );
    let deletedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;

    for (const user of unlinkedUsers) {
      if (await memberStorage.findByUserId(user.id)) {
        skippedCount += 1;
        continue;
      }

      try {
        await userStorage.delete(user.id);
        deletedCount += 1;
      } catch (error) {
        failedCount += 1;
        console.error(`Failed to delete unlinked member account ${user.id}:`, error);
      }
    }

    if (failedCount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Deleted ${deletedCount} account(s), but failed to delete ${failedCount}.`,
          data: { deletedCount, skippedCount, failedCount },
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: { deletedCount, skippedCount, failedCount },
    });
  } catch (error) {
    console.error('Error deleting unlinked member accounts:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete unlinked member accounts' },
      { status: 500 }
    );
  }
}
