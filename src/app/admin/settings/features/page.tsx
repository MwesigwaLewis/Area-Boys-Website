'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Label, Select, SelectItem, Checkbox, Badge, Switch } from '@/components/ui';
import { ArrowLeft, Save, X, ToggleLeft, ToggleRight, Search, Grid3X3, List, AlertCircle, Trash2 } from 'lucide-react';

export default function AdminFeatureTogglesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [features, setFeatures] = useState<any[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchFeatures();
    }
  }, [status, session, router]);

  const fetchFeatures = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/settings/features');
      if (response.ok) {
        const data = await response.json();
        setFeatures(data.data);
        
        // Extract unique categories
        const uniqueCategories = ['all', ...new Set<string>(data.data.map((f: { category: string }) => f.category))];
        setCategories(uniqueCategories);
      }
    } catch (error) {
      console.error('Error fetching features:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleFeature = async (featureName: string, currentStatus: string) => {
    const newStatus = currentStatus === 'ENABLED' ? 'DISABLED' : 'ENABLED';
    
    try {
      const response = await fetch(`/api/settings/features/${featureName}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        // Update local state
        setFeatures(features.map(f => 
          f.featureName === featureName ? { ...f, status: newStatus } : f
        ));
        setSuccess(`Feature '${featureName}' ${newStatus === 'ENABLED' ? 'enabled' : 'disabled'}`);
      } else {
        const data = await response.json();
        throw new Error(data.error || 'Failed to toggle feature');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  const handleDeleteFeature = async (featureName: string) => {
    if (!confirm(`Delete the "${featureName}" feature toggle? This can't be undone.`)) return;
    try {
      const response = await fetch(`/api/settings/features/${featureName}`, { method: 'DELETE' });
      if (response.ok) {
        // There may be more than one record sharing this featureName (a
        // leftover from before update/delete-by-name was fixed to actually
        // work) — the API only ever deletes one match per call, so remove
        // just the one the admin clicked rather than assuming featureName
        // is unique in local state.
        setFeatures((prev) => {
          const idx = prev.findIndex((f) => f.featureName === featureName);
          if (idx === -1) return prev;
          return [...prev.slice(0, idx), ...prev.slice(idx + 1)];
        });
        setSuccess(`Feature '${featureName}' deleted`);
      } else {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete feature');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  // Filter features
  const filteredFeatures = features.filter((feature) => {
    const matchesSearch = feature.featureName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          feature.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (feature.description && feature.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = categoryFilter === 'all' || feature.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="animate-pulse text-center">
          <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
            <span className="font-display">AB</span>
          </div>
          <p className="text-ink/55">Loading Features...</p>
        </div>
      </div>
    );
  }

  if (!session?.user || session.user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="py-10 px-4 md:px-8">
        <div className="container mx-auto px-4">
          {/* Back Button */}
          <Button variant="glass" size="sm" asChild className="mb-8">
            <Link href="/admin/settings">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Settings
            </Link>
          </Button>

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-ink mb-2">Feature Toggles</h1>
              <p className="text-ink/55">
                Control which features are enabled on your website
              </p>
            </div>
            <div className="flex gap-2 mt-4 md:mt-0">
              <Button
                variant={viewMode === 'list' ? 'default' : 'glass'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4 mr-2" />
                List
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'default' : 'glass'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 className="w-4 h-4 mr-2" />
                Grid
              </Button>
            </div>
          </div>

          {/* Filters */}
          <Card variant="glass" className="p-6 mb-8">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/55" />
                <Input
                  type="text"
                  placeholder="Search features..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                {categories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category === 'all' ? 'All Categories' : category}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </Card>

          {/* Results Count */}
          <p className="text-ink/55 text-sm mb-6">
            {filteredFeatures.length} features found
          </p>

          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg mb-6 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive flex-shrink-0" />
              <p className="text-destructive text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg mb-6 flex items-center gap-2">
              <span className="text-2xl">✓</span>
              <p className="text-green-400 text-sm">{success}</p>
            </div>
          )}

          {/* Features */}
          {viewMode === 'list' ? (
            <div className="space-y-4">
              {filteredFeatures.map((feature) => (
                <Card
                  key={feature.id}
                  variant="glass"
                  className="p-4 flex items-center justify-between hover:border-ink/25 transition-all"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h3 className="text-ink font-semibold">{feature.displayName}</h3>
                      <Badge variant="glass">
                        <span className="text-ink/80 text-xs">{feature.category}</span>
                      </Badge>
                    </div>
                    <p className="text-ink/55 text-sm">{feature.featureName}</p>
                    {feature.description && (
                      <p className="text-ink/45 text-sm mt-1">{feature.description}</p>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <Switch
                      checked={feature.status === 'ENABLED'}
                      onCheckedChange={() => handleToggleFeature(feature.featureName, feature.status)}
                    />
                    <Badge 
                      variant={feature.status === 'ENABLED' ? 'default' : 'subtle'}
                      className={feature.status === 'ENABLED' ? 'bg-uniform text-paper-white border-uniform' : 'bg-stamp text-paper-white border-stamp'}
                    >
                      {feature.status}
                    </Badge>
                    <button
                      onClick={() => handleDeleteFeature(feature.featureName)}
                      className="text-ink/40 hover:text-stamp transition-colors"
                      aria-label={`Delete ${feature.displayName}`}
                      title="Delete this feature toggle"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredFeatures.map((feature) => (
                <Card
                  key={feature.id}
                  variant="glass"
                  className="p-6 hover:border-ink/25 transition-all"
                >
                  <div className="flex items-center justify-between mb-4">
                    <Badge variant="glass">
                      <span className="text-ink/80 text-xs">{feature.category}</span>
                    </Badge>
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={feature.status === 'ENABLED'}
                        onCheckedChange={() => handleToggleFeature(feature.featureName, feature.status)}
                      />
                      <button
                        onClick={() => handleDeleteFeature(feature.featureName)}
                        className="text-ink/40 hover:text-stamp transition-colors"
                        aria-label={`Delete ${feature.displayName}`}
                        title="Delete this feature toggle"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="text-ink font-semibold mb-2">{feature.displayName}</h3>
                  <p className="text-ink/55 text-sm mb-3">{feature.featureName}</p>
                  {feature.description && (
                    <p className="text-ink/45 text-sm">{feature.description}</p>
                  )}
                  <div className="mt-4">
                    <Badge 
                      variant={feature.status === 'ENABLED' ? 'default' : 'subtle'}
                      className={feature.status === 'ENABLED' ? 'bg-uniform text-paper-white border-uniform' : 'bg-stamp text-paper-white border-stamp'}
                    >
                      {feature.status}
                    </Badge>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {filteredFeatures.length === 0 && (
            <Card variant="glass" className="p-8 text-center">
              <p className="text-ink/55 mb-4">No features found matching your criteria</p>
            </Card>
          )}
        </div>
      </div>
  );
}
