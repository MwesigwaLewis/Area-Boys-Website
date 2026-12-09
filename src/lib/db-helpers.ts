/**
 * Database Helpers
 * Replaces Prisma-based helpers with Redis-based storage
 */

import {
  memberStorage,
  siteSettingsStorage,
  featureToggleStorage,
  mediaStorage,
  storyStorage,
  timelineStorage,
  songStorage,
  albumStorage,
  memoryStorage,
  eventStorage,
  performanceStorage,
  updateStorage,
  updateCategoryStorage,
  activityLogStorage,
  MemberProfile,
  User,
  SiteSettings,
  FeatureStatus,
  MemberStatus,
  MediaType,
} from './storage';

import { userStorage, guestbookStorage, heroStorage } from './storage';
import {
  cachePublicSiteData,
  cachePublicQuery,
  revalidatePublicSiteContent,
} from './public-content-cache';

// ============================================
// FEATURE TOGGLE HELPERS
// ============================================

/**
 * Check if a feature is enabled
 */
export async function isFeatureEnabled(featureName: string): Promise<boolean> {
  return featureToggleStorage.isEnabled(featureName);
}

/**
 * Get all feature toggles by category
 */
export async function getFeatureToggles(category?: string) {
  return featureToggleStorage.list(category);
}

/**
 * Update a feature toggle status
 */
export async function updateFeatureToggle(
  featureName: string,
  status: FeatureStatus
) {
  const feature = await featureToggleStorage.findByName(featureName);
  if (!feature) {
    throw new Error(`Feature toggle '${featureName}' not found`);
  }
  // updatedAt is set automatically inside featureToggleStorage.update()
  const updated = await featureToggleStorage.update(feature.id, { status });
  revalidatePublicSiteContent();
  return updated;
}

// ============================================
// SITE SETTINGS HELPERS
// ============================================

/**
 * Get site settings (singleton)
 */
export async function getSiteSettings() {
  return siteSettingsStorage.get();
}

/**
 * Update site settings
 */
export async function updateSiteSettings(data: Partial<SiteSettings>) {
  const settings = await siteSettingsStorage.upsert(data);
  revalidatePublicSiteContent();
  return settings;
}

// ============================================
// MEMBER HELPERS
// ============================================

/**
 * Get a member profile by ID or slug
 */
export async function getMemberProfile(
  identifier: string,
  includePrivate: boolean = false
) {
  // Try by ID first
  let member = await memberStorage.findById(identifier);
  
  if (!member) {
    // Try by slug
    member = await memberStorage.findBySlug(identifier);
  }
  
  if (!member) {
    // Try by username (through user)
    const user = await (await import('./auth')).getUserByUsername(identifier);
    if (user) {
      member = await memberStorage.findByUserId(user.id);
    }
  }
  
  if (!member || (!includePrivate && !member.isPublic)) {
    return null;
  }
  
  return member;
}

/**
 * Get all public member profiles
 */
export async function getPublicMembers() {
  return memberStorage.listPublic();
}

/**
 * Get all members (admin only)
 */
export async function getAllMembers() {
  return memberStorage.listAll();
}

/**
 * Create a new member with user account
 */
export async function createMember(data: {
  username: string;
  email?: string;
  password: string;
  displayName: string;
  slug: string;
  instrument?: string;
  role?: string;
  currentSchool?: string;
  biography?: string;
  personalDesc?: string;
  isPublic: boolean;
  status: MemberStatus;
  profilePhotoId?: string;
  profilePhotoPositionX?: number;
  profilePhotoPositionY?: number;
}) {
  // Create user first
  const user = await (await import('./auth')).createUser({
    username: data.username,
    email: data.email,
    password: data.password,
    role: 'MEMBER',
    isActive: data.status === 'ACTIVE',
  });
  
  // Create member profile
  const member: Omit<MemberProfile, 'id' | 'createdAt' | 'updatedAt'> = {
    userId: user.id,
    displayName: data.displayName,
    slug: data.slug,
    instrument: data.instrument,
    role: data.role,
    currentSchool: data.currentSchool,
    biography: data.biography,
    personalDesc: data.personalDesc,
    isPublic: data.isPublic,
    status: data.status,
    featured: false,
    orderIndex: 0,
    profilePhotoId: data.profilePhotoId,
    profilePhotoPositionX: data.profilePhotoPositionX ?? 50,
    profilePhotoPositionY: data.profilePhotoPositionY ?? 50,
    socialLinks: {},
  };
  
  const created = await memberStorage.create(member);
  revalidatePublicSiteContent();
  return created;
}

/**
 * Update a member profile
 */
export async function updateMemberProfile(
  memberId: string,
  data: Partial<MemberProfile>
) {
  const updated = await memberStorage.update(memberId, data);
  revalidatePublicSiteContent();
  return updated;
}

/**
 * Delete a member and their user account
 */
export async function deleteMember(memberId: string) {
  const member = await memberStorage.findById(memberId);
  if (!member) return;
  
  // Delete user account
  await (await import('./auth')).deleteUser(member.userId);
  
  // Delete member profile
  await memberStorage.delete(memberId);
  revalidatePublicSiteContent();
}

// ============================================
// NAVIGATION HELPERS
// ============================================

// Import navigation storage (we'll create a simple implementation)
import { createGenericStorage, type Navigation, type NavigationItem } from './storage';
import type { NavigationWithItems } from './navigation-types';

const navigationStorage = createGenericStorage<Navigation>('navigation', ['name']);
const navigationItemStorage = createGenericStorage<NavigationItem>('navigationItem', ['navigationId']);

/**
 * Get navigation by name (e.g., 'main', 'footer')
 */
export async function getNavigation(name: string): Promise<NavigationWithItems | null> {
  return cachePublicSiteData(`navigation:${name}`, async () => {
    const navigation = await navigationStorage.findByIndex('name', name);
    if (!navigation) return null;

    const items = await navigationItemStorage.list();
    const filteredItems = items.filter(item => item.navigationId === navigation.id && item.isActive);

    const rootItems = filteredItems.filter(item => !item.parentId);
    const childItems = filteredItems.filter(item => item.parentId);
    const itemsWithChildren = await Promise.all(
      rootItems.map(async (item) => {
        const children = childItems
          .filter(child => child.parentId === item.id)
          .sort((a, b) => a.orderIndex - b.orderIndex);
        return { ...item, children };
      })
    );

    return {
      ...navigation,
      items: itemsWithChildren.sort((a, b) => a.orderIndex - b.orderIndex),
    };
  });
}

/**
 * Get all active navigation menus
 */
export async function getAllNavigations() {
  const navigations = await navigationStorage.list();
  const activeNavigations = navigations.filter(nav => nav.isActive);
  
  return Promise.all(
    activeNavigations.map(nav => getNavigation(nav.name))
  );
}

// ============================================
// MEDIA HELPERS
// ============================================

/**
 * Get media by ID
 */
export async function getMedia(mediaId: string) {
  return mediaStorage.findById(mediaId);
}

/**
 * Get all media with optional filters
 */
export async function getAllMedia(
  filters: {
    mediaType?: MediaType;
    isPublic?: boolean;
    relatedTo?: string;
    relatedId?: string;
  } = {}
) {
  return mediaStorage.list(filters);
}

/**
 * Delete media by ID
 */
export async function deleteMedia(mediaId: string) {
  await mediaStorage.delete(mediaId);
  revalidatePublicSiteContent();
}

// ============================================
// STORY & TIMELINE HELPERS
// ============================================

/**
 * Get story section by ID
 */
export async function getStorySection(id: string) {
  return storyStorage.findById(id);
}

/**
 * Get all story sections
 */
export async function getStorySections() {
  return storyStorage.list();
}

/**
 * Get timeline entries for a story
 */
export async function getTimelineEntries(storyId: string) {
  const entries = await timelineStorage.list();
  return entries.filter(entry => entry.storyId === storyId);
}

// ============================================
// MUSIC HELPERS
// ============================================

/**
 * Get song by ID or slug
 */
export async function getSong(identifier: string) {
  let song = await songStorage.findById(identifier);
  if (!song) {
    song = await songStorage.findBySlug(identifier);
  }
  return song;
}

/**
 * Get all songs
 */
export async function getAllSongs() {
  return songStorage.list();
}

/**
 * Get featured songs
 */
export async function getFeaturedSongs() {
  const songs = await songStorage.list();
  return songs.filter(song => song.isFeatured && song.isPublic);
}

/**
 * Get album by ID or slug
 */
export async function getAlbum(identifier: string) {
  let album = await albumStorage.findById(identifier);
  if (!album) {
    album = await albumStorage.findBySlug(identifier);
  }
  return album;
}

/**
 * Get all albums
 */
export async function getAllAlbums() {
  return albumStorage.list();
}

/**
 * Get songs by album
 */
export async function getSongsByAlbum(albumId: string) {
  const songs = await songStorage.list();
  return songs.filter(song => song.albumId === albumId);
}

// ============================================
// MEMORIES HELPERS
// ============================================

/**
 * Get memory by ID or slug
 */
export async function getMemory(identifier: string) {
  let memory = await memoryStorage.findById(identifier);
  if (!memory) {
    memory = await memoryStorage.findBySlug(identifier);
  }
  return memory;
}

/**
 * Get all memories
 */
export async function getAllMemories() {
  return memoryStorage.list();
}

/**
 * Get featured memories
 */
export async function getFeaturedMemories() {
  const memories = await memoryStorage.list();
  return memories.filter(memory => memory.isFeatured && memory.isPublic);
}

// ============================================
// EVENTS HELPERS
// ============================================

/**
 * Get event by ID or slug
 */
export async function getEvent(identifier: string) {
  let event = await eventStorage.findById(identifier);
  if (!event) {
    event = await eventStorage.findBySlug(identifier);
  }
  return event;
}

/**
 * Get all events
 */
export async function getAllEvents() {
  return eventStorage.list();
}

/**
 * Get upcoming events
 */
export async function getUpcomingEvents() {
  const events = await eventStorage.list();
  const now = new Date();
  return events.filter(event => {
    const startDate = new Date(event.startDate);
    return startDate >= now && event.status === 'UPCOMING';
  });
}

/**
 * Get past events
 */
export async function getPastEvents() {
  const events = await eventStorage.list();
  const now = new Date();
  return events.filter(event => {
    const endDate = event.endDate ? new Date(event.endDate) : new Date(event.startDate);
    return endDate < now || event.status === 'PAST';
  });
}

// ============================================
// UPDATES HELPERS
// ============================================

/**
 * Get update by ID or slug
 */
export async function getUpdate(identifier: string) {
  let update = await updateStorage.findById(identifier);
  if (!update) {
    update = await updateStorage.findBySlug(identifier);
  }
  return update;
}

/**
 * Get all updates
 */
export async function getAllUpdates() {
  return updateStorage.list();
}

/**
 * Get featured updates
 */
export async function getFeaturedUpdates() {
  const updates = await updateStorage.list();
  return updates.filter(update => update.isFeatured && update.isPublic);
}

/**
 * Get updates by category
 */
export async function getUpdatesByCategory(categoryId: string) {
  const updates = await updateStorage.list();
  return updates.filter(update => update.authorId === categoryId);
}

/**
 * Get update category by ID or slug
 */
export async function getUpdateCategory(identifier: string) {
  let category = await updateCategoryStorage.findById(identifier);
  if (!category) {
    category = await updateCategoryStorage.findBySlug(identifier);
  }
  return category;
}

/**
 * Get all update categories
 */
export async function getAllUpdateCategories() {
  return updateCategoryStorage.list();
}

// ============================================
// STATISTICS HELPERS
// ============================================

/**
 * Get dashboard statistics
 */
export async function getDashboardStats() {
  const [
    totalMembers,
    activeMembers,
    totalSongs,
    totalMemories,
    totalEvents,
    upcomingEvents,
    totalUpdates,
    totalMedia,
  ] = await Promise.all([
    memberStorage.listAll().then(m => m.length),
    memberStorage.listPublic().then(m => m.length),
    songStorage.list().then(s => s.filter(song => song.isPublic).length),
    memoryStorage.list().then(m => m.filter(memory => memory.isPublic).length),
    eventStorage.list().then(e => e.length),
    eventStorage.list().then(e => e.filter(event => {
      const startDate = new Date(event.startDate);
      return startDate >= new Date() && event.status === 'UPCOMING';
    }).length),
    updateStorage.list().then(u => u.filter(update => update.isPublic).length),
    mediaStorage.list().then(m => m.length),
  ]);

  return {
    totalMembers,
    activeMembers,
    totalSongs,
    totalMemories,
    totalEvents,
    upcomingEvents,
    totalUpdates,
    totalMedia,
  };
}


// ---------------------------------------------------------------------------
// Legacy page-data compatibility layer
// ---------------------------------------------------------------------------
// The public pages were originally written against a Prisma-shaped API.
// The project now uses Redis storage.  Keep the page layer stable by exposing
// the small Prisma-like read surface those pages need, while all real data
// access remains in the Redis storage modules above.

type AnyRecord = Record<string, any>;

function asDate(value: any): any {
  if (value == null || value instanceof Date) return value;
  if (typeof value === 'string') {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? value : d;
  }
  return value;
}

function viewRecord<T extends AnyRecord>(value: T | null): any {
  if (!value) return null;
  const out: AnyRecord = { ...value };
  for (const key of ['date', 'startDate', 'endDate', 'releaseDate', 'publishDate', 'createdAt', 'updatedAt']) {
    if (key in out) out[key] = asDate(out[key]);
  }
  return out;
}

function matchesWhere(item: AnyRecord, where: AnyRecord = {}): boolean {
  return Object.entries(where).every(([key, expected]) => {
    if (expected === undefined) return true;
    const actual = item[key];
    if (expected && typeof expected === 'object' && !Array.isArray(expected)) {
      if ('equals' in expected) return actual === expected.equals;
      if ('in' in expected) return expected.in.includes(actual);
      if ('not' in expected) return actual !== expected.not;
      const actualValue = actual instanceof Date ? actual.getTime() : (typeof actual === 'string' ? Date.parse(actual) || actual : actual);
      const compare = (v: any) => v instanceof Date ? v.getTime() : (typeof v === 'string' ? Date.parse(v) || v : v);
      if ('gte' in expected && actualValue < compare(expected.gte)) return false;
      if ('gt' in expected && actualValue <= compare(expected.gt)) return false;
      if ('lte' in expected && actualValue > compare(expected.lte)) return false;
      if ('lt' in expected && actualValue >= compare(expected.lt)) return false;
    }
    return actual === expected;
  });
}

function applyOrder<T extends AnyRecord>(items: T[], orderBy: any): T[] {
  const orders = Array.isArray(orderBy) ? orderBy : orderBy ? [orderBy] : [];
  if (!orders.length) return items;
  return [...items].sort((a, b) => {
    for (const order of orders) {
      const key = Object.keys(order)[0];
      const direction = order[key] === 'desc' ? -1 : 1;
      const av = a[key] instanceof Date ? a[key].getTime() : a[key];
      const bv = b[key] instanceof Date ? b[key].getTime() : b[key];
      if (av == null && bv == null) continue;
      if (av == null) return -1 * direction;
      if (bv == null) return 1 * direction;
      if (av < bv) return -1 * direction;
      if (av > bv) return 1 * direction;
    }
    return 0;
  });
}

async function mediaView(id?: string | null): Promise<any> {
  return id ? viewRecord(await mediaStorage.findById(id)) : null;
}

function getMemberSocialMedia(member: AnyRecord): Array<{ platform: string; url: string }> {
  const links: Array<{ platform: string; url: string }> = [];
  const addedPlatforms = new Set<string>();
  const addLink = (platform: string, label: string, url: string) => {
    if (addedPlatforms.has(platform)) return;
    links.push({ platform: label, url });
    addedPlatforms.add(platform);
  };
  const instagramUsername = String(member.instagramUsername || '').trim().replace(/^@/, '');
  if (/^[a-zA-Z0-9._]{1,30}$/.test(instagramUsername)) {
    addLink('instagram', 'Instagram', `https://www.instagram.com/${encodeURIComponent(instagramUsername)}`);
  }
  const xUsername = String(member.xUsername || '').trim().replace(/^@/, '');
  if (/^[a-zA-Z0-9_]{1,15}$/.test(xUsername)) {
    addLink('x', 'X', `https://x.com/${encodeURIComponent(xUsername)}`);
  }
  const whatsappPhone = String(member.whatsappPhone || '').replace(/\D/g, '');
  if (/^[1-9]\d{6,14}$/.test(whatsappPhone)) {
    addLink('whatsapp', 'WhatsApp', `https://wa.me/${whatsappPhone}`);
  }

  const legacySocialLinks = member.socialLinks;
  if (legacySocialLinks && typeof legacySocialLinks === 'object' && !Array.isArray(legacySocialLinks)) {
    for (const [platform, value] of Object.entries(legacySocialLinks)) {
      if (typeof value !== 'string') continue;
      const normalizedPlatform = platform.toLowerCase().replace(/[^a-z0-9]/g, '');
      const canonicalPlatform = ['twitter', 'twitterx', 'xusername', 'twitterusername'].includes(normalizedPlatform)
        ? 'x'
        : normalizedPlatform === 'instagramusername'
          ? 'instagram'
          : ['whatsappusername', 'whatsappnumber'].includes(normalizedPlatform)
            ? 'whatsapp'
            : normalizedPlatform;
      if (addedPlatforms.has(canonicalPlatform)) continue;

      let url: URL;
      try {
        url = new URL(value);
      } catch {
        continue;
      }
      if (url.protocol !== 'https:') continue;

      const label = canonicalPlatform === 'instagram'
        ? 'Instagram'
        : canonicalPlatform === 'x'
          ? 'X'
          : canonicalPlatform === 'whatsapp'
            ? 'WhatsApp'
            : platform;
      addLink(canonicalPlatform, label, url.toString());
    }
  }

  return links;
}

async function enrichMember(member: AnyRecord, include: AnyRecord = {}): Promise<any> {
  const out = viewRecord(member);
  if (!include.socialMedia) {
    delete out.socialLinks;
    delete out.instagramUsername;
    delete out.xUsername;
    delete out.whatsappPhone;
    delete out.showEmail;
  }
  if (include.profilePhoto) out.profilePhoto = await mediaView(member.profilePhotoId);
  if (include.user) {
    const user = member.userId ? await userStorage.findById(member.userId) : null;
    const safeUserFields: Array<keyof User> = [
      'id',
      'username',
      'email',
      'role',
      'isActive',
      'canUploadMemories',
      'lastLogin',
      'createdAt',
      'updatedAt',
    ];
    const selectedFields = include.user.select
      ? safeUserFields.filter((field) => include.user.select[field])
      : safeUserFields.filter((field) => field !== 'canUploadMemories');
    out.user = user
      ? viewRecord(
          Object.fromEntries(
            selectedFields
              .filter((field) => field in user)
              .map((field) => [field, user[field]])
          )
        )
      : null;
  }
  if (include.socialMedia) {
    out.socialMedia = getMemberSocialMedia(member);
  }
  if (include.additionalPhotos) {
    // Media items tagged to this member via relatedTo/relatedId (set by the admin media picker).
    const photos = await mediaStorage.list({ relatedTo: 'MemberProfile', relatedId: member.id });
    out.additionalPhotos = (include.additionalPhotos === 'public'
      ? photos.filter((photo) => photo.isPublic)
      : photos
    ).map(viewRecord);
  }
  if (include.musicContributions) {
    // NOTE: Song has no contributor/member reference in this data model (nor does
    // MemberProfile track which songs it contributed to), so there's no real join
    // to make here. This always resolves empty rather than crashing when a page
    // reads member.musicContributions. Needs a schema field on Song (or a join
    // table) plus admin UI to actually implement "contributors" — out of scope
    // for this pass.
    out.musicContributions = [];
  }
  if (include.selectedMemories) out.selectedMemories = [];
  // NOTE: there is no persisted member<->event join table in this data model yet
  // (the EventMember type is declared but has no backing storage collection), so
  // this always resolves to an empty list rather than throwing when a page reads
  // member.events. Wiring this up for real needs a new storage collection plus an
  // admin UI to assign members to events — out of scope for this pass.
  if (include.events) out.events = [];
  return out;
}

async function enrichSong(song: AnyRecord, include: AnyRecord = {}): Promise<any> {
  const out = viewRecord(song);
  if (include.artwork) out.artwork = await mediaView(song.artworkId);
  if (include.audioFile) out.audioFile = await mediaView(song.audioFileId);
  if (include.album) out.album = song.albumId ? viewRecord(await albumStorage.findById(song.albumId)) : null;
  if (include.contributors) out.contributors = []; // see NOTE in enrichMember: no contributor join exists in this data model yet.
  if (include.memories) out.memories = [];
  if (include.events) out.events = [];
  return out;
}

async function enrichAlbum(album: AnyRecord, include: AnyRecord = {}): Promise<any> {
  const out = viewRecord(album);
  if (include.artwork) out.artwork = await mediaView(album.artworkId);
  if (include.songs) {
    let songs = (await songStorage.list()).filter(s => s.albumId === album.id);
    const nested = include.songs;
    if (nested?.where) songs = songs.filter(s => matchesWhere(s, nested.where));
    songs = applyOrder(songs, nested?.orderBy);
    out.songs = await Promise.all(songs.map(s => enrichSong(s, nested?.include || {})));
  }
  return out;
}

async function enrichMemory(memory: AnyRecord, include: AnyRecord = {}): Promise<any> {
  const out = viewRecord(memory);
  if (!include.publisher) {
    delete out.publishedByUserId;
    delete out.publishedByName;
    delete out.publishedByUsername;
  }
  if (include.mainImage) out.mainImage = await mediaView(memory.mainImageId);
  if (include.members) out.members = [];
  if (include.songs) out.songs = [];
  if (include.events) out.events = [];
  return out;
}

async function enrichEvent(event: AnyRecord, include: AnyRecord = {}): Promise<any> {
  const out = viewRecord(event);
  if (include.mainImage) out.mainImage = await mediaView(event.mainImageId);
  if (include.members) out.members = [];
  if (include.memories) out.memories = [];
  if (include.songs) out.songs = [];
  return out;
}

async function enrichPerformance(performance: AnyRecord, include: AnyRecord = {}): Promise<any> {
  const out = viewRecord(performance);
  if (include.video) out.video = await mediaView(performance.videoId);
  if (include.event) {
    const event = performance.eventId ? await eventStorage.findById(performance.eventId) : null;
    out.event = event && (event.isPublic || include.includePrivateEvents) ? viewRecord(event) : null;
  }
  return out;
}

async function enrichUpdate(update: AnyRecord, include: AnyRecord = {}): Promise<any> {
  const out = viewRecord(update);
  if (include.mainImage) out.mainImage = await mediaView(update.mainImageId);
  if (include.author) {
    const member = update.authorId ? await memberStorage.findByUserId(update.authorId) : null;
    out.author = member ? await enrichMember(member, include.author.include || {}) : null;
  }
  // NOTE: Update has no categoryIds field (no join to UpdateCategory) in this
  // data model, so this always resolves empty rather than crashing when a page
  // reads update.categories. Needs a schema field/join table — out of scope here.
  if (include.categories) out.categories = [];
  return out;
}

function makeCollection<T extends AnyRecord>(
  listFn: () => Promise<T[]>,
  enrich: (item: T, include?: AnyRecord) => Promise<any>,
  raw?: AnyRecord,
  cacheKey?: string
) {
  const loadFindMany = async (args: AnyRecord = {}) => {
    let items = (await listFn()).filter(item => matchesWhere(item, args.where));
    items = applyOrder(items, args.orderBy);
    if (typeof args.skip === 'number') items = items.slice(args.skip);
    if (typeof args.take === 'number') items = items.slice(0, args.take);
    return Promise.all(items.map(item => enrich(item, args.include || {})));
  };
  const loadFindUnique = async (args: AnyRecord = {}) => {
    const where = args.where || {};
    const items = await listFn();
    const item = items.find(x => matchesWhere(x, where));
    return item ? enrich(item, args.include || {}) : null;
  };
  const cachedFindMany = cacheKey
    ? cachePublicQuery(`${cacheKey}:find-many`, async (serializedArgs) =>
        loadFindMany(JSON.parse(serializedArgs) as AnyRecord)
      )
    : null;
  const cachedFindUnique = cacheKey
    ? cachePublicQuery(`${cacheKey}:find-unique`, async (serializedArgs) =>
        loadFindUnique(JSON.parse(serializedArgs) as AnyRecord)
      )
    : null;

  return {
    async findMany(args: AnyRecord = {}) {
      if (args.publicCache && cachedFindMany) {
        return cachedFindMany(JSON.stringify(args));
      }
      return loadFindMany(args);
    },
    async findUnique(args: AnyRecord = {}) {
      if (args.publicCache && cachedFindUnique) {
        return cachedFindUnique(JSON.stringify(args));
      }
      return loadFindUnique(args);
    },
    async findFirst(args: AnyRecord = {}) {
      const items = await this.findMany({ ...args, take: 1 });
      return items[0] || null;
    },
    async count(args: AnyRecord = {}) {
      return (await listFn()).filter(item => matchesWhere(item, args.where)).length;
    },
    async create(args: AnyRecord = {}) {
      if (!raw?.create) throw new Error('Create operation is not available for this model');
      const created = await raw.create(normalizeWriteData(args.data));
      revalidatePublicSiteContent();
      return enrich(created, args.include || {});
    },
    async update(args: AnyRecord = {}) {
      if (!raw?.update) throw new Error('Update operation is not available for this model');
      // Resolve the target the same flexible way findUnique does (id, slug, or
      // any other unique field via matchesWhere) rather than assuming
      // where.id is the only supported lookup. Previously this only ever
      // read args.where.id — so a call like update({ where: { featureName },
      // ... }) silently resolved to update(undefined, data), which finds
      // nothing, updates nothing, and returns null without ever surfacing an
      // error. The caller still got back a 200 "success" response.
      const where = args.where || {};
      const items = await listFn();
      const target = items.find(x => (where.id ? x.id === where.id : where.slug ? x.slug === where.slug : matchesWhere(x, where)));
      if (!target) throw new Error('Record not found for update');
      const updated = await raw.update(target.id, normalizeWriteData(args.data)) as T;
      revalidatePublicSiteContent();
      return enrich(updated, args.include || {});
    },
    async delete(args: AnyRecord = {}) {
      if (!raw?.delete) throw new Error('Delete operation is not available for this model');
      const where = args.where || {};
      const items = await listFn();
      const target = items.find(x => (where.id ? x.id === where.id : where.slug ? x.slug === where.slug : matchesWhere(x, where)));
      if (!target) throw new Error('Record not found for delete');
      await raw.delete(target.id);
      revalidatePublicSiteContent();
      return { id: target.id };
    },
    async upsert(args: AnyRecord = {}) {
      if (!raw?.findById || !raw?.create || !raw?.update) throw new Error('Upsert operation is not available for this model');
      const existing = args.where?.id ? await raw.findById(args.where.id) : null;
      const item = existing
        ? await raw.update(existing.id, normalizeWriteData(args.update))
        : await raw.create({ ...args.create, ...(args.where?.id ? { id: args.where.id } : {}) });
      revalidatePublicSiteContent();
      return enrich(item, args.include || {});
    },
  };
}

function normalizeWriteData(data: AnyRecord = {}): AnyRecord {
  const out = { ...data };
  for (const key of ['date', 'startDate', 'endDate', 'releaseDate', 'publishDate', 'createdAt', 'updatedAt', 'expires']) {
    if (out[key] instanceof Date) out[key] = out[key].toISOString();
  }
  return out;
}

async function loadGuestbookEntries(args: AnyRecord = {}) {
  let items = (await guestbookStorage.list()).filter(item => matchesWhere(item, args.where));
  items = applyOrder(items, args.orderBy);
  if (typeof args.skip === 'number') items = items.slice(args.skip);
  if (typeof args.take === 'number') items = items.slice(0, args.take);
  return Promise.all(items.map(async (item) => {
    const out = viewRecord(item);
    if (args.publicCache) delete out.email;
    if (args.include?.replies) {
      let replies = (await guestbookStorage.list()).filter(r => r.parentId === item.id && matchesWhere(r, args.include.replies.where || {}));
      replies = applyOrder(replies, args.include.replies.orderBy);
      out.replies = replies.map((reply) => {
        const replyView = viewRecord(reply);
        if (args.publicCache) delete replyView.email;
        return replyView;
      });
    }
    return out;
  }));
}

const cachedGuestbookEntries = cachePublicQuery(
  'guestbook:find-many',
  async (serializedArgs) => loadGuestbookEntries(JSON.parse(serializedArgs) as AnyRecord)
);

async function loadHeroSection(args: AnyRecord = {}) {
  const hero = await heroStorage.get();
  const item = hero || await heroStorage.upsert({});
  const out = viewRecord(item);
  if (args.include?.backgroundImage) out.backgroundImage = await mediaView(item.backgroundImageId);
  return out;
}

const cachedPublicHero = cachePublicQuery(
  'hero:find-first',
  async (serializedArgs) => loadHeroSection(JSON.parse(serializedArgs) as AnyRecord)
);

export const db: any = {
  memberProfile: makeCollection(() => memberStorage.listAll(), enrichMember, memberStorage, 'member-profile'),
  siteSettings: {
    async findFirst() { return viewRecord(await siteSettingsStorage.get()); },
    async upsert(args: AnyRecord = {}) {
      const current = await siteSettingsStorage.get();
      const data = normalizeWriteData(current ? args.update : args.create);
      const settings = await siteSettingsStorage.upsert(data);
      revalidatePublicSiteContent();
      return viewRecord(settings);
    },
  },
  media: makeCollection(() => mediaStorage.list(), async (item) => viewRecord(item), mediaStorage, 'media'),
  storySection: makeCollection(() => storyStorage.list(), async (item, include = {}) => {
    const out = viewRecord(item);
    if (include.timelineEntries || include.entries) {
      const entries = await timelineStorage.list();
      let related = entries.filter(e => e.storyId === item.id && matchesWhere(e, include.timelineEntries?.where || {}));
      related = applyOrder(related, include.timelineEntries?.orderBy);
      out.timelineEntries = await Promise.all(related.map(async (entry) => {
        const e = viewRecord(entry);
        if (include.timelineEntries?.include?.photograph) e.photograph = await mediaView(entry.photographId);
        return e;
      }));
    }
    return out;
  }, storyStorage, 'story-section'),
  song: makeCollection(() => songStorage.list(), enrichSong, songStorage, 'song'),
  album: makeCollection(() => albumStorage.list(), enrichAlbum, albumStorage, 'album'),
  memory: makeCollection(() => memoryStorage.list(), enrichMemory, memoryStorage, 'memory'),
  event: makeCollection(() => eventStorage.list(), enrichEvent, eventStorage, 'event'),
  performance: makeCollection(() => performanceStorage.list(), enrichPerformance, performanceStorage, 'performance'),
  update: makeCollection(() => updateStorage.list(), enrichUpdate, updateStorage, 'update'),
  updateCategory: makeCollection(() => updateCategoryStorage.list(), async (item) => viewRecord(item), updateCategoryStorage, 'update-category'),
  guestbookEntry: {
    async findMany(args: AnyRecord = {}) {
      if (args.publicCache) {
        return cachedGuestbookEntries(JSON.stringify(args));
      }
      return loadGuestbookEntries(args);
    },
    async findUnique(args: AnyRecord = {}) {
      const item = (await guestbookStorage.list()).find(x => args.where?.id ? x.id === args.where.id : false);
      return item ? viewRecord(item) : null;
    },
    async findFirst(args: AnyRecord = {}) {
      const rows = await this.findMany({ ...args, take: 1 });
      return rows[0] || null;
    },
    async count(args: AnyRecord = {}) {
      return (await guestbookStorage.list()).filter(item => matchesWhere(item, args.where)).length;
    },
    async create(args: AnyRecord = {}) {
      const entry = await guestbookStorage.create(normalizeWriteData(args.data) as any);
      revalidatePublicSiteContent();
      return viewRecord(entry);
    },
    async update(args: AnyRecord = {}) {
      const entry = await guestbookStorage.update(args.where?.id, normalizeWriteData(args.data));
      revalidatePublicSiteContent();
      return viewRecord(entry);
    },
    async delete(args: AnyRecord = {}) {
      await guestbookStorage.delete(args.where?.id);
      revalidatePublicSiteContent();
      return { id: args.where?.id };
    },
  },
  user: makeCollection(() => userStorage.list(), async (item) => viewRecord(item), userStorage),
  featureToggle: makeCollection(
    () => featureToggleStorage.list(),
    async (item) => viewRecord(item),
    featureToggleStorage
  ),
  activityLog: makeCollection(() => activityLogStorage.list(), async (item) => viewRecord(item), activityLogStorage),
  navigation: {
    ...makeCollection(
      () => navigationStorage.list(),
      async (item, include = {}) => {
        const out = viewRecord(item);
        if (include.items) {
          const allItems = await navigationItemStorage.list();
          const where = include.items.where || {};
          let items = allItems.filter((navigationItem) =>
            navigationItem.navigationId === item.id &&
            Object.entries(where).every(([key, value]) =>
              key === 'parentId' && value === null
                ? !navigationItem.parentId
                : matchesWhere(navigationItem, { [key]: value })
            )
          );
          items = applyOrder(items, include.items.orderBy);
          out.items = await Promise.all(items.map(async (navigationItem) => {
            const itemView = viewRecord(navigationItem);
            if (include.items.include?.children) {
              let children = allItems.filter((child) =>
                child.parentId === navigationItem.id &&
                matchesWhere(child, include.items.include.children.where || {})
              );
              children = applyOrder(children, include.items.include.children.orderBy);
              itemView.children = children.map(viewRecord);
            }
            if (include.items.include?.featureToggle) {
              const featureToggle = navigationItem.featureToggleId
                ? await featureToggleStorage.findById(navigationItem.featureToggleId)
                : null;
              itemView.featureToggle = featureToggle ? viewRecord(featureToggle) : null;
            }
            return itemView;
          }));
        }
        return out;
      },
      navigationStorage,
      'navigation'
    ),
  },
  navigationItem: makeCollection(
    () => navigationItemStorage.list(),
    async (item) => viewRecord(item),
    navigationItemStorage,
    'navigation-item'
  ),
  heroSection: {
    async findFirst(args: AnyRecord = {}) {
      if (args.publicCache) return cachedPublicHero(JSON.stringify(args));
      return loadHeroSection(args);
    },
    async upsert(args: AnyRecord = {}) {
      const data = args.update || args.create || {};
      const item = await heroStorage.upsert(normalizeWriteData(data));
      revalidatePublicSiteContent();
      const out = viewRecord(item);
      if (args.include?.backgroundImage) out.backgroundImage = await mediaView(item.backgroundImageId);
      return out;
    },
  },
};

export default db;
