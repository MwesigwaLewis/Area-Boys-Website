import { z } from 'zod';
import { getYouTubeVideoId } from '@/lib/youtube';
import { isValidUgandaPhoneNumber, normalizeUgandaPhoneNumber } from '@/lib/uganda-phone';

/**
 * Schemas shared between a top-level route.ts (list/create) and its
 * [id]/[name] sibling (get/update/delete one). These used to be `export`ed
 * directly from the top-level route.ts files and imported from '../route' —
 * which built locally but fails Next.js's production build: route.ts files
 * may only export HTTP method handlers (GET/POST/etc.) and a small set of
 * reserved config fields (dynamic, revalidate, runtime, ...), not arbitrary
 * named exports like a Zod schema. Moving the shared ones here (and just
 * un-exporting the schemas that were only ever used locally) fixes that
 * without changing any validation behavior.
 *
 * Deliberately separate from src/utils/validation.ts: that file already has
 * its own independently-defined schemas under some of these same names
 * (e.g. UpdateMemberSchema, CreateEventSchema) for a different purpose
 * (user-creation-shaped validation) — merging the two would collide.
 */

export const UpdateMediaSchema = z.object({
  title: z.string()
    .trim()
    .min(1, 'Media name cannot be empty.')
    .max(255, 'Media name must be 255 characters or fewer.')
    .optional(),
  altText: z.string().optional(),
  caption: z.string().optional(),
  description: z.string().optional(),
  isPublic: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  orderIndex: z.number().optional(),
});

export const CreateUpdateSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  content: z.string().min(1).max(10000),
  excerpt: z.string().max(500).optional(),
  authorId: z.string().optional(),
  publishDate: z.string().optional(),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  mainImageId: z.string().optional(),
  categoryIds: z.array(z.string()).optional(),
});
export type CreateUpdateData = z.infer<typeof CreateUpdateSchema>;

export const CreateEventSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  description: z.string().max(5000).optional(),
  startDate: z.string(),
  endDate: z.string().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  location: z.string().max(200).optional(),
  venue: z.string().max(200).optional(),
  address: z.string().max(500).optional(),
  status: z.enum(['UPCOMING', 'PAST', 'CANCELLED']).default('UPCOMING'),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  mainImageId: z.string().optional(),
  memberIds: z.array(z.string()).optional(),
  songIds: z.array(z.string()).optional(),
});
export type CreateEventData = z.infer<typeof CreateEventSchema>;

const PerformanceFieldsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  date: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => {
      const date = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
    }, 'Enter a valid date')
    .nullable()
    .optional(),
  location: z.string().max(200).nullable().optional(),
  videoId: z.string().min(1).nullable().optional(),
  youtubeUrl: z.string()
    .trim()
    .nullable()
    .optional()
    .refine((value) => !value || Boolean(getYouTubeVideoId(value)), 'Enter a valid YouTube video URL'),
  eventId: z.string().nullable().optional(),
  isPublic: z.boolean().default(true),
  likesEnabled: z.boolean().default(true),
  downloadsEnabled: z.boolean().default(true),
  orderIndex: z.number().int().default(0),
});
export const CreatePerformanceSchema = PerformanceFieldsSchema.refine(
  (data) => Boolean(data.videoId) !== Boolean(data.youtubeUrl?.trim()),
  {
    message: 'Choose either an uploaded video or a YouTube URL.',
    path: ['youtubeUrl'],
  }
);
export const UpdatePerformanceSchema = PerformanceFieldsSchema.partial();
export type CreatePerformanceData = z.infer<typeof CreatePerformanceSchema>;

export const CreateAlbumSchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  description: z.string().max(2000).optional(),
  releaseDate: z.string().optional(),
  isPublic: z.boolean().default(true),
  artworkId: z.string().optional(),
});
export type CreateAlbumData = z.infer<typeof CreateAlbumSchema>;

export const CreateMemorySchema = z.object({
  title: z.string().min(1).max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/),
  caption: z.string().max(500).optional(),
  description: z.string().max(5000).optional(),
  date: z.string().optional(),
  location: z.string().max(200).optional(),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  likesEnabled: z.boolean().default(true),
  downloadsEnabled: z.boolean().default(true),
  mainImageId: z.string().optional(),
  imagePositionX: z.number().int().min(0).max(100).default(50),
  imagePositionY: z.number().int().min(0).max(100).default(50),
  memberIds: z.array(z.string()).optional(),
  songIds: z.array(z.string()).optional(),
});
export type CreateMemoryData = z.infer<typeof CreateMemorySchema>;

export const UpdateFeatureToggleSchema = z.object({
  status: z.enum(['ENABLED', 'DISABLED', 'HIDDEN']),
});

export const UpdateMemberSchema = z.object({
  displayName: z.string().min(1).optional(),
  slug: z.string().min(1).optional(),
  instrument: z.string().optional(),
  role: z.string().optional(),
  currentSchool: z.string().optional(),
  biography: z.string().optional(),
  personalDesc: z.string().max(1000, 'Public note must be 1000 characters or fewer.').optional(),
  instagramUsername: z.string()
    .trim()
    .transform((value) => value.replace(/^@/, ''))
    .refine((value) => value === '' || /^[a-zA-Z0-9._]{1,30}$/.test(value), 'Enter a valid Instagram username.')
    .optional(),
  xUsername: z.string()
    .trim()
    .transform((value) => value.replace(/^@/, ''))
    .refine((value) => value === '' || /^[a-zA-Z0-9_]{1,15}$/.test(value), 'Enter a valid X username.')
    .optional(),
  whatsappPhone: z.string()
    .trim()
    .max(30, 'WhatsApp numbers must be 30 characters or fewer.')
    .transform(normalizeUgandaPhoneNumber)
    .refine((value) => value === '' || isValidUgandaPhoneNumber(value), 'Enter a valid Uganda phone number.')
    .optional(),
  showEmail: z.boolean().optional(),
  socialLinks: z.record(
    z.string().trim().min(1).max(40, 'Social platform names must be 40 characters or fewer.'),
    z.string()
      .trim()
      .max(500, 'Social profile URLs must be 500 characters or fewer.')
      .url('Enter a valid social profile URL.')
      .refine((url) => {
        try {
          return new URL(url).protocol === 'https:';
        } catch {
          return false;
        }
      }, 'Social profile URLs must use HTTPS.')
  )
    .refine((links) => Object.keys(links).length <= 10, 'You can add up to 10 social links.')
    .refine(
      (links) => new Set(Object.keys(links).map((platform) => platform.toLowerCase())).size === Object.keys(links).length,
      'Each social platform can only be added once.'
    )
    .optional(),
  isPublic: z.boolean().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED']).optional(),
  profilePhotoId: z.string().optional(),
  profilePhotoPositionX: z.number().min(0).max(100).optional(),
  profilePhotoPositionY: z.number().min(0).max(100).optional(),
});
