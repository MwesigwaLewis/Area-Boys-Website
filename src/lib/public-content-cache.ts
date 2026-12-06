import { revalidateTag, unstable_cache } from 'next/cache';

export const PUBLIC_SITE_CONTENT_TAG = 'public-site-content';

export function cachePublicSiteData<T>(
  key: string,
  load: () => Promise<T>
): Promise<T> {
  return unstable_cache(load, ['public-site-content', key], {
    tags: [PUBLIC_SITE_CONTENT_TAG],
  })();
}

export function cachePublicQuery<T>(
  key: string,
  load: (serializedArgs: string) => Promise<T>
) {
  return unstable_cache(load, ['public-site-query', key], {
    tags: [PUBLIC_SITE_CONTENT_TAG],
  });
}

export function revalidatePublicSiteContent() {
  revalidateTag(PUBLIC_SITE_CONTENT_TAG);
}
