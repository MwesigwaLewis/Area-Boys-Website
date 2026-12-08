const PUBLIC_FEATURE_BY_PATH: Record<string, string> = {
  '/': 'homepage',
  '/story': 'story',
  '/band': 'band',
  '/music': 'music',
  '/memories': 'memories',
  '/events': 'events',
  '/performances': 'performances',
  '/updates': 'updates',
  '/contact': 'contact',
};

export function getNavigationFeature(path: string): string | undefined {
  return PUBLIC_FEATURE_BY_PATH[path];
}
