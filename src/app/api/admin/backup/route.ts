import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { createDatabaseBackup, downloadLatestDatabaseBackup } from '@/lib/storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

async function isAdmin(): Promise<boolean> {
  const session = await auth();
  return session?.user?.role === 'ADMIN';
}

export async function POST() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const backup = await createDatabaseBackup();
    return NextResponse.json({
      success: true,
      data: {
        createdAt: backup.createdAt,
        keyCount: backup.keyCount,
        dataSizeBytes: backup.dataSizeBytes,
      },
    }, {
      status: 201,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (error) {
    console.error('Failed to create database backup:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create database backup' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 });
    }

    const backup = await downloadLatestDatabaseBackup();
    if (!backup) {
      return NextResponse.json(
        { success: false, error: 'No database backup has been created yet' },
        { status: 404 }
      );
    }

    const filename = `area-boys-backup-${backup.metadata.createdAt.slice(0, 10)}.json`;
    return new NextResponse(backup.content.toString('utf8'), {
      headers: {
        'Cache-Control': 'private, no-store',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Content-Type': 'application/json; charset=utf-8',
      },
    });
  } catch (error) {
    console.error('Failed to download database backup:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to download database backup' },
      { status: 500 }
    );
  }
}
