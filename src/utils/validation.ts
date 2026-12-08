import { z } from 'zod';
import { ERROR_MESSAGES } from '@/lib/constants';

// ============================================
// AUTH VALIDATION
// ============================================

export const LoginSchema = z.object({
  username: z.string().min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED }),
  password: z.string().min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED }),
});

export type LoginFormData = z.infer<typeof LoginSchema>;

// ============================================
// MEMBER VALIDATION
// ============================================

export const CreateMemberSchema = z.object({
  username: z
    .string()
    .min(3, { message: 'Username must be at least 3 characters' })
    .max(30, { message: 'Username must be at most 30 characters' })
    .regex(
      /^[a-zA-Z0-9_-]+$/,
      { message: ERROR_MESSAGES.VALIDATION.INVALID_USERNAME }
    ),
  email: z
    .string()
    .email({ message: ERROR_MESSAGES.VALIDATION.INVALID_EMAIL })
    .optional(),
  password: z
    .string()
    .min(8, { message: 'Password must be at least 8 characters' })
    .max(100, { message: 'Password must be at most 100 characters' }),
  displayName: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Display name must be at most 100 characters' }),
  slug: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Slug must be at most 100 characters' })
    .regex(
      /^[a-z0-9-]+$/,
      { message: 'Slug can only contain lowercase letters, numbers, and hyphens' }
    ),
  instrument: z
    .string()
    .max(100, { message: 'Instrument must be at most 100 characters' })
    .optional(),
  role: z
    .string()
    .max(100, { message: 'Role must be at most 100 characters' })
    .optional(),
  currentSchool: z
    .string()
    .max(200, { message: 'School must be at most 200 characters' })
    .optional(),
  biography: z
    .string()
    .max(5000, { message: 'Biography must be at most 5000 characters' })
    .optional(),
  personalDesc: z
    .string()
    .max(1000, { message: 'Description must be at most 1000 characters' })
    .optional(),
  isPublic: z.boolean().default(true),
  status: z
    .enum(['ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED'])
    .default('PENDING'),
  profilePhotoId: z.string().optional(),
  profilePhotoPositionX: z.number().min(0).max(100).default(50),
  profilePhotoPositionY: z.number().min(0).max(100).default(50),
});

export const UpdateMemberSchema = z.object({
  displayName: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Display name must be at most 100 characters' })
    .optional(),
  slug: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Slug must be at most 100 characters' })
    .regex(
      /^[a-z0-9-]+$/,
      { message: 'Slug can only contain lowercase letters, numbers, and hyphens' }
    )
    .optional(),
  instrument: z
    .string()
    .max(100, { message: 'Instrument must be at most 100 characters' })
    .optional(),
  role: z
    .string()
    .max(100, { message: 'Role must be at most 100 characters' })
    .optional(),
  currentSchool: z
    .string()
    .max(200, { message: 'School must be at most 200 characters' })
    .optional(),
  biography: z
    .string()
    .max(5000, { message: 'Biography must be at most 5000 characters' })
    .optional(),
  personalDesc: z
    .string()
    .max(1000, { message: 'Description must be at most 1000 characters' })
    .optional(),
  isPublic: z.boolean().optional(),
  status: z
    .enum(['ACTIVE', 'INACTIVE', 'PENDING', 'SUSPENDED'])
    .optional(),
  profilePhotoId: z.string().optional(),
  profilePhotoPositionX: z.number().min(0).max(100).optional(),
  profilePhotoPositionY: z.number().min(0).max(100).optional(),
});

export type CreateMemberData = z.infer<typeof CreateMemberSchema>;
export type UpdateMemberData = z.infer<typeof UpdateMemberSchema>;

// ============================================
// MEDIA VALIDATION
// ============================================

export const UploadMediaSchema = z.object({
  file: z.instanceof(File, { message: 'File is required' }),
  relatedTo: z
    .string()
    .max(50, { message: 'Related to must be at most 50 characters' })
    .optional(),
  relatedId: z
    .string()
    .max(100, { message: 'Related ID must be at most 100 characters' })
    .optional(),
  altText: z
    .string()
    .max(200, { message: 'Alt text must be at most 200 characters' })
    .optional(),
  caption: z
    .string()
    .max(500, { message: 'Caption must be at most 500 characters' })
    .optional(),
  description: z
    .string()
    .max(2000, { message: 'Description must be at most 2000 characters' })
    .optional(),
  isPublic: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

export type UploadMediaData = z.infer<typeof UploadMediaSchema>;

// ============================================
// SITE SETTINGS VALIDATION
// ============================================

export const UpdateSiteSettingsSchema = z.object({
  siteName: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Site name must be at most 100 characters' })
    .optional(),
  siteTagline: z
    .string()
    .max(200, { message: 'Tagline must be at most 200 characters' })
    .optional(),
  siteDescription: z
    .string()
    .max(500, { message: 'Description must be at most 500 characters' })
    .optional(),
  logoUrl: z
    .string()
    .max(500, { message: 'Logo URL must be at most 500 characters' })
    .optional(),
  faviconUrl: z
    .string()
    .max(500, { message: 'Favicon URL must be at most 500 characters' })
    .optional(),
  primaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{3,8}$/, { message: 'Invalid color format' })
    .optional(),
  secondaryColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{3,8}$/, { message: 'Invalid color format' })
    .optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{3,8}$/, { message: 'Invalid color format' })
    .optional(),
  contactEmail: z
    .string()
    .email({ message: ERROR_MESSAGES.VALIDATION.INVALID_EMAIL })
    .optional(),
  contactPhone: z
    .string()
    .max(30, { message: 'Phone must be at most 30 characters' })
    .optional(),
  address: z
    .string()
    .max(500, { message: 'Address must be at most 500 characters' })
    .optional(),
  googleAnalytics: z
    .string()
    .max(100, { message: 'Google Analytics ID must be at most 100 characters' })
    .optional(),
  googleVerification: z
    .string()
    .max(200, { message: 'Google verification must be at most 200 characters' })
    .optional(),
});

export type UpdateSiteSettingsData = z.infer<typeof UpdateSiteSettingsSchema>;

// ============================================
// FEATURE TOGGLE VALIDATION
// ============================================

export const CreateFeatureToggleSchema = z.object({
  featureName: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Feature name must be at most 100 characters' })
    .regex(
      /^[a-zA-Z0-9_]+$/,
      { message: 'Feature name can only contain letters, numbers, and underscores' }
    ),
  displayName: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Display name must be at most 100 characters' }),
  description: z
    .string()
    .max(500, { message: 'Description must be at most 500 characters' })
    .optional(),
  category: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(50, { message: 'Category must be at most 50 characters' }),
  status: z
    .enum(['ENABLED', 'DISABLED', 'HIDDEN'])
    .default('ENABLED'),
  orderIndex: z.number().int().min(0).default(0),
});

export const UpdateFeatureToggleSchema = z.object({
  displayName: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(100, { message: 'Display name must be at most 100 characters' })
    .optional(),
  description: z
    .string()
    .max(500, { message: 'Description must be at most 500 characters' })
    .optional(),
  category: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(50, { message: 'Category must be at most 50 characters' })
    .optional(),
  status: z.enum(['ENABLED', 'DISABLED', 'HIDDEN']).optional(),
  orderIndex: z.number().int().min(0).optional(),
});

export type CreateFeatureToggleData = z.infer<typeof CreateFeatureToggleSchema>;
export type UpdateFeatureToggleData = z.infer<typeof UpdateFeatureToggleSchema>;

// ============================================
// CONTENT VALIDATION
// ============================================

export const CreateSongSchema = z.object({
  title: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Title must be at most 200 characters' }),
  slug: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Slug must be at most 200 characters' })
    .regex(
      /^[a-z0-9-]+$/,
      { message: 'Slug can only contain lowercase letters, numbers, and hyphens' }
    ),
  description: z
    .string()
    .max(2000, { message: 'Description must be at most 2000 characters' })
    .optional(),
  lyrics: z
    .string()
    .max(10000, { message: 'Lyrics must be at most 10000 characters' })
    .optional(),
  releaseDate: z.string().optional(),
  duration: z.number().int().min(0).optional(),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  bpm: z.number().int().min(0).optional(),
  key: z.string().max(10).optional(),
  genre: z.string().max(100).optional(),
  audioFileId: z.string().optional(),
  artworkId: z.string().optional(),
  albumId: z.string().optional(),
});

export type CreateSongData = z.infer<typeof CreateSongSchema>;

export const CreateMemorySchema = z.object({
  title: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Title must be at most 200 characters' }),
  slug: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Slug must be at most 200 characters' })
    .regex(
      /^[a-z0-9-]+$/,
      { message: 'Slug can only contain lowercase letters, numbers, and hyphens' }
    ),
  caption: z
    .string()
    .max(500, { message: 'Caption must be at most 500 characters' })
    .optional(),
  description: z
    .string()
    .max(5000, { message: 'Description must be at most 5000 characters' })
    .optional(),
  date: z.string().optional(),
  location: z
    .string()
    .max(200, { message: 'Location must be at most 200 characters' })
    .optional(),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  mainImageId: z.string().optional(),
  memberIds: z.array(z.string()).optional(),
  songIds: z.array(z.string()).optional(),
});

export type CreateMemoryData = z.infer<typeof CreateMemorySchema>;

export const CreateEventSchema = z.object({
  title: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Title must be at most 200 characters' }),
  slug: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Slug must be at most 200 characters' })
    .regex(
      /^[a-z0-9-]+$/,
      { message: 'Slug can only contain lowercase letters, numbers, and hyphens' }
    ),
  description: z
    .string()
    .max(5000, { message: 'Description must be at most 5000 characters' })
    .optional(),
  startDate: z.string({ message: ERROR_MESSAGES.VALIDATION.REQUIRED }),
  endDate: z.string().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  location: z
    .string()
    .max(200, { message: 'Location must be at most 200 characters' })
    .optional(),
  venue: z
    .string()
    .max(200, { message: 'Venue must be at most 200 characters' })
    .optional(),
  address: z
    .string()
    .max(500, { message: 'Address must be at most 500 characters' })
    .optional(),
  status: z
    .enum(['UPCOMING', 'PAST', 'CANCELLED'])
    .default('UPCOMING'),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  mainImageId: z.string().optional(),
  memberIds: z.array(z.string()).optional(),
  songIds: z.array(z.string()).optional(),
});

export type CreateEventData = z.infer<typeof CreateEventSchema>;

export const CreateUpdateSchema = z.object({
  title: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Title must be at most 200 characters' }),
  slug: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(200, { message: 'Slug must be at most 200 characters' })
    .regex(
      /^[a-z0-9-]+$/,
      { message: 'Slug can only contain lowercase letters, numbers, and hyphens' }
    ),
  content: z
    .string()
    .min(1, { message: ERROR_MESSAGES.VALIDATION.REQUIRED })
    .max(10000, { message: 'Content must be at most 10000 characters' }),
  excerpt: z
    .string()
    .max(500, { message: 'Excerpt must be at most 500 characters' })
    .optional(),
  authorId: z.string().optional(),
  publishDate: z.string().optional(),
  isFeatured: z.boolean().default(false),
  isPublic: z.boolean().default(true),
  mainImageId: z.string().optional(),
  categoryIds: z.array(z.string()).optional(),
});

export type CreateUpdateData = z.infer<typeof CreateUpdateSchema>;
