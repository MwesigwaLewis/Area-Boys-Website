/**
 * Upstash Redis Client. Replaces PostgreSQL/Prisma with a Redis data layer.
 *
 * DATE STRATEGY: dates are stored as ISO 8601 strings in Redis. All model
 * date fields are typed as `string` (ISO). Convert to Date only at boundaries.
 */

import { Redis } from '@upstash/redis';

export type UserRole = 'ADMIN' | 'MEMBER';
export type MemberStatus = 'ACTIVE' | 'INACTIVE' | 'PENDING' | 'SUSPENDED';
export type MediaType = 'IMAGE' | 'AUDIO' | 'VIDEO' | 'DOCUMENT';
export type FeatureStatus = 'ENABLED' | 'DISABLED' | 'HIDDEN';
export type EventStatus = 'UPCOMING' | 'PAST' | 'CANCELLED';

export interface User {
  id: string;
  email?: string | null;
  username: string;
  passwordHash: string;
  initialPasswordHash?: string;
  mustChangePassword?: boolean;
  canUploadMemories?: boolean;
  role: UserRole;
  isActive: boolean;
  lastLogin?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  sessionToken: string;
  userId: string;
  expires: string;
  lastSeen?: string;
  createdAt: string;
}

export interface MemberProfile {
  id: string; userId: string; displayName: string; slug: string;
  instrument?: string; role?: string; currentSchool?: string;
  biography?: string; personalDesc?: string;
  instagramUsername?: string; xUsername?: string; whatsappPhone?: string; showEmail?: boolean;
  isPublic: boolean; status: MemberStatus; featured: boolean; orderIndex: number;
  socialLinks?: Record<string, string>; profilePhotoId?: string;
  profilePhotoPositionX?: number; profilePhotoPositionY?: number;
  createdAt: string; updatedAt: string;
}

export interface SocialLink { id: string; memberId: string; platform: string; url: string; isPublic: boolean; orderIndex: number; createdAt: string; }
export interface SiteSettings { id: string; siteName: string; siteTagline: string; siteDescription: string; logoUrl?: string; faviconUrl?: string; primaryColor: string; secondaryColor: string; accentColor: string; contactEmail?: string; contactPhone?: string; address?: string; googleAnalytics?: string; googleVerification?: string; createdAt: string; updatedAt: string; }
export interface HeroSection { id: string; title: string; subtitle: string; ctaText?: string; ctaPath?: string; description?: string; isActive: boolean; backgroundImageId?: string | null; createdAt: string; updatedAt: string; }
export interface FeatureToggle { id: string; featureName: string; displayName: string; description?: string; status: FeatureStatus; category: string; orderIndex: number; createdAt: string; updatedAt: string; }
export interface Navigation { id: string; name: string; label: string; isActive: boolean; orderIndex: number; createdAt: string; updatedAt: string; }
export interface NavigationItem { id: string; navigationId: string; label: string; path: string; isExternal: boolean; isActive: boolean; orderIndex: number; parentId?: string; featureToggleId?: string; createdAt: string; updatedAt: string; }
export interface Media { id: string; filename: string; slug: string; altText?: string; caption?: string; description?: string; mediaType: MediaType; mimeType: string; size: number; width?: number; height?: number; duration?: number; url: string; thumbnailUrl?: string; path: string; storageType: string; isPublic: boolean; isFeatured: boolean; orderIndex: number; relatedTo?: string; relatedId?: string; relatedReferences?: MediaReference[]; contentHash?: string; title?: string; metaDescription?: string; createdAt: string; updatedAt: string; }
export interface MediaReference { relatedTo: string; relatedId: string; }
export interface StorySection { id: string; title: string; description?: string; isActive: boolean; orderIndex: number; createdAt: string; updatedAt: string; }
export interface TimelineEntry { id: string; storyId: string; date: string; title: string; description: string; location?: string; isActive: boolean; orderIndex: number; photographId?: string; createdAt: string; updatedAt: string; }
export interface Song { id: string; title: string; slug: string; description?: string; lyrics?: string; releaseDate?: string; duration?: number; isFeatured: boolean; isPublic: boolean; orderIndex: number; audioFileId?: string; artworkId?: string; albumId?: string; bpm?: number; key?: string; genre?: string; createdAt: string; updatedAt: string; }
export interface Album { id: string; title: string; slug: string; description?: string; releaseDate?: string; isPublic: boolean; orderIndex: number; artworkId?: string; createdAt: string; updatedAt: string; }
export interface Memory { id: string; title: string; slug: string; caption?: string; description?: string; date?: string; location?: string; isFeatured: boolean; isPublic: boolean; likesEnabled?: boolean; downloadsEnabled?: boolean; orderIndex: number; mainImageId?: string; imagePositionX?: number; imagePositionY?: number; publishedByUserId?: string; publishedByName?: string; publishedByUsername?: string; createdAt: string; updatedAt: string; }
export interface Event { id: string; title: string; slug: string; description?: string; startDate: string; endDate?: string; startTime?: string; endTime?: string; location?: string; venue?: string; address?: string; status: EventStatus; isFeatured: boolean; isPublic: boolean; orderIndex: number; mainImageId?: string; createdAt: string; updatedAt: string; }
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
export interface PerformanceBookingReply {
  id: string;
  bookingId: string;
  message: string;
  sentAt: string;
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
export interface Performance { id: string; title: string; description?: string | null; date?: string | null; location?: string | null; videoId?: string | null; youtubeUrl?: string | null; eventId?: string | null; isPublic: boolean; likesEnabled?: boolean; downloadsEnabled?: boolean; orderIndex: number; createdAt: string; updatedAt: string; }
export type MediaEngagementContentType = 'memory' | 'performance';
export interface EventMember { id: string; eventId: string; memberId: string; role?: string; orderIndex: number; createdAt: string; }
export interface Update { id: string; title: string; slug: string; content: string; excerpt?: string; authorId?: string; publishDate?: string; isFeatured: boolean; isPublic: boolean; orderIndex: number; mainImageId?: string; createdAt: string; updatedAt: string; }
export interface UpdateCategory { id: string; name: string; slug: string; description?: string; color?: string; isActive: boolean; orderIndex: number; createdAt: string; updatedAt: string; }
export interface GuestbookEntry { id: string; name: string; email?: string; message: string; isApproved: boolean; isPublic: boolean; parentId?: string; createdAt: string; updatedAt: string; }
export interface Notification { id: string; userId: string; title: string; message: string; type: string; isRead: boolean; relatedTo?: string; relatedId?: string; actionUrl?: string; createdAt: string; }
export interface ActivityLog { id: string; userId?: string; action: string; entityType: string; entityId?: string; description: string; ipAddress?: string; userAgent?: string; metadata?: Record<string, unknown>; createdAt: string; }
export interface SEOMetadata { id: string; pageType: string; pageId: string; title: string; description: string; keywords?: string; canonicalUrl?: string; ogTitle?: string; ogDescription?: string; ogImage?: string; ogType?: string; twitterCard?: string; twitterTitle?: string; twitterDescription?: string; twitterImage?: string; schemaData?: Record<string, unknown>; priority?: number; changeFrequency?: string; isIndexable: boolean; createdAt: string; updatedAt: string; }

const KEYS = {
  user: (id: string) => `user:${id}`,
  userByUsername: (username: string) => `user:username:${username}`,
  userByEmail: (email: string) => `user:email:${email}`,
  users: () => 'users',
  session: (id: string) => `session:${id}`,
  sessionByToken: (token: string) => `session:token:${token}`,
  userSessions: (userId: string) => `user:sessions:${userId}`,
  memberProfile: (id: string) => `member:${id}`,
  memberBySlug: (slug: string) => `member:slug:${slug}`,
  memberByUserId: (userId: string) => `member:user:${userId}`,
  members: () => 'members',
  publicMembers: () => 'members:public',
  socialLinks: (memberId: string) => `member:${memberId}:socialLinks`,
  socialLink: (id: string) => `socialLink:${id}`,
  siteSettings: () => 'site:settings',
  featureToggle: (id: string) => `feature:${id}`,
  featureToggleByName: (name: string) => `feature:name:${name}`,
  featureToggles: () => 'features',
  featureTogglesByCategory: (category: string) => `features:category:${category}`,
  navigation: (id: string) => `navigation:${id}`,
  navigationByName: (name: string) => `navigation:name:${name}`,
  navigations: () => 'navigations',
  navigationItems: (navigationId: string) => `navigation:${navigationId}:items`,
  navigationItem: (id: string) => `navigationItem:${id}`,
  media: (id: string) => `media:${id}`,
  mediaBySlug: (slug: string) => `media:slug:${slug}`,
  mediaByContentHash: (contentHash: string) => `media:hash:${contentHash}`,
  mediaList: () => 'media:list',
  mediaByType: (type: MediaType) => `media:type:${type}`,
  mediaByRelated: (relatedTo: string, relatedId: string) => `media:${relatedTo}:${relatedId}`,
  mediaEngagementLikes: (contentType: MediaEngagementContentType, contentId: string) =>
    `media-engagement:${contentType}:${contentId}:likes`,
  mediaEngagementDownloads: (contentType: MediaEngagementContentType, contentId: string) =>
    `media-engagement:${contentType}:${contentId}:downloads`,
  storySection: (id: string) => `story:${id}`,
  storySections: () => 'story:sections',
  timelineEntry: (id: string) => `timeline:${id}`,
  timelineEntries: (storyId: string) => `timeline:story:${storyId}`,
  song: (id: string) => `song:${id}`,
  songBySlug: (slug: string) => `song:slug:${slug}`,
  songs: () => 'songs',
  publicSongs: () => 'songs:public',
  featuredSongs: () => 'songs:featured',
  album: (id: string) => `album:${id}`,
  albumBySlug: (slug: string) => `album:slug:${slug}`,
  albums: () => 'albums',
  albumSongs: (albumId: string) => `album:${albumId}:songs`,
  memory: (id: string) => `memory:${id}`,
  memoryBySlug: (slug: string) => `memory:slug:${slug}`,
  memories: () => 'memories',
  publicMemories: () => 'memories:public',
  featuredMemories: () => 'memories:featured',
  event: (id: string) => `event:${id}`,
  eventBySlug: (slug: string) => `event:slug:${slug}`,
  events: () => 'events',
  upcomingEvents: () => 'events:upcoming',
  pastEvents: () => 'events:past',
  eventMembers: (eventId: string) => `event:${eventId}:members`,
  memberEvents: (memberId: string) => `member:${memberId}:events`,
  update: (id: string) => `update:${id}`,
  updateBySlug: (slug: string) => `update:slug:${slug}`,
  updates: () => 'updates',
  publicUpdates: () => 'updates:public',
  updateCategories: () => 'updateCategories',
  categoryUpdates: (categoryId: string) => `category:${categoryId}:updates`,
  guestbookEntry: (id: string) => `guestbook:${id}`,
  guestbookEntries: () => 'guestbook:entries',
  approvedGuestbookEntries: () => 'guestbook:approved',
  guestbookReplies: (parentId: string) => `guestbook:replies:${parentId}`,
  notification: (id: string) => `notification:${id}`,
  userNotifications: (userId: string) => `user:${userId}:notifications`,
  unreadNotifications: (userId: string) => `user:${userId}:notifications:unread`,
  activityLog: (id: string) => `activity:${id}`,
  userActivityLogs: (userId: string) => `user:${userId}:activity`,
  activityLogs: () => 'activity:logs',
  seoMetadata: (pageType: string, pageId: string) => `seo:${pageType}:${pageId}`,
  allIds: (type: string) => `${type}:all`,
};

const redis = new Redis({ url: process.env.UPSTASH_REDIS_REST_URL, token: process.env.UPSTASH_REDIS_REST_TOKEN });

function generateId(): string { return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`; }
function now(): string { return new Date().toISOString(); }

async function getManyByIds<T>(ids: Array<string | number>, keyForId: (id: string) => string): Promise<T[]> {
  if (ids.length === 0) return [];

  const pipeline = redis.pipeline();
  for (const id of ids) {
    pipeline.get<T>(keyForId(String(id)));
  }

  const records = await pipeline.exec<(T | null)[]>();
  return records.filter((record): record is T => record !== null);
}

export const userStorage = {
  async create(data: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const id = generateId();
    const user: User = { ...data, id, createdAt: now(), updatedAt: now() };
    await redis.set(KEYS.user(id), user);
    if (user.username) await redis.set(KEYS.userByUsername(user.username), id);
    if (user.email) await redis.set(KEYS.userByEmail(user.email), id);
    await redis.sadd(KEYS.users(), id);
    return user;
  },
  async findById(id: string): Promise<User | null> { return (await redis.get<User>(KEYS.user(id))) || null; },
  async findByUsername(username: string): Promise<User | null> { const id = await redis.get<string>(KEYS.userByUsername(username)); if (!id) return null; return this.findById(id as string); },
  async findByEmail(email: string): Promise<User | null> { const id = await redis.get<string>(KEYS.userByEmail(email)); if (!id) return null; return this.findById(id as string); },
  async update(id: string, data: Partial<User>): Promise<User | null> {
    const existing = await this.findById(id); if (!existing) return null;
    const updated: User = { ...existing, ...data, updatedAt: now() };
    await redis.set(KEYS.user(id), updated);
    if (data.username && data.username !== existing.username) { if (existing.username) await redis.del(KEYS.userByUsername(existing.username)); await redis.set(KEYS.userByUsername(data.username), id); }
    if (data.email !== undefined && data.email !== existing.email) { if (existing.email) await redis.del(KEYS.userByEmail(existing.email)); if (data.email) await redis.set(KEYS.userByEmail(data.email), id); }
    return updated;
  },
  async delete(id: string): Promise<void> {
    const user = await this.findById(id); if (!user) return;
    if (user.username) await redis.del(KEYS.userByUsername(user.username));
    if (user.email) await redis.del(KEYS.userByEmail(user.email));
    await redis.srem(KEYS.users(), id); await redis.del(KEYS.user(id));
  },
  async list(): Promise<User[]> { const ids = await redis.smembers(KEYS.users()); return getManyByIds<User>(ids, KEYS.user); },
};

// Tracks NextAuth JWT sessions for admin presence; these records do not authenticate requests.
export const sessionStorage = {
  async create(data: Omit<Session, 'id' | 'createdAt'>): Promise<Session> { const id = generateId(); const session: Session = { ...data, id, lastSeen: now(), createdAt: now() }; const ttl = Math.max(1, Math.ceil((Date.parse(data.expires) - Date.now()) / 1000)); await redis.set(KEYS.session(id), session); await redis.set(KEYS.sessionByToken(data.sessionToken), id); await redis.sadd(KEYS.userSessions(data.userId), id); await redis.expire(KEYS.session(id), ttl); await redis.expire(KEYS.sessionByToken(data.sessionToken), ttl); return session; },
  async findById(id: string): Promise<Session | null> { return (await redis.get<Session>(KEYS.session(id))) || null; },
  async findByToken(token: string): Promise<Session | null> { const id = await redis.get<string>(KEYS.sessionByToken(token)); if (!id) return null; return this.findById(id as string); },
  async trackJwtSession(sessionToken: string, userId: string, expires: string): Promise<void> {
    const existing = await this.findByToken(sessionToken);
    if (!existing) {
      await this.create({ sessionToken, userId, expires });
      return;
    }
    if (existing.userId !== userId) throw new Error('Session tracking user did not match its stored session');

    const expiresAt = Date.parse(existing.expires);
    const updated = { ...existing, lastSeen: now() };
    if (Number.isFinite(expiresAt) && expiresAt - Date.now() > 24 * 60 * 60 * 1000) {
      await redis.set(KEYS.session(existing.id), updated);
      return;
    }

    updated.expires = expires;
    const ttl = Math.max(1, Math.ceil((Date.parse(expires) - Date.now()) / 1000));
    await redis.set(KEYS.session(existing.id), updated);
    await redis.expire(KEYS.session(existing.id), ttl);
    await redis.expire(KEYS.sessionByToken(sessionToken), ttl);
  },
  async delete(id: string): Promise<void> { const session = await this.findById(id); if (!session) return; await redis.del(KEYS.session(id)); await redis.del(KEYS.sessionByToken(session.sessionToken)); await redis.srem(KEYS.userSessions(session.userId), id); },
  async deleteByUserId(userId: string): Promise<void> { const ids = await redis.smembers(KEYS.userSessions(userId)); await Promise.all(ids.map((id) => this.delete(id as string))); },
  async listByUserId(userId: string): Promise<Session[]> { const ids = await redis.smembers(KEYS.userSessions(userId)); return getManyByIds<Session>(ids, KEYS.session); },
};

export const memberStorage = {
  async create(data: Omit<MemberProfile, 'id' | 'createdAt' | 'updatedAt'>): Promise<MemberProfile> { const id = generateId(); const member: MemberProfile = { ...data, id, createdAt: now(), updatedAt: now() }; await redis.set(KEYS.memberProfile(id), member); await redis.set(KEYS.memberBySlug(data.slug), id); await redis.set(KEYS.memberByUserId(data.userId), id); await redis.sadd(KEYS.members(), id); if (member.isPublic) await redis.sadd(KEYS.publicMembers(), id); return member; },
  async findById(id: string): Promise<MemberProfile | null> { return (await redis.get<MemberProfile>(KEYS.memberProfile(id))) || null; },
  async findBySlug(slug: string): Promise<MemberProfile | null> { const id = await redis.get<string>(KEYS.memberBySlug(slug)); if (!id) return null; return this.findById(id as string); },
  async findByUserId(userId: string): Promise<MemberProfile | null> { const id = await redis.get<string>(KEYS.memberByUserId(userId)); if (!id) return null; return this.findById(id as string); },
  async update(id: string, data: Partial<MemberProfile>): Promise<MemberProfile | null> {
    const existing = await this.findById(id); if (!existing) return null;
    const updated: MemberProfile = { ...existing, ...data, updatedAt: now() };
    await redis.set(KEYS.memberProfile(id), updated);
    if (data.slug && data.slug !== existing.slug) { await redis.del(KEYS.memberBySlug(existing.slug)); await redis.set(KEYS.memberBySlug(data.slug), id); }
    if (data.userId && data.userId !== existing.userId) { await redis.del(KEYS.memberByUserId(existing.userId)); await redis.set(KEYS.memberByUserId(data.userId), id); }
    if (data.isPublic !== undefined && data.isPublic !== existing.isPublic) { if (data.isPublic) await redis.sadd(KEYS.publicMembers(), id); else await redis.srem(KEYS.publicMembers(), id); }
    return updated;
  },
  async delete(id: string): Promise<void> { const member = await this.findById(id); if (!member) return; await redis.del(KEYS.memberProfile(id)); await redis.del(KEYS.memberBySlug(member.slug)); await redis.del(KEYS.memberByUserId(member.userId)); await redis.srem(KEYS.members(), id); await redis.srem(KEYS.publicMembers(), id); },
  async listAll(): Promise<MemberProfile[]> { const ids = await redis.smembers(KEYS.members()); return getManyByIds<MemberProfile>(ids, KEYS.memberProfile); },
  async listPublic(): Promise<MemberProfile[]> { const ids = await redis.smembers(KEYS.publicMembers()); return getManyByIds<MemberProfile>(ids, KEYS.memberProfile); },
};

export const siteSettingsStorage = {
  async get(): Promise<SiteSettings | null> { return (await redis.get<SiteSettings>(KEYS.siteSettings())) || null; },
  async upsert(data: Partial<SiteSettings>): Promise<SiteSettings> { const existing = await this.get(); const settings: SiteSettings = { id: 'default', siteName: 'The Area Boys', siteTagline: 'Different schools. Same sound.', siteDescription: 'A group of friends brought together by music, united by friendship, and driven by a shared passion for making music and seeing just how far it can take them.', primaryColor: '#1a1a1a', secondaryColor: '#f5f5f0', accentColor: '#8b5cf6', createdAt: existing?.createdAt || now(), updatedAt: now(), ...data }; await redis.set(KEYS.siteSettings(), settings); return settings; },
};

export const heroStorage = {
  async get(): Promise<HeroSection | null> {
    return (await redis.get<HeroSection>('hero:default')) || null;
  },
  async upsert(data: Partial<HeroSection>): Promise<HeroSection> {
    const existing = await this.get();
    const hero: HeroSection = {
      id: 'default',
      title: 'The Area Boys',
      subtitle: 'Different schools. Same sound.',
      ctaText: 'Explore Our Journey',
      ctaPath: '/story',
      description: '',
      isActive: true,
      backgroundImageId: null,
      createdAt: existing?.createdAt || now(),
      updatedAt: now(),
      ...data,
    };
    await redis.set('hero:default', hero);
    return hero;
  },
};

export const featureToggleStorage = {
  async create(data: Omit<FeatureToggle, 'id' | 'createdAt' | 'updatedAt'>): Promise<FeatureToggle> { const id = generateId(); const feature: FeatureToggle = { ...data, id, createdAt: now(), updatedAt: now() }; await redis.set(KEYS.featureToggle(id), feature); await redis.set(KEYS.featureToggleByName(data.featureName), id); await redis.sadd(KEYS.featureToggles(), id); await redis.sadd(KEYS.featureTogglesByCategory(data.category), id); return feature; },
  async findById(id: string): Promise<FeatureToggle | null> { return (await redis.get<FeatureToggle>(KEYS.featureToggle(id))) || null; },
  async findByName(name: string): Promise<FeatureToggle | null> {
    const id = await redis.get<string>(KEYS.featureToggleByName(name));
    const indexedFeature = id ? await this.findById(id as string) : null;
    if (indexedFeature) return indexedFeature;
    const feature = (await this.list()).find((item) => item.featureName === name) || null;
    if (feature) await redis.set(KEYS.featureToggleByName(name), feature.id);
    return feature;
  },
  async update(id: string, data: Partial<FeatureToggle>): Promise<FeatureToggle | null> {
    const existing = await this.findById(id); if (!existing) return null;
    const updated: FeatureToggle = { ...existing, ...data, updatedAt: now() };
    await redis.set(KEYS.featureToggle(id), updated);
    if (data.featureName && data.featureName !== existing.featureName) { await redis.del(KEYS.featureToggleByName(existing.featureName)); await redis.set(KEYS.featureToggleByName(data.featureName), id); }
    if (data.category && data.category !== existing.category) { await redis.srem(KEYS.featureTogglesByCategory(existing.category), id); await redis.sadd(KEYS.featureTogglesByCategory(data.category), id); }
    return updated;
  },
  async delete(id: string): Promise<void> {
    const feature = await this.findById(id); if (!feature) return;
    await redis.del(KEYS.featureToggle(id));
    await redis.srem(KEYS.featureToggles(), id);
    await redis.srem(KEYS.featureTogglesByCategory(feature.category), id);
    const remaining = await getManyByIds<FeatureToggle>(await redis.smembers(KEYS.featureToggles()), KEYS.featureToggle);
    const replacement = remaining.find((item) => item.featureName === feature.featureName);
    if (replacement) await redis.set(KEYS.featureToggleByName(feature.featureName), replacement.id);
    else await redis.del(KEYS.featureToggleByName(feature.featureName));
  },
  async list(category?: string): Promise<FeatureToggle[]> { const key = category ? KEYS.featureTogglesByCategory(category) : KEYS.featureToggles(); const ids = await redis.smembers(key); return getManyByIds<FeatureToggle>(ids, KEYS.featureToggle); },
  async isEnabled(featureName: string): Promise<boolean> { const feature = await this.findByName(featureName); return feature?.status === 'ENABLED'; },
};

function getMediaReferences(media: Pick<Media, 'relatedTo' | 'relatedId' | 'relatedReferences'>): MediaReference[] {
  const references = [...(media.relatedReferences || [])];
  if (media.relatedTo && media.relatedId) {
    references.push({ relatedTo: media.relatedTo, relatedId: media.relatedId });
  }
  const unique = new Map<string, MediaReference>();
  for (const reference of references) {
    unique.set(JSON.stringify([reference.relatedTo, reference.relatedId]), reference);
  }
  return [...unique.values()];
}

export const mediaStorage = {
  async create(data: Omit<Media, 'id' | 'createdAt' | 'updatedAt'>): Promise<Media> {
    const id = generateId();
    const media: Media = {
      ...data,
      id,
      slug: data.slug || generateId(),
      createdAt: now(),
      updatedAt: now(),
    };
    media.relatedReferences = getMediaReferences(media);
    await redis.set(KEYS.media(id), media);
    await redis.set(KEYS.mediaBySlug(media.slug), id);
    await redis.sadd(KEYS.mediaList(), id);
    await redis.sadd(KEYS.mediaByType(media.mediaType), id);
    if (media.contentHash) await redis.set(KEYS.mediaByContentHash(media.contentHash), id);
    for (const reference of media.relatedReferences) {
      await redis.sadd(KEYS.mediaByRelated(reference.relatedTo, reference.relatedId), id);
    }
    return media;
  },
  async findById(id: string): Promise<Media | null> {
    return (await redis.get<Media>(KEYS.media(id))) || null;
  },
  async findBySlug(slug: string): Promise<Media | null> {
    const id = await redis.get<string>(KEYS.mediaBySlug(slug));
    if (!id) return null;
    return this.findById(id as string);
  },
  async findByContentHash(contentHash: string): Promise<Media | null> {
    const id = await redis.get<string>(KEYS.mediaByContentHash(contentHash));
    if (!id) return null;
    return this.findById(id as string);
  },
  async addReference(id: string, relatedTo: string, relatedId: string): Promise<Media | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const references = getMediaReferences(existing);
    if (!references.some((reference) => reference.relatedTo === relatedTo && reference.relatedId === relatedId)) {
      references.push({ relatedTo, relatedId });
    }
    const updated = { ...existing, relatedReferences: references, updatedAt: now() };
    await redis.set(KEYS.media(id), updated);
    await redis.sadd(KEYS.mediaByRelated(relatedTo, relatedId), id);
    return updated;
  },
  async update(id: string, data: Partial<Media>): Promise<Media | null> {
    const existing = await this.findById(id);
    if (!existing) return null;

    const updated: Media = { ...existing, ...data, updatedAt: now() };
    const previousReferences = getMediaReferences(existing);
    const nextReferences = getMediaReferences(updated);
    updated.relatedReferences = nextReferences;
    await redis.set(KEYS.media(id), updated);

    if (data.slug && data.slug !== existing.slug) {
      await redis.del(KEYS.mediaBySlug(existing.slug));
      await redis.set(KEYS.mediaBySlug(data.slug), id);
    }
    if (data.mediaType && data.mediaType !== existing.mediaType) {
      await redis.srem(KEYS.mediaByType(existing.mediaType), id);
      await redis.sadd(KEYS.mediaByType(data.mediaType), id);
    }
    if (data.contentHash && data.contentHash !== existing.contentHash) {
      if (existing.contentHash) {
        const indexedId = await redis.get<string>(KEYS.mediaByContentHash(existing.contentHash));
        if (indexedId === id) await redis.del(KEYS.mediaByContentHash(existing.contentHash));
      }
      await redis.set(KEYS.mediaByContentHash(data.contentHash), id);
    }

    const nextReferenceKeys = new Set(nextReferences.map((reference) => JSON.stringify([reference.relatedTo, reference.relatedId])));
    for (const reference of previousReferences) {
      if (!nextReferenceKeys.has(JSON.stringify([reference.relatedTo, reference.relatedId]))) {
        await redis.srem(KEYS.mediaByRelated(reference.relatedTo, reference.relatedId), id);
      }
    }
    for (const reference of nextReferences) {
      await redis.sadd(KEYS.mediaByRelated(reference.relatedTo, reference.relatedId), id);
    }
    return updated;
  },
  async delete(id: string): Promise<void> {
    const media = await this.findById(id);
    if (!media) return;

    await redis.del(KEYS.media(id));
    await redis.del(KEYS.mediaBySlug(media.slug));
    await redis.srem(KEYS.mediaList(), id);
    await redis.srem(KEYS.mediaByType(media.mediaType), id);
    if (media.contentHash) {
      const indexedId = await redis.get<string>(KEYS.mediaByContentHash(media.contentHash));
      if (indexedId === id) await redis.del(KEYS.mediaByContentHash(media.contentHash));
    }
    for (const reference of getMediaReferences(media)) {
      await redis.srem(KEYS.mediaByRelated(reference.relatedTo, reference.relatedId), id);
    }
  },
  async list(filters?: { mediaType?: MediaType; relatedTo?: string; relatedId?: string }): Promise<Media[]> {
    let ids: string[] = [];
    if (filters?.relatedTo && filters.relatedId) {
      ids = await redis.smembers(KEYS.mediaByRelated(filters.relatedTo, filters.relatedId));
    } else if (filters?.mediaType) {
      ids = await redis.smembers(KEYS.mediaByType(filters.mediaType));
    } else {
      ids = await redis.smembers(KEYS.mediaList());
    }
    const media = await getManyByIds<Media>(ids, KEYS.media);
    return filters?.mediaType ? media.filter((item) => item.mediaType === filters.mediaType) : media;
  },
};

export const mediaEngagementStorage = {
  async likeCount(contentType: MediaEngagementContentType, contentId: string): Promise<number> {
    return redis.scard(KEYS.mediaEngagementLikes(contentType, contentId));
  },
  async hasLiked(
    contentType: MediaEngagementContentType,
    contentId: string,
    visitorId: string
  ): Promise<boolean> {
    return (await redis.sismember(KEYS.mediaEngagementLikes(contentType, contentId), visitorId)) === 1;
  },
  async setLiked(
    contentType: MediaEngagementContentType,
    contentId: string,
    visitorId: string,
    liked: boolean
  ): Promise<number> {
    const key = KEYS.mediaEngagementLikes(contentType, contentId);
    if (liked) await redis.sadd(key, visitorId);
    else await redis.srem(key, visitorId);
    return redis.scard(key);
  },
  async downloadCount(contentType: MediaEngagementContentType, contentId: string): Promise<number> {
    return Number((await redis.get<number>(KEYS.mediaEngagementDownloads(contentType, contentId))) || 0);
  },
  async incrementDownloads(contentType: MediaEngagementContentType, contentId: string): Promise<number> {
    return redis.incr(KEYS.mediaEngagementDownloads(contentType, contentId));
  },
};

/**
 * Generic storage with full index maintenance on update/delete and ordered list().
 */
export function createGenericStorage<T extends { id: string; slug?: string; createdAt?: string; updatedAt?: string }>(type: string, indexes: string[] = []) {
  const keyPrefix = type.toLowerCase();
  const G = {
    byId: (id: string) => `${keyPrefix}:${id}`,
    bySlug: (slug: string) => `${keyPrefix}:slug:${slug}`,
    all: () => `${keyPrefix}:all`,
    byField: (field: string, value: string) => `${keyPrefix}:${field}:${value}`,
  };
  return {
    async create(data: Omit<T, 'id'> & { id?: string }): Promise<T> { const id = data.id || generateId(); const item = { ...data, id, updatedAt: now(), ...(data.createdAt === undefined ? { createdAt: now() } : {}) } as T; await redis.set(G.byId(id), item); await redis.sadd(G.all(), id); if (item.slug) await redis.set(G.bySlug(item.slug), id); for (const index of indexes) { const value = (item as Record<string, unknown>)[index]; if (value && typeof value === 'string') await redis.set(G.byField(index, value), id); } return item; },
    async findById(id: string): Promise<T | null> { return (await redis.get<T>(G.byId(id))) || null; },
    async findBySlug(slug: string): Promise<T | null> { const id = await redis.get<string>(G.bySlug(slug)); if (!id) return null; return this.findById(id as string); },
    async findByIndex(field: string, value: string): Promise<T | null> { const id = await redis.get<string>(G.byField(field, value)); if (!id) return null; return this.findById(id as string); },
    async update(id: string, data: Partial<T>): Promise<T | null> {
      const existing = await this.findById(id); if (!existing) return null;
      const updated = { ...existing, ...data, ...(existing.updatedAt !== undefined ? { updatedAt: now() } : {}) } as T;
      await redis.set(G.byId(id), updated);
      if (data.slug && (data as T).slug !== existing.slug) { if (existing.slug) await redis.del(G.bySlug(existing.slug)); await redis.set(G.bySlug((data as T).slug || ''), id); }
      for (const index of indexes) { const oldVal = (existing as Record<string, unknown>)[index]; const newVal = (data as Record<string, unknown>)[index]; if (newVal !== undefined && newVal !== oldVal && typeof oldVal === 'string' && typeof newVal === 'string') { await redis.del(G.byField(index, oldVal)); await redis.set(G.byField(index, newVal), id); } }
      return updated;
    },
    async delete(id: string): Promise<void> { const item = await this.findById(id); if (!item) return; await redis.del(G.byId(id)); if (item.slug) await redis.del(G.bySlug(item.slug)); for (const index of indexes) { const value = (item as Record<string, unknown>)[index]; if (value && typeof value === 'string') await redis.del(G.byField(index, value)); } await redis.srem(G.all(), id); },
    async list(): Promise<T[]> { const ids = await redis.smembers(G.all()); const items = await getManyByIds<T>(ids, G.byId); items.sort((a, b) => { const aT = (a as { createdAt?: string }).createdAt; const bT = (b as { createdAt?: string }).createdAt; if (aT && bT) return aT.localeCompare(bT); return a.id.localeCompare(b.id); }); return items; },
  };
}

export const storyStorage = createGenericStorage<StorySection>('story', ['id']);
export const timelineStorage = createGenericStorage<TimelineEntry>('timeline', ['storyId']);
export const songStorage = createGenericStorage<Song>('song', ['slug', 'albumId']);
export const albumStorage = createGenericStorage<Album>('album', ['slug']);
export const memoryStorage = createGenericStorage<Memory>('memory', ['slug']);
export const eventStorage = createGenericStorage<Event>('event', ['slug']);
export const performanceBookingStorage = createGenericStorage<PerformanceBooking>('performanceBooking');
export const performanceBookingReplyStorage = createGenericStorage<PerformanceBookingReply>('performanceBookingReply', ['bookingId']);
export const performanceBookingSettingsStorage = {
  async get(): Promise<PerformanceBookingSettings> {
    const currentSettings = await redis.get<PerformanceBookingSettings>('performance-booking:settings');
    if (currentSettings) return currentSettings;
    const legacySettings = await redis.get<PerformanceBookingSettings>('event-booking:settings');
    if (legacySettings) {
      await redis.set('performance-booking:settings', legacySettings);
      return legacySettings;
    }
    return { excludedMemberIds: [], additionalRecipients: [] };
  },
  async upsert(data: Omit<PerformanceBookingSettings, 'updatedAt'>): Promise<PerformanceBookingSettings> {
    const settings: PerformanceBookingSettings = { ...data, updatedAt: now() };
    await redis.set('performance-booking:settings', settings);
    return settings;
  },
};
export const performanceStorage = createGenericStorage<Performance>('performance');
export const updateStorage = createGenericStorage<Update>('update', ['slug', 'authorId']);
export const updateCategoryStorage = createGenericStorage<UpdateCategory>('updateCategory', ['slug']);
export const guestbookStorage = createGenericStorage<GuestbookEntry>('guestbook', ['parentId']);
export const notificationStorage = createGenericStorage<Notification>('notification', ['userId']);
export const activityLogStorage = createGenericStorage<ActivityLog>('activity', ['userId']);
export const seoMetadataStorage = createGenericStorage<SEOMetadata>('seo', ['pageType', 'pageId']);

export async function clearAllData(): Promise<void> { const keys = await redis.keys('*'); if (keys.length > 0) await redis.del(...keys); }
export function getRedisClient() { return redis; }
export async function initializeDefaultData(): Promise<void> { const settings = await siteSettingsStorage.get(); if (!settings) await siteSettingsStorage.upsert({}); }

const redisStorage = { redis, userStorage, sessionStorage, memberStorage, siteSettingsStorage, heroStorage, featureToggleStorage, mediaStorage, mediaEngagementStorage, storyStorage, timelineStorage, songStorage, albumStorage, memoryStorage, eventStorage, performanceBookingStorage, performanceBookingReplyStorage, performanceBookingSettingsStorage, performanceStorage, updateStorage, updateCategoryStorage, guestbookStorage, notificationStorage, activityLogStorage, seoMetadataStorage, createGenericStorage, clearAllData, getRedisClient, initializeDefaultData };

export default redisStorage;