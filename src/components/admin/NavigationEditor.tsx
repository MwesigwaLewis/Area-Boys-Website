'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Plus, Save, Trash2 } from 'lucide-react';
import { DEFAULT_NAVIGATION_ITEMS, NAVIGATION_NAMES } from '@/lib/constants';
import { Button, Card, Checkbox, Input, Label, LoadingIndicator } from '@/components/ui';
import { z } from 'zod';

const navigationDataSchema = z.array(z.object({
  id: z.string(),
  name: z.string(),
  label: z.string(),
  isActive: z.boolean(),
  orderIndex: z.number(),
  items: z.array(z.object({
    id: z.string(),
    navigationId: z.string(),
    label: z.string(),
    path: z.string(),
    isExternal: z.boolean(),
    isActive: z.boolean(),
    orderIndex: z.number(),
    parentId: z.string().nullable().optional(),
  }).passthrough()),
}).passthrough());

type NavigationData = z.infer<typeof navigationDataSchema>[number];
type NavigationItemData = NavigationData['items'][number];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

async function requestJson(
  url: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  body?: Record<string, unknown>
): Promise<unknown> {
  const response = await fetch(url, {
    method,
    ...(body ? {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    } : {}),
  });
  const payload: unknown = await response.json();
  const result = asRecord(payload);
  if (!response.ok || result?.success !== true) {
    throw new Error(typeof result?.error === 'string' ? result.error : 'The request failed.');
  }
  return result.data;
}

export function NavigationEditor() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [menus, setMenus] = useState<NavigationData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreatingDefaults, setIsCreatingDefaults] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadMenus = useCallback(async () => {
    const response = await fetch('/api/navigation', { cache: 'no-store' });
    const payload: unknown = await response.json();
    const result = asRecord(payload);
    if (!response.ok || result?.success !== true) {
      throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to load navigation.');
    }

    const parsed = navigationDataSchema.safeParse(result.data);
    if (!parsed.success) throw new Error('Navigation data returned by the server is invalid.');
    setMenus(parsed.data);
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/admin/login');
      return;
    }
    if (status !== 'authenticated') return;
    if (session?.user?.role !== 'ADMIN') {
      router.replace('/member/dashboard');
      return;
    }

    let active = true;
    setIsLoading(true);
    loadMenus()
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [loadMenus, router, session?.user?.role, status]);

  const refresh = async () => {
    await loadMenus();
    setError(null);
    setNotice('Navigation saved.');
  };

  const createDefaultMenus = async () => {
    setIsCreatingDefaults(true);
    setError(null);
    setNotice(null);
    try {
      const defaults = [
        { name: NAVIGATION_NAMES.MAIN, label: 'Main navigation' },
        { name: NAVIGATION_NAMES.FOOTER, label: 'Footer navigation' },
      ];
      for (let index = 0; index < defaults.length; index += 1) {
        const definition = defaults[index];
        if (menus.some((menu) => menu.name === definition.name)) continue;

        const created = asRecord(await requestJson('/api/navigation', 'POST', {
          ...definition,
          isActive: true,
          orderIndex: index,
        }));
        const navigationId = typeof created?.id === 'string' ? created.id : '';
        if (!navigationId) throw new Error(`The ${definition.label} menu was created without an ID.`);

        for (const item of DEFAULT_NAVIGATION_ITEMS) {
          await requestJson(`/api/navigation/${encodeURIComponent(navigationId)}/items`, 'POST', {
            ...item,
            isActive: true,
            isExternal: false,
          });
        }
      }
      await loadMenus();
      setNotice('Default main and footer menus created.');
    } catch (createError) {
      setError(errorMessage(createError));
      await loadMenus().catch((loadError: unknown) => setError(errorMessage(loadError)));
    } finally {
      setIsCreatingDefaults(false);
    }
  };

  if (status === 'loading' || isLoading) {
    return <div className="p-8"><LoadingIndicator message="Loading navigation editor..." /></div>;
  }

  const hasBothMenus = [NAVIGATION_NAMES.MAIN, NAVIGATION_NAMES.FOOTER]
    .every((name) => menus.some((menu) => menu.name === name));

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="hand text-ballpoint text-xl mb-1">set the route</p>
            <h1 className="text-3xl md:text-4xl font-display text-ink">Navigation editor</h1>
            <p className="text-ink/55 mt-2">Manage the links shown in the site main menu and footer.</p>
          </div>
          {!hasBothMenus && (
            <Button type="button" onClick={createDefaultMenus} disabled={isCreatingDefaults}>
              <Plus className="w-4 h-4 mr-2" />
              {isCreatingDefaults ? 'Creating menus...' : 'Create missing default menus'}
            </Button>
          )}
        </div>

        {error && <p role="alert" className="mb-5 p-3 border border-stamp/30 bg-stamp/5 text-stamp text-sm">{error}</p>}
        {notice && <p role="status" className="mb-5 text-uniform text-sm">{notice}</p>}

        {menus.length === 0 ? (
          <Card variant="default" className="p-8 text-center">
            <h2 className="text-xl text-ink mb-2">No navigation menus yet</h2>
            <p className="text-ink/55 mb-5">Create the default menus to start editing site links.</p>
            <Button type="button" onClick={createDefaultMenus} disabled={isCreatingDefaults}>
              <Plus className="w-4 h-4 mr-2" /> Create default menus
            </Button>
          </Card>
        ) : (
          <div className="space-y-8">
            {menus.map((menu) => (
              <NavigationMenuEditor key={menu.id} menu={menu} onChanged={refresh} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function NavigationMenuEditor({
  menu,
  onChanged,
}: {
  menu: NavigationData;
  onChanged: () => Promise<void>;
}) {
  const [label, setLabel] = useState(menu.label);
  const [isActive, setIsActive] = useState(menu.isActive);
  const [orderIndex, setOrderIndex] = useState(menu.orderIndex);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showNewItem, setShowNewItem] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLabel(menu.label);
    setIsActive(menu.isActive);
    setOrderIndex(menu.orderIndex);
  }, [menu]);

  const saveMenu = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      await requestJson(`/api/navigation/${encodeURIComponent(menu.id)}`, 'PATCH', {
        label,
        isActive,
        orderIndex,
      });
      await onChanged();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteMenu = async () => {
    if (!window.confirm(`Delete "${menu.label}" and all its links? If it's a default menu, the site will use its fallback links.`)) return;
    setIsDeleting(true);
    setError(null);
    try {
      await requestJson(`/api/navigation/${encodeURIComponent(menu.id)}`, 'DELETE');
      await onChanged();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  const items = [...menu.items].sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <Card variant="default" className="p-5 md:p-7">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl font-display text-ink">{menu.label}</h2>
          <p className="font-mono text-xs text-ink/45 mt-1">Menu key: {menu.name}</p>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink shrink-0">
          <Checkbox checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          Published
        </label>
      </div>

      {error && <p role="alert" className="mb-4 text-stamp text-sm">{error}</p>}

      <form onSubmit={saveMenu} className="grid gap-4 md:grid-cols-[1fr_150px_auto] md:items-end">
        <div className="space-y-2">
          <Label htmlFor={`navigation-label-${menu.id}`}>Menu label</Label>
          <Input id={`navigation-label-${menu.id}`} value={label} maxLength={100} required onChange={(event) => setLabel(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`navigation-order-${menu.id}`}>Display order</Label>
          <Input
            id={`navigation-order-${menu.id}`}
            type="number"
            min={0}
            step={1}
            value={orderIndex}
            onChange={(event) => setOrderIndex(Math.max(0, Number(event.target.value) || 0))}
          />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={isSaving || isDeleting}>
            <Save className="w-4 h-4 mr-2" /> {isSaving ? 'Saving...' : 'Save menu'}
          </Button>
          <Button type="button" variant="glass" onClick={deleteMenu} disabled={isSaving || isDeleting} aria-label={`Delete ${menu.label}`}>
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </form>

      <div className="border-t border-ink/15 mt-8 pt-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-lg font-display text-ink">Links</h3>
            <p className="text-xs text-ink/45 mt-1">{items.length} links</p>
          </div>
          {!showNewItem && (
            <Button type="button" variant="glass" size="sm" onClick={() => setShowNewItem(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add link
            </Button>
          )}
        </div>

        {showNewItem && (
          <NavigationItemEditor
            navigationId={menu.id}
            topLevelItems={items.filter((item) => !item.parentId)}
            nextOrder={items.length + 1}
            onSaved={async () => {
              await onChanged();
              setShowNewItem(false);
            }}
            onCancel={() => setShowNewItem(false)}
          />
        )}

        <div className="space-y-4">
          {items.map((item) => (
            <NavigationItemEditor
              key={item.id}
              navigationId={menu.id}
              item={item}
              topLevelItems={items.filter((candidate) => !candidate.parentId && candidate.id !== item.id)}
              onSaved={onChanged}
            />
          ))}
          {items.length === 0 && !showNewItem && (
            <p className="text-sm text-ink/50 py-3">No links in this menu yet.</p>
          )}
        </div>
      </div>
    </Card>
  );
}

function NavigationItemEditor({
  navigationId,
  item,
  topLevelItems,
  nextOrder = 0,
  onSaved,
  onCancel,
}: {
  navigationId: string;
  item?: NavigationItemData;
  topLevelItems: NavigationItemData[];
  nextOrder?: number;
  onSaved: () => Promise<void>;
  onCancel?: () => void;
}) {
  const [label, setLabel] = useState(item?.label || '');
  const [path, setPath] = useState(item?.path || '');
  const [isExternal, setIsExternal] = useState(item?.isExternal ?? false);
  const [isActive, setIsActive] = useState(item?.isActive ?? true);
  const [orderIndex, setOrderIndex] = useState(item?.orderIndex ?? nextOrder);
  const [parentId, setParentId] = useState(item?.parentId || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLabel(item?.label || '');
    setPath(item?.path || '');
    setIsExternal(item?.isExternal ?? false);
    setIsActive(item?.isActive ?? true);
    setOrderIndex(item?.orderIndex ?? nextOrder);
    setParentId(item?.parentId || '');
  }, [item, nextOrder]);

  const saveItem = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      const payload = { label, path, isExternal, isActive, orderIndex, parentId: parentId || null };
      if (item) {
        await requestJson(`/api/navigation/items/${encodeURIComponent(item.id)}`, 'PATCH', payload);
      } else {
        await requestJson(`/api/navigation/${encodeURIComponent(navigationId)}/items`, 'POST', payload);
      }
      await onSaved();
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  };

  const deleteItem = async () => {
    if (!item || !window.confirm(`Delete the "${item.label}" navigation link?`)) return;
    setIsDeleting(true);
    setError(null);
    try {
      await requestJson(`/api/navigation/items/${encodeURIComponent(item.id)}`, 'DELETE');
      await onSaved();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <form onSubmit={saveItem} className="border border-ink/15 bg-paper/50 p-4 md:p-5 space-y-4">
      {error && <p role="alert" className="text-stamp text-sm">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-[1fr_1fr_190px_130px]">
        <div className="space-y-2">
          <Label htmlFor={`navigation-item-label-${item?.id || navigationId}`}>Link label</Label>
          <Input
            id={`navigation-item-label-${item?.id || navigationId}`}
            value={label}
            maxLength={100}
            required
            onChange={(event) => setLabel(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`navigation-item-path-${item?.id || navigationId}`}>Path or URL</Label>
          <Input
            id={`navigation-item-path-${item?.id || navigationId}`}
            value={path}
            maxLength={500}
            required
            placeholder={isExternal ? 'https://example.com' : '/story'}
            onChange={(event) => setPath(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`navigation-item-order-${item?.id || navigationId}`}>Display order</Label>
          <Input
            id={`navigation-item-order-${item?.id || navigationId}`}
            type="number"
            min={0}
            step={1}
            value={orderIndex}
            onChange={(event) => setOrderIndex(Math.max(0, Number(event.target.value) || 0))}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor={`navigation-item-parent-${item?.id || navigationId}`}>Parent link</Label>
          <select
            id={`navigation-item-parent-${item?.id || navigationId}`}
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
            className="flex h-10 w-full border border-ink/25 bg-paper-white px-3 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-stamp"
          >
            <option value="">Top-level link</option>
            {topLevelItems.map((parent) => (
              <option key={parent.id} value={parent.id}>{parent.label}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <label className="flex items-center gap-2 text-sm text-ink">
          <Checkbox checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
          Visible
        </label>
        <label className="flex items-center gap-2 text-sm text-ink">
          <Checkbox checked={isExternal} onChange={(event) => setIsExternal(event.target.checked)} />
          External link (opens in a new tab)
        </label>
        <div className="flex gap-2 md:ml-auto">
          <Button type="submit" size="sm" disabled={isSaving || isDeleting}>
            <Save className="w-4 h-4 mr-2" /> {isSaving ? 'Saving...' : item ? 'Save link' : 'Create link'}
          </Button>
          {onCancel && (
            <Button type="button" size="sm" variant="glass" onClick={onCancel} disabled={isSaving}>
              Cancel
            </Button>
          )}
          {item && (
            <Button type="button" size="sm" variant="glass" onClick={deleteItem} disabled={isSaving || isDeleting} aria-label={`Delete ${item.label}`}>
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
