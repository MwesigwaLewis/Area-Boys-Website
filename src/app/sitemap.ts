import type { MetadataRoute } from 'next';
import db from '@/lib/db-helpers';
import { getPublicSiteConfig } from '@/lib/public-site-config';
import { SITE_CONFIG } from '@/lib/constants';

export const dynamic = 'force-dynamic';

interface SitemapRecord {
  slug: string;
  updatedAt?: string;
}

function getLastModified(updatedAt?: string): Date | undefined {
  if (!updatedAt) return undefined;
  const date = new Date(updatedAt);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function getPageEntry(
  path: string,
  priority: number,
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>
): MetadataRoute.Sitemap[number] {
  return {
    url: new URL(path, SITE_CONFIG.url).toString(),
    priority,
    changeFrequency,
  };
}

function getContentEntries(
  path: string,
  records: SitemapRecord[],
  priority: number
): MetadataRoute.Sitemap {
  return records
    .filter((record) => typeof record.slug === 'string' && record.slug.length > 0)
    .map((record) => {
      const lastModified = getLastModified(record.updatedAt);
      return {
        url: new URL(`${path}/${encodeURIComponent(record.slug)}`, SITE_CONFIG.url).toString(),
        priority,
        changeFrequency: 'monthly',
        ...(lastModified ? { lastModified } : {}),
      };
    });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { featureFlags, seoSettings } = await getPublicSiteConfig();
  if (seoSettings?.isIndexable === false) return [];

  const [members, songs, albums, memories, events, updates] = await Promise.all([
    featureFlags.band && featureFlags.member_profiles
      ? db.memberProfile.findMany({
          publicCache: true,
          where: { isPublic: true, status: 'ACTIVE' },
          select: { slug: true, updatedAt: true },
        })
      : Promise.resolve([]),
    featureFlags.music
      ? db.song.findMany({
          publicCache: true,
          where: { isPublic: true },
          select: { slug: true, updatedAt: true },
        })
      : Promise.resolve([]),
    featureFlags.music
      ? db.album.findMany({
          publicCache: true,
          where: { isPublic: true },
          select: { slug: true, updatedAt: true },
        })
      : Promise.resolve([]),
    featureFlags.memories
      ? db.memory.findMany({
          publicCache: true,
          where: { isPublic: true },
          select: { slug: true, updatedAt: true },
        })
      : Promise.resolve([]),
    featureFlags.events
      ? db.event.findMany({
          publicCache: true,
          where: { isPublic: true },
          select: { slug: true, updatedAt: true },
        })
      : Promise.resolve([]),
    featureFlags.updates
      ? db.update.findMany({
          publicCache: true,
          where: { isPublic: true },
          select: { slug: true, updatedAt: true },
        })
      : Promise.resolve([]),
  ]);

  const pages: MetadataRoute.Sitemap = [];
  if (featureFlags.homepage) pages.push(getPageEntry('/', 1, 'weekly'));
  if (featureFlags.band && featureFlags.member_profiles) pages.push(getPageEntry('/band', 0.8, 'weekly'));
  if (featureFlags.story) pages.push(getPageEntry('/story', 0.6, 'monthly'));
  if (featureFlags.music) pages.push(getPageEntry('/music', 0.8, 'weekly'));
  if (featureFlags.memories) pages.push(getPageEntry('/memories', 0.7, 'weekly'));
  if (featureFlags.events) pages.push(getPageEntry('/events', 0.7, 'weekly'));
  if (featureFlags.performances) pages.push(getPageEntry('/performances', 0.7, 'weekly'));
  if (featureFlags.updates) pages.push(getPageEntry('/updates', 0.7, 'weekly'));
  if (featureFlags.contact) pages.push(getPageEntry('/contact', 0.5, 'yearly'));

  return [
    ...pages,
    ...(featureFlags.band && featureFlags.member_profiles
      ? getContentEntries('/band', members, 0.6)
      : []),
    ...(featureFlags.music
      ? [
          ...getContentEntries('/music', songs, 0.6),
          ...getContentEntries('/music/album', albums, 0.6),
        ]
      : []),
    ...(featureFlags.memories ? getContentEntries('/memories', memories, 0.5) : []),
    ...(featureFlags.events ? getContentEntries('/events', events, 0.6) : []),
    ...(featureFlags.updates ? getContentEntries('/updates', updates, 0.6) : []),
  ];
}
