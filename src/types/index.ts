/**
 * Type Definitions
 * Replaces Prisma client types with local type definitions
 */

// ============================================
// ENUMS
// ============================================

export type UserRole = 'ADMIN' | 'MEMBER';
export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';
export type MediaType = 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT';
export type FeatureStatus = 'ENABLED' | 'DISABLED' | 'HIDDEN';
export type EventStatus = 'UPCOMING' | 'PAST' | 'CANCELLED';

// ============================================
// API RESPONSE TYPES
// ============================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

// ============================================
// MEDIA TYPES
// ============================================

export interface MediaFile {
  id: string;
  filename: string;
  originalFilename: string;
  url: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  size: number;
  mimeType: string;
  mediaType: MediaType;
  path: string;
}

// ============================================
// MEMBER TYPES
// ============================================

export interface MemberProfilePublic {
  id: string;
  displayName: string;
  slug: string;
  instrument?: string;
  role?: string;
  currentSchool?: string;
  biography?: string;
  personalDesc?: string;
  profilePhotoPositionX?: number;
  profilePhotoPositionY?: number;
  profilePhoto?: MediaFile;
  publicEmail?: string;
  socialLinks?: Array<{
    platform: string;
    url: string;
  }>;
  isFeatured: boolean;
  orderIndex: number;
}

// ============================================
// NAVIGATION TYPES
// ============================================

export interface NavigationItem {
  id: string;
  label: string;
  path: string;
  isExternal: boolean;
  isActive: boolean;
  orderIndex: number;
  children?: NavigationItem[];
}

export interface Navigation {
  id: string;
  name: string;
  label: string;
  isActive: boolean;
  items: NavigationItem[];
}

// ============================================
// SITE SETTINGS TYPES
// ============================================

export interface SiteSettings {
  id: string;
  siteName: string;
  siteTagline: string;
  siteDescription: string;
  logoUrl?: string;
  faviconUrl?: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  googleAnalytics?: string;
  googleVerification?: string;
}

// ============================================
// FEATURE TOGGLE TYPES
// ============================================

export interface FeatureToggle {
  id: string;
  featureName: string;
  displayName: string;
  description?: string;
  status: FeatureStatus;
  category: string;
  orderIndex: number;
}

// ============================================
// EVENT TYPES
// ============================================

export interface Event {
  id: string;
  title: string;
  slug: string;
  description?: string;
  startDate: Date | string;
  endDate?: Date | string;
  startTime?: string;
  endTime?: string;
  location?: string;
  venue?: string;
  address?: string;
  status: EventStatus;
  isFeatured: boolean;
  isPublic: boolean;
  mainImage?: MediaFile;
}

export interface PerformanceBooking {
  id: string;
  name: string;
  email: string;
  phone?: string;
  performanceDate?: string;
  location: string;
  note?: string;
  notificationStatus: 'PENDING' | 'SENT' | 'FAILED';
  notificationRecipientCount: number;
  notificationError?: string;
  notificationSentAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PerformanceBookingSettings {
  contactToEmail?: string;
  contactFromEmail?: string;
  excludedMemberIds: string[];
  additionalRecipients: string[];
  updatedAt?: string;
}

// ============================================
// MUSIC TYPES
// ============================================

export interface Song {
  id: string;
  title: string;
  slug: string;
  description?: string;
  releaseDate?: Date | string;
  duration?: number;
  isFeatured: boolean;
  audioFile?: MediaFile;
  artwork?: MediaFile;
}

export interface Album {
  id: string;
  title: string;
  slug: string;
  description?: string;
  releaseDate?: Date | string;
  artwork?: MediaFile;
  songs: Song[];
}

// ============================================
// MEMORY TYPES
// ============================================

export interface Memory {
  id: string;
  title: string;
  slug: string;
  caption?: string;
  description?: string;
  date?: Date | string;
  location?: string;
  imagePositionX?: number;
  imagePositionY?: number;
  likesEnabled?: boolean;
  downloadsEnabled?: boolean;
  isFeatured: boolean;
  mainImage?: MediaFile;
}

// ============================================
// UPDATE TYPES
// ============================================

export interface Update {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string;
  publishDate?: Date | string;
  isFeatured: boolean;
  mainImage?: MediaFile;
  author?: {
    id: string;
    displayName: string;
  };
}

// ============================================
// STATISTICS TYPES
// ============================================

export interface DashboardStats {
  totalMembers: number;
  activeMembers: number;
  totalSongs: number;
  totalMemories: number;
  totalEvents: number;
  upcomingEvents: number;
  totalUpdates: number;
  totalMedia: number;
}

// ============================================
// FORM TYPES
// ============================================

export interface LoginFormData {
  username: string;
  password: string;
}

export interface MemberFormData {
  username: string;
  email?: string;
  password?: string;
  displayName: string;
  slug: string;
  instrument?: string;
  role?: string;
  currentSchool?: string;
  biography?: string;
  personalDesc?: string;
  isPublic: boolean;
  profilePhotoId?: string;
  profilePhotoPositionX?: number;
  profilePhotoPositionY?: number;
}

export interface MediaUploadFormData {
  file: File;
  altText?: string;
  caption?: string;
  description?: string;
  isPublic?: boolean;
  isFeatured?: boolean;
}

// ============================================
// SEO TYPES
// ============================================

export interface SEOMetadata {
  title: string;
  description: string;
  keywords?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: string;
  twitterCard?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
}

// ============================================
// NOTIFICATION TYPES
// ============================================

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'warning' | 'error' | 'success';
  isRead: boolean;
  createdAt: Date | string;
}

// ============================================
// GUESTBOOK TYPES
// ============================================

export interface GuestbookEntry {
  id: string;
  name: string;
  email?: string;
  message: string;
  isApproved: boolean;
  createdAt: Date | string;
  replies?: GuestbookEntry[];
}
