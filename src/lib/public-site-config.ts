import { DEFAULT_FEATURE_TOGGLES } from '@/lib/constants';
import { featureToggleStorage, seoMetadataStorage, siteSettingsStorage } from '@/lib/storage';
import type { SiteSettings } from '@/lib/storage';
import { cachePublicSiteData } from '@/lib/public-content-cache';

export type PublicBrandSettings = Pick<SiteSettings, 'siteName' | 'siteTagline' | 'siteDescription' | 'logoUrl'>;

const loadPublicSiteConfig = async () => {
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
    if (!seenToggles.has(toggle.featureName)) {
      featureFlags[toggle.featureName] = toggle.status === 'ENABLED';
      seenToggles.add(toggle.featureName);
    }
  }

  if (!seenToggles.has('band_booking')) {
    const legacyBookingToggle = storedToggles.find((toggle) => toggle.featureName === 'event_booking');
    if (legacyBookingToggle) {
      featureFlags.band_booking = legacyBookingToggle.status === 'ENABLED';
    }
  }

  return { featureFlags, siteSettings, seoSettings };
};

export async function getPublicSiteConfig() {
  return cachePublicSiteData('site-config', loadPublicSiteConfig);
}

export async function isPublicFeatureEnabled(featureName: string) {
  const { featureFlags } = await getPublicSiteConfig();
  return featureFlags[featureName] ?? true;
}
