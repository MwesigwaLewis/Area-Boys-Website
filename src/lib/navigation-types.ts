import type { Navigation, NavigationItem } from '@/lib/storage';

export type NavigationWithItems = Navigation & {
  items: Array<NavigationItem & { children: NavigationItem[] }>;
};
