import { revalidateTag, unstable_cache } from 'next/cache';

export const PUBLIC_SITE_CONTENT_TAG = 'public-site-content';
const PUBLIC_CONTENT_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;

export function cachePublicSiteData<T>(
  key: string,
  load: () => Promise<T>
): Promise<T> {
  return unstable_cache(load, ['public-site-content', key], {
    tags: [PUBLIC_SITE_CONTENT_TAG],
    revalidate: PUBLIC_CONTENT_CACHE_TTL_SECONDS,
  })();
}

export function cachePublicQuery<T>(
  key: string,
  load: (serializedArgs: string) => Promise<T>
) {
  return unstable_cache(load, ['public-site-query', key], {
    tags: [PUBLIC_SITE_CONTENT_TAG],
    revalidate: PUBLIC_CONTENT_CACHE_TTL_SECONDS,
  });
}

export function revalidatePublicSiteContent() {
  revalidateTag(PUBLIC_SITE_CONTENT_TAG);
}
