'use client';

import { useState, useEffect } from 'react';

/** Client-side fallback for feature-dependent UI; errors hide the feature. */
export function useFeatureToggle(featureName: string): boolean {
  const [isEnabled, setIsEnabled] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    let cancelled = false;
    async function fetchFeatureStatus() {
      try {
        const res = await fetch(`/api/settings/features/${encodeURIComponent(featureName)}`);
        if (cancelled) return;
        if (res.status === 404) {
          setIsEnabled(false);
        } else if (res.ok) {
          const data = await res.json();
          setIsEnabled(data?.data?.status === 'ENABLED');
        } else setIsEnabled(false);
      } catch (error) {
        console.error('Error fetching feature toggle:', error);
        if (!cancelled) setIsEnabled(false);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchFeatureStatus();
    return () => {
      cancelled = true;
    };
  }, [featureName]);

  return isLoading ? false : isEnabled;
}

export function useFeatureToggles(featureNames: string[]): Record<string, boolean> {
  const [features, setFeatures] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const key = featureNames.join(',');

  useEffect(() => {
    let cancelled = false;
    async function fetchFeatures() {
      try {
        const results = await Promise.all(
          featureNames.map(async (name) => {
            try {
              const res = await fetch(`/api/settings/features/${encodeURIComponent(name)}`);
              if (res.status === 404) return { name, enabled: false };
              if (!res.ok) return { name, enabled: false };
              const data = await res.json();
              return { name, enabled: data?.data?.status === 'ENABLED' };
            } catch (error) {
              console.error(`Error fetching feature toggle '${name}':`, error);
              return { name, enabled: false };
            }
          })
        );
        if (cancelled) return;
        setFeatures(
          results.reduce((acc, { name, enabled }) => {
            acc[name] = enabled;
            return acc;
          }, {} as Record<string, boolean>)
        );
      } catch (error) {
        console.error('Error fetching feature toggles:', error);
        if (!cancelled) setFeatures(featureNames.reduce((acc, name) => ({ ...acc, [name]: false }), {}));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchFeatures();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return isLoading
    ? featureNames.reduce((acc, name) => ({ ...acc, [name]: false }), {})
    : features;
}
