import type { UserRole, MemberStatus, MediaType, FeatureStatus, EventStatus } from '@/types';

// Site Configuration
export const SITE_CONFIG = {
  name: 'The Area Boys',
  tagline: 'Different schools. Same sound.',
  description: 'A group of friends brought together by music, united by friendship, and driven by a shared passion for making music and seeing just how far it can take them.',
  url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api',
};

// Authentication
export const AUTH_CONFIG = {
  session: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
    updateAge: 24 * 60 * 60, // 24 hours
  },
  password: {
    minLength: 8,
    maxLength: 100,
  },
  username: {
    minLength: 3,
    maxLength: 30,
    pattern: /^[a-zA-Z0-9_-]+$/,
  },
};

// Media Configuration
export const MEDIA_CONFIG = {
  uploadDir: './public/uploads',
  maxFileSize: 10 * 1024 * 1024, // 10MB
  maxMemberImageSize: 15 * 1024 * 1024,
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
  allowedAudioTypes: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
  allowedVideoTypes: ['video/mp4', 'video/webm'],
  thumbnailWidths: [160, 320, 640, 1280],
  quality: 80,
};

// Pagination
export const PAGINATION_CONFIG = {
  defaultLimit: 12,
  maxLimit: 100,
};

// Roles
export const ROLES = {
  ADMIN: 'ADMIN',
  MEMBER: 'MEMBER',
} as const;

// Member Status
export const MEMBER_STATUS = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  PENDING: 'PENDING',
  SUSPENDED: 'SUSPENDED',
} as const;

// Media Types
export const MEDIA_TYPES = {
  IMAGE: 'IMAGE',
  AUDIO: 'AUDIO',
  VIDEO: 'VIDEO',
  DOCUMENT: 'DOCUMENT',
} as const;

// Feature Status
export const FEATURE_STATUS = {
  ENABLED: 'ENABLED',
  DISABLED: 'DISABLED',
  HIDDEN: 'HIDDEN',
} as const;

// Event Status
export const EVENT_STATUS = {
  UPCOMING: 'UPCOMING',
  PAST: 'PAST',
  CANCELLED: 'CANCELLED',
} as const;

// Navigation
export const NAVIGATION_NAMES = {
  MAIN: 'main',
  FOOTER: 'footer',
  MEMBER: 'member',
  ADMIN: 'admin',
};

// Feature Toggle Categories
export const FEATURE_CATEGORIES = {
  NAVIGATION: 'navigation',
  SECTIONS: 'sections',
  FEATURES: 'features',
  MEMBERS: 'members',
};

// Default Feature Toggles
export const DEFAULT_FEATURE_TOGGLES = [
  // Navigation
  { featureName: 'main_navigation', displayName: 'Main Navigation', category: FEATURE_CATEGORIES.NAVIGATION, status: FEATURE_STATUS.ENABLED, orderIndex: 1 },
  { featureName: 'footer_navigation', displayName: 'Footer Navigation', category: FEATURE_CATEGORIES.NAVIGATION, status: FEATURE_STATUS.ENABLED, orderIndex: 2 },
  
  // Sections
  { featureName: 'homepage', displayName: 'Homepage', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 1 },
  { featureName: 'story', displayName: 'Our Story', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 2 },
  { featureName: 'band', displayName: 'The Band', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 3 },
  { featureName: 'music', displayName: 'Music', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 4 },
  { featureName: 'memories', displayName: 'Memories', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 5 },
  { featureName: 'events', displayName: 'Events', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 6 },
  { featureName: 'performances', displayName: 'Performances', description: 'Show public performance videos independently of the Events page.', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 7 },
  { featureName: 'updates', displayName: 'Updates/News', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 8 },
  { featureName: 'contact', displayName: 'Contact/Community', category: FEATURE_CATEGORIES.SECTIONS, status: FEATURE_STATUS.ENABLED, orderIndex: 9 },
  
  // Features
  { featureName: 'guestbook', displayName: 'Guestbook', description: 'Allow visitors to leave messages on the Contact page.', category: FEATURE_CATEGORIES.FEATURES, status: FEATURE_STATUS.ENABLED, orderIndex: 1 },
  { featureName: 'contact_email', displayName: 'Contact Email', description: 'Show or hide the contact email address on the Contact page.', category: FEATURE_CATEGORIES.FEATURES, status: FEATURE_STATUS.ENABLED, orderIndex: 2 },
  { featureName: 'contact_whatsapp', displayName: 'WhatsApp Contact', description: 'Show or hide the WhatsApp contact number on the Contact page.', category: FEATURE_CATEGORIES.FEATURES, status: FEATURE_STATUS.ENABLED, orderIndex: 3 },
  { featureName: 'band_booking', displayName: 'Book the Band', description: 'Allow visitors to request a performance by The Area Boys.', category: FEATURE_CATEGORIES.FEATURES, status: FEATURE_STATUS.ENABLED, orderIndex: 4 },
  { featureName: 'media_likes', displayName: 'Media Likes', description: 'Master switch for likes on public memories and performances. Individual entries can be disabled in their settings.', category: FEATURE_CATEGORIES.FEATURES, status: FEATURE_STATUS.ENABLED, orderIndex: 6 },
  { featureName: 'media_download_counts', displayName: 'Media Downloads', description: 'Master switch for public downloads and download counts on uploaded memory and performance media. Individual entries can be disabled in their settings.', category: FEATURE_CATEGORIES.FEATURES, status: FEATURE_STATUS.ENABLED, orderIndex: 7 },
  { featureName: 'member_profiles', displayName: 'Member Profiles', category: FEATURE_CATEGORIES.MEMBERS, status: FEATURE_STATUS.ENABLED, orderIndex: 1 },
  { featureName: 'member_photos', displayName: 'Member Photos', category: FEATURE_CATEGORIES.MEMBERS, status: FEATURE_STATUS.ENABLED, orderIndex: 2 },
  { featureName: 'social_links', displayName: 'Social Links', category: FEATURE_CATEGORIES.FEATURES, status: FEATURE_STATUS.ENABLED, orderIndex: 5 },
];

// Default Navigation Items
export const DEFAULT_NAVIGATION_ITEMS = [
  { label: 'Home', path: '/', orderIndex: 1 },
  { label: 'Our Story', path: '/story', orderIndex: 2 },
  { label: 'The Band', path: '/band', orderIndex: 3 },
  { label: 'Music', path: '/music', orderIndex: 4 },
  { label: 'Memories', path: '/memories', orderIndex: 5 },
  { label: 'Events', path: '/events', orderIndex: 6 },
  { label: 'Performances', path: '/performances', orderIndex: 7 },
  { label: 'Updates', path: '/updates', orderIndex: 8 },
  { label: 'Contact', path: '/contact', orderIndex: 9 },
];

// Social Platforms
export const SOCIAL_PLATFORMS = [
  { id: 'instagram', name: 'Instagram', icon: 'Instagram', urlPattern: 'https://instagram.com/{username}' },
  { id: 'twitter', name: 'Twitter/X', icon: 'Twitter', urlPattern: 'https://twitter.com/{username}' },
  { id: 'facebook', name: 'Facebook', icon: 'Facebook', urlPattern: 'https://facebook.com/{username}' },
  { id: 'youtube', name: 'YouTube', icon: 'Youtube', urlPattern: 'https://youtube.com/{username}' },
  { id: 'tiktok', name: 'TikTok', icon: 'Tiktok', urlPattern: 'https://tiktok.com/@{username}' },
  { id: 'soundcloud', name: 'SoundCloud', icon: 'Soundcloud', urlPattern: 'https://soundcloud.com/{username}' },
  { id: 'spotify', name: 'Spotify', icon: 'Spotify', urlPattern: 'https://open.spotify.com/artist/{username}' },
  { id: 'apple_music', name: 'Apple Music', icon: 'AppleMusic', urlPattern: 'https://music.apple.com/artist/{username}' },
  { id: 'linkedin', name: 'LinkedIn', icon: 'Linkedin', urlPattern: 'https://linkedin.com/in/{username}' },
  { id: 'github', name: 'GitHub', icon: 'Github', urlPattern: 'https://github.com/{username}' },
];

// Error Messages
export const ERROR_MESSAGES = {
  AUTH: {
    INVALID_CREDENTIALS: 'Invalid username or password',
    UNAUTHORIZED: 'You are not authorized to access this resource',
    SESSION_EXPIRED: 'Your session has expired. Please log in again.',
    ACCOUNT_SUSPENDED: 'Your account has been suspended.',
    ACCOUNT_PENDING: 'Your account is pending approval.',
  },
  VALIDATION: {
    REQUIRED: 'This field is required',
    INVALID_EMAIL: 'Please enter a valid email address',
    INVALID_USERNAME: 'Username must be 3-30 characters and can only contain letters, numbers, underscores, and hyphens',
    PASSWORD_TOO_SHORT: 'Password must be at least 8 characters',
    PASSWORD_TOO_WEAK: 'Password is too weak',
    INVALID_FILE_TYPE: 'Invalid file type',
    FILE_TOO_LARGE: 'File size exceeds the maximum limit',
  },
  NOT_FOUND: {
    MEMBER: 'Member not found',
    PAGE: 'Page not found',
    MEDIA: 'Media not found',
    SONG: 'Song not found',
    EVENT: 'Event not found',
    MEMORY: 'Memory not found',
  },
  DUPLICATE: {
    USERNAME: 'Username already exists',
    EMAIL: 'Email already exists',
    SLUG: 'Slug already exists',
  },
};

// Success Messages
export const SUCCESS_MESSAGES = {
  AUTH: {
    LOGIN: 'Welcome back!',
    LOGOUT: 'You have been logged out',
    PASSWORD_RESET: 'Your password has been reset',
  },
  MEMBER: {
    CREATED: 'Member created successfully',
    UPDATED: 'Member updated successfully',
    DELETED: 'Member deleted successfully',
  },
  MEDIA: {
    UPLOADED: 'Media uploaded successfully',
    UPDATED: 'Media updated successfully',
    DELETED: 'Media deleted successfully',
  },
  SETTINGS: {
    UPDATED: 'Settings updated successfully',
  },
};

// Type exports
export type { UserRole, MemberStatus, MediaType, FeatureStatus, EventStatus };
