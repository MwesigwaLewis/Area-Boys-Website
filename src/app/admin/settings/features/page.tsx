'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, Grid3X3, List, Search, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input, LoadingScreen, Select, SelectItem } from '@/components/ui';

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
type ViewMode = 'grid' | 'list';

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
      return 'Available on the public site.';
    case 'DISABLED':
      return 'Turned off for visitors.';
    case 'HIDDEN':
      return 'Hidden from visitors. Like Disabled, this currently blocks public access.';
  }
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
  const [viewMode, setViewMode] = useState<ViewMode>('list');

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
      setCategories(['all', ...new Set(parsed.data.map((feature) => feature.category))]);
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

        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-ink mb-2">Feature Toggles</h1>
            <p className="text-ink/55">Choose whether each feature is enabled, hidden, or disabled for visitors.</p>
          </div>
          <div className="flex gap-2">
            <Button variant={viewMode === 'list' ? 'default' : 'glass'} size="sm" onClick={() => setViewMode('list')}>
              <List className="w-4 h-4 mr-2" /> List
            </Button>
            <Button variant={viewMode === 'grid' ? 'default' : 'glass'} size="sm" onClick={() => setViewMode('grid')}>
              <Grid3X3 className="w-4 h-4 mr-2" /> Grid
            </Button>
          </div>
        </div>

        <Card variant="glass" className="p-6 mb-8">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/55" />
              <Input
                type="text"
                placeholder="Search features..."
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

        <p className="text-ink/55 text-sm mb-6">{filteredFeatures.length} features found</p>

        <div className={viewMode === 'list' ? 'space-y-4' : 'grid gap-4 md:grid-cols-2 lg:grid-cols-3'}>
          {filteredFeatures.map((feature) => (
            <FeatureCard
              key={feature.id}
              feature={feature}
              viewMode={viewMode}
              isUpdating={updatingFeature === feature.featureName}
              onStatusChange={(newStatus) => handleStatusChange(feature.featureName, newStatus)}
              onDelete={() => handleDeleteFeature(feature.featureName)}
            />
          ))}
        </div>

        {filteredFeatures.length === 0 && (
          <Card variant="glass" className="p-8 text-center mt-4">
            <p className="text-ink/55">No features found matching your criteria.</p>
          </Card>
        )}
      </div>
    </div>
  );
}

function FeatureCard({
  feature,
  viewMode,
  isUpdating,
  onStatusChange,
  onDelete,
}: {
  feature: Feature;
  viewMode: ViewMode;
  isUpdating: boolean;
  onStatusChange: (status: FeatureStatus) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const colorClass = feature.status === 'ENABLED'
    ? 'text-uniform border-uniform/40'
    : feature.status === 'HIDDEN'
      ? 'text-ballpoint border-ballpoint/40'
      : 'text-stamp border-stamp/40';

  return (
    <Card variant="glass" className={`p-5 ${viewMode === 'list' ? 'flex flex-col md:flex-row md:items-center md:justify-between gap-5' : 'space-y-4'}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-3 mb-1">
          <h2 className="text-ink font-semibold">{feature.displayName}</h2>
          <Badge variant="glass"><span className="text-ink/80 text-xs">{feature.category}</span></Badge>
        </div>
        <p className="text-ink/55 text-sm">{feature.featureName}</p>
        {feature.description && <p className="text-ink/45 text-sm mt-1">{feature.description}</p>}
      </div>

      <div className={`flex flex-wrap items-center gap-3 ${viewMode === 'grid' ? 'justify-between' : ''}`}>
        <div className="min-w-44">
          <label htmlFor={`feature-status-${feature.id}`} className="sr-only">Status for {feature.displayName}</label>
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
            <SelectItem value="ENABLED">Enabled</SelectItem>
            <SelectItem value="HIDDEN">Hidden</SelectItem>
            <SelectItem value="DISABLED">Disabled</SelectItem>
          </Select>
          <p id={`feature-status-description-${feature.id}`} className="text-[11px] text-ink/45 mt-1">
            {isUpdating ? 'Saving status...' : statusDescription(feature.status)}
          </p>
        </div>
        <Badge variant="subtle" className={colorClass}>{feature.status}</Badge>
        <Button type="button" variant="glass" size="sm" onClick={() => void onDelete()} aria-label={`Delete ${feature.displayName}`}>
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
}
