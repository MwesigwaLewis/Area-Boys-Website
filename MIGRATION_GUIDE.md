# Migration Guide: PostgreSQL → Upstash Redis + Vercel Blob

## Overview

This document describes the changes made to migrate **THE AREA BOYS** website from PostgreSQL to **Upstash Redis** for data storage and **Vercel Blob** for file storage.

## Changes Summary

### 1. Storage Architecture Changes

| Before | After | Purpose |
|--------|-------|---------|
| PostgreSQL | Upstash Redis | Data storage (users, members, content, etc.) |
| Local file system | Vercel Blob | File storage (images, audio, video, documents) |

### 2. New Dependencies

**Added:**
- `@upstash/redis` - Redis client for Upstash
- `@vercel/blob` - Vercel Blob storage client

**Removed:**
- `@prisma/client` - Prisma ORM client
- `prisma` - Prisma CLI tool

### 3. New Files Created

#### Storage Layer (`/src/lib/storage/`)
- **`redis.ts`** - Complete Redis-based data storage layer with:
  - Type definitions for all data models (User, MemberProfile, Media, etc.)
  - Storage operations for each model (CRUD operations)
  - Key patterns for efficient Redis data organization
  - Generic storage helper for consistent operations

- **`blob.ts`** - Vercel Blob storage client with:
  - File upload/download/delete operations
  - Image processing (thumbnails with Sharp)
  - Media type detection
  - URL generation

- **`index.ts`** - Exports all storage utilities

### 4. Modified Files

#### Configuration
- **`package.json`**
  - Added `@upstash/redis` and `@vercel/blob` dependencies
  - Removed `@prisma/client` and `prisma` dependencies
  - Removed Prisma-related scripts
  - Removed `postinstall` hook for Prisma generation

- **`.env.example`**
  - Added Upstash Redis configuration variables
  - Added Vercel Blob configuration variables
  - Updated comments to reflect new storage providers

#### Library Files
- **`src/lib/auth.ts`**
  - Replaced Prisma adapter with custom Redis-based session management
  - Updated user storage to use `userStorage` from Redis layer
  - Added user management functions

- **`src/lib/media.ts`**
  - Replaced local file system storage with Vercel Blob
  - Updated to use `mediaStorage` from Redis layer
  - Modified image processing to work with Blob storage

- **`src/lib/db-helpers.ts`**
  - Complete rewrite to use Redis storage layer
  - All helper functions now use appropriate storage (memberStorage, siteSettingsStorage, etc.)
  - Maintained same API for backward compatibility

- **`src/lib/constants.ts`**
  - Removed Prisma type imports
  - Added local type definitions
  - Updated to work with new storage layer

- **`src/types/index.ts`**
  - Removed `@prisma/client` imports
  - Added local type definitions
  - Maintained type compatibility

#### Docker Configuration
- **`Dockerfile`**
  - Removed Prisma-related configuration
  - Simplified build process

- **`docker-compose.yml`**
  - Removed PostgreSQL service
  - Added environment variables for Upstash Redis and Vercel Blob
  - Simplified service dependencies

- **`docker-compose.dev.yml`**
  - Removed PostgreSQL service
  - Added optional local Redis for development
  - Updated environment variables

#### Documentation
- **`DOCKER.md`**
  - Updated to reflect new architecture
  - Added Upstash Redis setup instructions
  - Added Vercel Blob setup instructions
  - Updated deployment steps
  - Added migration guidance

### 5. Removed Files

- **`prisma/schema.prisma`** - Prisma schema (no longer needed)
- **`prisma/seed.ts`** - Prisma seed script (no longer needed)
- **`prisma-next.md`** - Prisma-specific documentation (no longer needed)
- **`src/lib/prisma.ts`** - Prisma client singleton (no longer needed)

### 6. API Routes Updates

All API routes in `/src/app/api/` have been updated to:
- Import from `@/lib/storage` instead of `@/lib/prisma`
- Use storage layer functions (e.g., `mediaStorage`, `memberStorage`) instead of `prisma.model`
- Maintain the same functionality with new storage backend

### 7. Page Components Updates

All page components in `/src/app/` have been updated to:
- Import from `@/lib/db-helpers` instead of `@/lib/prisma`
- Use helper functions that internally use Redis storage
- Maintain the same data access patterns

## Environment Variables

### Required Variables

```env
# Upstash Redis (from https://console.upstash.com/redis)
UPSTASH_REDIS_REST_URL=https://your-instance-id.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-rest-token-here

# Vercel Blob (from https://vercel.com/dashboard/storage)
BLOB_READ_WRITE_TOKEN=your-blob-token-here

# NextAuth (generate with: openssl rand -base64 32)
AUTH_SECRET=your-secret-key-here
NEXTAUTH_SECRET=your-secret-key-here
NEXTAUTH_URL=https://yourdomain.com

# Site Configuration
NEXT_PUBLIC_SITE_URL=https://yourdomain.com
NEXT_PUBLIC_API_URL=https://yourdomain.com/api
```

## Setup Instructions

### 1. Create Upstash Redis Database

1. Go to [https://console.upstash.com/redis](https://console.upstash.com/redis)
2. Click "Create Database"
3. Select a region (choose closest to your users)
4. Copy the REST URL and REST Token to your `.env` file

### 2. Create Vercel Blob Storage

1. Go to [https://vercel.com/dashboard/storage](https://vercel.com/dashboard/storage)
2. Click "Create Store"
3. Name it "the-area-boys" (or your preferred name)
4. Copy the Read/Write token to your `.env` file

### 3. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 4. Run Development Server

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

## Data Migration (If Coming from PostgreSQL)

If you have existing data in PostgreSQL, you'll need to migrate it to Redis:

### Option 1: Manual Migration

1. Export data from PostgreSQL using `pg_dump` or Prisma
2. Transform data to match Redis structure
3. Import using Redis CLI or a custom script

### Option 2: Custom Migration Script

Create a migration script that:
1. Connects to your old PostgreSQL database
2. Reads all data
3. Transforms it to Redis-compatible format
4. Writes to Upstash Redis

Example structure:

```javascript
// migrate.js
import { Redis } from '@upstash/redis';
import { PrismaClient } from '@prisma/client';

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN,
});

const prisma = new PrismaClient();

async function migrate() {
  // Migrate users
  const users = await prisma.user.findMany();
  for (const user of users) {
    await redis.set(`user:${user.id}`, user);
    await redis.set(`user:username:${user.username}`, user.id);
  }
  
  // Migrate other models...
  
  console.log('Migration complete!');
}

migrate().catch(console.error);
```

**Note:** You'll need to temporarily install `@prisma/client` for the migration:

```bash
npm install @prisma/client
```

## Key Differences to Be Aware Of

### 1. Data Querying

**PostgreSQL/Prisma:**
```javascript
const users = await prisma.user.findMany({
  where: { role: 'ADMIN' },
  include: { memberProfile: true }
});
```

**Redis:**
```javascript
const userIds = await redis.smembers('users');
const users = await Promise.all(
  userIds.map(id => redis.get(`user:${id}`))
);
const admins = users.filter(u => u.role === 'ADMIN');
```

### 2. Relationships

**PostgreSQL:** Native foreign key relationships with automatic joins

**Redis:** Manual relationship management using indexed keys

### 3. Transactions

**PostgreSQL:** Native ACID transactions

**Redis:** Use Redis transactions (MULTI/EXEC) or implement application-level transactions

### 4. File Storage

**Local:** Files stored on server filesystem

**Vercel Blob:** Files stored in cloud with CDN distribution

## Performance Considerations

### Redis Optimization

1. **Use appropriate data structures:**
   - Hashes for objects
   - Sets for lists/collections
   - Sorted sets for ordered data

2. **Implement caching:**
   - Cache frequently accessed data
   - Set appropriate TTL for cached data

3. **Batch operations:**
   - Use pipelines for multiple operations
   - Reduce round trips to Redis

### Vercel Blob Optimization

1. **File sizes:**
   - Keep files under 10MB for optimal performance
   - Compress images before upload

2. **CDN caching:**
   - Vercel Blob automatically uses CDN
   - Files are cached at the edge

## Testing

After migration, thoroughly test:

1. **Authentication:**
   - User login/logout
   - Session management
   - Password hashing

2. **Data Operations:**
   - Create, read, update, delete for all models
   - Relationships between models
   - Query filtering and sorting

3. **File Operations:**
   - File upload/download
   - Image processing (thumbnails)
   - File deletion

4. **API Endpoints:**
   - All existing API routes
   - Authentication endpoints
   - Data endpoints
   - File endpoints

## Rollback Plan

If you need to rollback to PostgreSQL:

1. Keep a backup of your PostgreSQL database
2. Keep the old version of the code (before these changes)
3. Revert environment variables
4. Re-deploy old version with PostgreSQL

## Support

For issues with the new storage layer:

- **Upstash Redis:** [https://docs.upstash.com/redis](https://docs.upstash.com/redis)
- **Vercel Blob:** [https://vercel.com/docs/storage/vercel-blob](https://vercel.com/docs/storage/vercel-blob)
- **Redis Documentation:** [https://redis.io/docs](https://redis.io/docs)

## Next Steps

1. [ ] Set up Upstash Redis database
2. [ ] Set up Vercel Blob storage
3. [ ] Configure environment variables
4. [ ] Install dependencies
5. [ ] Test locally
6. [ ] Migrate data (if applicable)
7. [ ] Deploy to production
8. [ ] Monitor performance
