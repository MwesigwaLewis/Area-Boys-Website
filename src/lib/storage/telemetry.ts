import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { del, put } from '@vercel/blob';
import { getRedisClient } from './redis';

const BACKUP_METADATA_KEY = 'admin:backup:last';
const BACKUP_MAGIC = Buffer.from('ABDBACKUP1');
const REDIS_SCAN_BATCH_SIZE = 200;
const REDIS_READ_BATCH_SIZE = 40;

interface RedisSnapshotEntry {
  key: string;
  type: 'string' | 'set';
  value: unknown;
}

interface RedisSnapshot {
  version: 1;
  createdAt: string;
  entries: RedisSnapshotEntry[];
}

export interface DatabaseBackupMetadata {
  createdAt: string;
  keyCount: number;
  dataSizeBytes: number;
  fileSizeBytes: number;
  blobUrl: string;
}

function getBackupEncryptionKey(): Buffer {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('A 32-byte AUTH_SECRET or NEXTAUTH_SECRET is required to encrypt database backups');
  }

  return createHmac('sha256', secret).update('the-area-boys:database-backup:v1').digest();
}

async function collectRedisSnapshotEntries(): Promise<RedisSnapshotEntry[]> {
  const redis = getRedisClient();
  const entries = new Map<string, RedisSnapshotEntry>();
  let cursor = '0';

  do {
    const [nextCursor, scannedKeys] = await redis.scan(cursor, {
      count: REDIS_SCAN_BATCH_SIZE,
      withType: true,
    });

    const unsupportedKey = scannedKeys.find(
      ({ type }) => type !== 'string' && type !== 'set' && type !== 'search'
    );
    if (unsupportedKey) {
      throw new Error(`Unsupported Redis key type "${unsupportedKey.type}" for database telemetry`);
    }

    // RediSearch index metadata is derived from source keys and is not user data.
    const dataKeys = scannedKeys.filter(({ type }) => type === 'string' || type === 'set');
    for (let offset = 0; offset < dataKeys.length; offset += REDIS_READ_BATCH_SIZE) {
      const batch = dataKeys.slice(offset, offset + REDIS_READ_BATCH_SIZE);
      const pipeline = redis.pipeline();

      for (const scannedKey of batch) {
        if (scannedKey.type === 'string') {
          pipeline.get(scannedKey.key);
        } else {
          pipeline.smembers(scannedKey.key);
        }
      }

      const values = await pipeline.exec();
      batch.forEach((scannedKey, index) => {
        const value = values[index];
        if (value !== null && value !== undefined) {
          entries.set(scannedKey.key, {
            key: scannedKey.key,
            type: scannedKey.type === 'string' ? 'string' : 'set',
            value,
          });
        }
      });
    }

    cursor = nextCursor;
  } while (cursor !== '0');

  return [...entries.values()];
}

function getLogicalSizeBytes(entries: RedisSnapshotEntry[]): number {
  return entries.reduce((total, entry) => {
    const value = JSON.stringify(entry.value) ?? '';
    return total + Buffer.byteLength(entry.key) + Buffer.byteLength(value);
  }, 0);
}

export async function getRedisDataUsage(): Promise<{ bytes: number; keyCount: number }> {
  const entries = await collectRedisSnapshotEntries();
  return { bytes: getLogicalSizeBytes(entries), keyCount: entries.length };
}

function encryptBackup(plaintext: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getBackupEncryptionKey(), iv);
  cipher.setAAD(BACKUP_MAGIC);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);

  return Buffer.concat([BACKUP_MAGIC, iv, cipher.getAuthTag(), ciphertext]);
}

function decryptBackup(payload: Buffer): Buffer {
  const headerSize = BACKUP_MAGIC.length + 12 + 16;
  if (payload.length < headerSize || !payload.subarray(0, BACKUP_MAGIC.length).equals(BACKUP_MAGIC)) {
    throw new Error('The stored backup has an invalid format');
  }

  const ivStart = BACKUP_MAGIC.length;
  const tagStart = ivStart + 12;
  const decipher = createDecipheriv(
    'aes-256-gcm',
    getBackupEncryptionKey(),
    payload.subarray(ivStart, tagStart)
  );
  decipher.setAAD(BACKUP_MAGIC);
  decipher.setAuthTag(payload.subarray(tagStart, headerSize));

  return Buffer.concat([
    decipher.update(payload.subarray(headerSize)),
    decipher.final(),
  ]);
}

export async function getLastDatabaseBackup(): Promise<DatabaseBackupMetadata | null> {
  return getRedisClient().get<DatabaseBackupMetadata>(BACKUP_METADATA_KEY);
}

export async function createDatabaseBackup(): Promise<DatabaseBackupMetadata> {
  const redis = getRedisClient();
  const entries = await collectRedisSnapshotEntries();
  const createdAt = new Date().toISOString();
  const snapshot: RedisSnapshot = { version: 1, createdAt, entries };
  const plaintext = Buffer.from(JSON.stringify(snapshot), 'utf8');
  const encrypted = encryptBackup(plaintext);
  const pathname = `backups/area-boys-redis-${createdAt.replace(/[:.]/g, '-')}.json.enc`;
  const blob = await put(pathname, encrypted, {
    access: 'public',
    contentType: 'application/octet-stream',
  });
  const metadata: DatabaseBackupMetadata = {
    createdAt,
    keyCount: entries.length,
    dataSizeBytes: getLogicalSizeBytes(entries),
    fileSizeBytes: encrypted.length,
    blobUrl: blob.url,
  };

  try {
    await redis.set(BACKUP_METADATA_KEY, metadata);
  } catch (error) {
    try {
      await del(blob.url);
    } catch (cleanupError) {
      console.error('Failed to remove a backup blob after metadata persistence failed:', cleanupError);
    }
    throw error;
  }

  return metadata;
}

export async function downloadLatestDatabaseBackup(): Promise<{
  content: Buffer;
  metadata: DatabaseBackupMetadata;
} | null> {
  const metadata = await getLastDatabaseBackup();
  if (!metadata) return null;

  const response = await fetch(metadata.blobUrl, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Failed to fetch the latest backup (HTTP ${response.status})`);
  }

  const encrypted = Buffer.from(await response.arrayBuffer());
  return { content: decryptBackup(encrypted), metadata };
}
