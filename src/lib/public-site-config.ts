import { cache } from 'react';
import { DEFAULT_FEATURE_TOGGLES } from '@/lib/constants';
import { featureToggleStorage, seoMetadataStorage, siteSettingsStorage } from '@/lib/storage';
import type { SiteSettings } from '@/lib/storage';

export type PublicBrandSettings = Pick<SiteSettings, 'siteName' | 'siteTagline' | 'siteDescription' | 'logoUrl'>;

const getPublicSiteConfigCached = cache(async () => {
  const [storedToggles, siteSettings, seoSettings] = await Promise.all([
    featureToggleStorage.list(),
    siteSettingsStorage.get(),
    seoMetadataStorage.findByIndex('pageId', 'default'),
  ]);

  const featureFlags = Object.fromEntries(
    DEFAULT_FEATURE_TOGGLES.map(({ featureName }) => [featureName, true])
  ) as Record<string, boolean>;
  const seenToggles = new Set<string>();

  for (const toggle of storedToggles) {
    if (Object.prototype.hasOwnProperty.call(featureFlags, toggle.featureName) && !seenToggles.has(toggle.featureName)) {
      featureFlags[toggle.featureName] = toggle.status === 'ENABLED';
      seenToggles.add(toggle.featureName);
    }
  }

  return { featureFlags, siteSettings, seoSettings };
});

export async function getPublicSiteConfig() {
  return getPublicSiteConfigCached();
}

export async function isPublicFeatureEnabled(featureName: string) {
  const { featureFlags } = await getPublicSiteConfig();
  return featureFlags[featureName] ?? true;
}
