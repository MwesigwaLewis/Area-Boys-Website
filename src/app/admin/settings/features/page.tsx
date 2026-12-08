'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, Search, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, LoadingScreen, Select, SelectItem, Switch } from '@/components/ui';
import { DEFAULT_FEATURE_TOGGLES } from '@/lib/constants';

const featureSchema = z.object({
  id: z.string(),
  featureName: z.string(),
  displayName: z.string(),
  description: z.string().optional(),
  category: z.string(),
  status: z.enum(['ENABLED', 'DISABLED', 'HIDDEN']),
  orderIndex: z.number(),
});

const featureListSchema = z.array(featureSchema);
const featureStatusSchema = z.enum(['ENABLED', 'DISABLED', 'HIDDEN']);
type Feature = z.infer<typeof featureSchema>;
type FeatureStatus = Feature['status'];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

function statusDescription(status: FeatureStatus): string {
  switch (status) {
    case 'ENABLED':
      return 'Visitors can access this feature.';
    case 'DISABLED':
      return 'Unavailable to visitors. Its content remains in admin.';
    case 'HIDDEN':
      return 'Unavailable to visitors. This currently works the same as Disabled.';
  }
}

function formatCategory(category: string): string {
  return category
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function AdminFeatureTogglesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [features, setFeatures] = useState<Feature[]>([]);
  const [categories, setCategories] = useState<string[]>(['all']);
  const [isLoading, setIsLoading] = useState(true);
  const [updatingFeature, setUpdatingFeature] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const fetchFeatures = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/settings/features', { cache: 'no-store' });
      const payload: unknown = await response.json();
      const result = asRecord(payload);
      if (!response.ok || result?.success !== true) {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to load features.');
      }

      const parsed = featureListSchema.safeParse(result.data);
      if (!parsed.success) throw new Error('Feature data returned by the server is invalid.');
      setFeatures(parsed.data);
      setCategories(['all', ...new Set(parsed.data.map((feature) => feature.category).sort((a, b) => a.localeCompare(b)))]);
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.replace('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      void fetchFeatures();
    }
  }, [fetchFeatures, router, session?.user?.role, status]);

  const handleStatusChange = async (featureName: string, newStatus: FeatureStatus) => {
    setUpdatingFeature(featureName);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/settings/features/${encodeURIComponent(featureName)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      const payload: unknown = await response.json();
      const result = asRecord(payload);
      if (!response.ok || result?.success !== true) {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to update feature status.');
      }

      setFeatures((current) => current.map((feature) =>
        feature.featureName === featureName ? { ...feature, status: newStatus } : feature
      ));
      setSuccess(`${featureName} is now ${newStatus.toLowerCase()}.`);
    } catch (updateError) {
      setError(getErrorMessage(updateError));
    } finally {
      setUpdatingFeature(null);
    }
  };

  const handleDeleteFeature = async (featureName: string) => {
    if (!window.confirm(`Delete the "${featureName}" feature toggle? This can't be undone.`)) return;
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/settings/features/${encodeURIComponent(featureName)}`, { method: 'DELETE' });
      const payload: unknown = await response.json();
      const result = asRecord(payload);
      if (!response.ok || result?.success !== true) {
        throw new Error(typeof result?.error === 'string' ? result.error : 'Failed to delete feature.');
      }

      setFeatures((current) => {
        const index = current.findIndex((feature) => feature.featureName === featureName);
        return index === -1 ? current : [...current.slice(0, index), ...current.slice(index + 1)];
      });
      setSuccess(`Feature '${featureName}' deleted.`);
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  };

  const filteredFeatures = features.filter((feature) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = feature.featureName.toLowerCase().includes(query) ||
      feature.displayName.toLowerCase().includes(query) ||
      (feature.description || '').toLowerCase().includes(query);
    return matchesSearch && (categoryFilter === 'all' || feature.category === categoryFilter);
  });
  const groupedFeatures = filteredFeatures.reduce<Record<string, Feature[]>>((groups, feature) => {
    (groups[feature.category] ||= []).push(feature);
    return groups;
  }, {});
  const enabledCount = features.filter((feature) => feature.status === 'ENABLED').length;
  const disabledCount = features.filter((feature) => feature.status === 'DISABLED').length;
  const hiddenCount = features.filter((feature) => feature.status === 'HIDDEN').length;

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading Features..." />;
  }
  if (!session?.user || session.user.role !== 'ADMIN') return null;

  return (
    <div className="py-10 px-4 md:px-8">
      <div className="container mx-auto px-4">
        <Button variant="glass" size="sm" asChild className="mb-8">
          <Link href="/admin/settings">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Settings
          </Link>
        </Button>

        <div className="mb-8">
          <div>
            <h1 className="text-3xl font-bold text-ink mb-2">Feature Toggles</h1>
            <p className="max-w-2xl text-ink/55">
              Manage which parts of the site visitors can access. Changes save immediately.
              Disabled and Hidden currently have the same effect: both block public access.
            </p>
          </div>
        </div>

        <div className="mb-8 grid gap-3 sm:grid-cols-3">
          <Card variant="glass" className="p-4">
            <p className="text-xs uppercase tracking-wider text-ink/50">Enabled</p>
            <p className="mt-1 text-2xl font-semibold text-uniform">{enabledCount}</p>
          </Card>
          <Card variant="glass" className="p-4">
            <p className="text-xs uppercase tracking-wider text-ink/50">Disabled</p>
            <p className="mt-1 text-2xl font-semibold text-stamp">{disabledCount}</p>
          </Card>
          <Card variant="glass" className="p-4">
            <p className="text-xs uppercase tracking-wider text-ink/50">Hidden</p>
            <p className="mt-1 text-2xl font-semibold text-ballpoint">{hiddenCount}</p>
          </Card>
        </div>

        <Card variant="glass" className="mb-8 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/55" />
              <Input
                type="text"
                placeholder="Search by name, key, or description..."
                aria-label="Search features"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category">
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category === 'all' ? 'All Categories' : category}
                </SelectItem>
              ))}
            </Select>
          </div>
        </Card>

        {error && (
          <div role="alert" className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg mb-6 flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-destructive shrink-0" />
            <p className="text-destructive text-sm">{error}</p>
          </div>
        )}
        {success && <p role="status" className="mb-6 text-uniform text-sm">{success}</p>}

        <p className="mb-4 text-sm text-ink/55">
          Showing {filteredFeatures.length} of {features.length} features
        </p>

        <div className="space-y-8">
          {Object.entries(groupedFeatures).map(([category, categoryFeatures]) => (
            <section key={category} aria-labelledby={`category-${category}`}>
              <div className="mb-3 flex items-center justify-between border-b border-ink/15 pb-2">
                <h2 id={`category-${category}`} className="font-display text-xl text-ink">
                  {formatCategory(category)}
                </h2>
                <span className="text-xs text-ink/45">{categoryFeatures.length}</span>
              </div>
              <div className="space-y-3">
                {categoryFeatures.map((feature) => (
                  <FeatureCard
                    key={feature.id}
                    feature={feature}
                    isBuiltIn={DEFAULT_FEATURE_TOGGLES.some((defaultFeature) => defaultFeature.featureName === feature.featureName)}
                    isUpdating={updatingFeature === feature.featureName}
                    onStatusChange={(newStatus) => handleStatusChange(feature.featureName, newStatus)}
                    onDelete={() => handleDeleteFeature(feature.featureName)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>

        {filteredFeatures.length === 0 && (
          <Card variant="glass" className="p-8 text-center mt-4">
            <p className="text-ink/55">
              {features.length === 0 ? 'No feature toggles are configured.' : 'No features match your search or category filter.'}
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

function FeatureCard({
  feature,
  isBuiltIn,
  isUpdating,
  onStatusChange,
  onDelete,
}: {
  feature: Feature;
  isBuiltIn: boolean;
  isUpdating: boolean;
  onStatusChange: (status: FeatureStatus) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const statusLabel = feature.status === 'ENABLED' ? 'Available to visitors' : 'Unavailable to visitors';
  const statusColor = feature.status === 'ENABLED' ? 'text-uniform' : 'text-stamp';
  const useAccessSwitch = feature.featureName === 'events' || feature.featureName === 'performances';

  return (
    <Card variant="glass" className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-ink">{feature.displayName}</h3>
          <Badge variant="subtle" className={statusColor}>{statusLabel}</Badge>
        </div>
        {feature.description && <p className="mt-1 text-sm text-ink/55">{feature.description}</p>}
        <p className="mt-1 font-mono text-xs text-ink/35">{feature.featureName}</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {useAccessSwitch ? (
          <div className="flex items-center gap-3">
            <div>
              <label htmlFor={`feature-status-${feature.id}`} className="block text-xs font-medium text-ink/65">
                Visitor access
              </label>
              <p id={`feature-status-description-${feature.id}`} className="mt-1 text-[11px] text-ink/45">
                {isUpdating ? 'Saving status...' : statusDescription(feature.status)}
              </p>
            </div>
            <Switch
              id={`feature-status-${feature.id}`}
              checked={feature.status === 'ENABLED'}
              disabled={isUpdating}
              onCheckedChange={(enabled) => {
                void onStatusChange(enabled ? 'ENABLED' : 'DISABLED');
              }}
              aria-label={`${feature.displayName} visitor access`}
            />
          </div>
        ) : (
          <div className="w-full sm:w-64">
            <label htmlFor={`feature-status-${feature.id}`} className="mb-1 block text-xs font-medium text-ink/65">
              Visitor access
            </label>
            <Select
              id={`feature-status-${feature.id}`}
              value={feature.status}
              disabled={isUpdating}
              onChange={(event) => {
                const status = featureStatusSchema.safeParse(event.target.value);
                if (status.success) void onStatusChange(status.data);
              }}
              aria-describedby={`feature-status-description-${feature.id}`}
            >
              <SelectItem value="ENABLED">Enabled — available</SelectItem>
              <SelectItem value="DISABLED">Disabled — blocked</SelectItem>
              <SelectItem value="HIDDEN">Hidden — blocked</SelectItem>
            </Select>
            <p id={`feature-status-description-${feature.id}`} className="mt-1 text-[11px] text-ink/45">
              {isUpdating ? 'Saving status...' : statusDescription(feature.status)}
            </p>
          </div>
        )}
        {!isBuiltIn && (
          <Button type="button" variant="glass" size="sm" onClick={() => void onDelete()} aria-label={`Delete ${feature.displayName}`}>
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </Button>
        )}
      </div>
    </Card>
  );
}
