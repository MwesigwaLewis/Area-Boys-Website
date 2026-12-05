'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Select, SelectItem, Badge } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2,
  Eye,
  EyeOff,
  Calendar,
  User,
  ArrowLeft,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export default function AdminUpdatesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [updates, setUpdates] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchData();
    }
  }, [status, session, router]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [updatesRes, categoriesRes] = await Promise.all([
        fetch('/api/content/updates?limit=100&public=false'),
        fetch('/api/content/categories?limit=100'),
      ]);

      if (updatesRes.ok) {
        const data = await updatesRes.json();
        setUpdates(data.data);
      }
      if (categoriesRes.ok) {
        const data = await categoriesRes.json();
        setCategories(data.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUpdate = async (updateId: string) => {
    if (!confirm('Are you sure you want to delete this update? This action cannot be undone.')) return;

    try {
      const response = await fetch(`/api/content/updates/${updateId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete update');
      }
    } catch (error) {
      console.error('Error deleting update:', error);
      alert('An error occurred while deleting the update');
    }
  };

  const handleToggleFeatured = async (updateId: string, currentFeatured: boolean) => {
    try {
      const response = await fetch(`/api/content/updates/${updateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !currentFeatured }),
      });

      if (response.ok) {
        fetchData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update featured status');
      }
    } catch (error) {
      console.error('Error toggling featured:', error);
      alert('An error occurred while updating featured status');
    }
  };

  const handleTogglePublic = async (updateId: string, currentPublic: boolean) => {
    try {
      const response = await fetch(`/api/content/updates/${updateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !currentPublic }),
      });

      if (response.ok) {
        fetchData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update visibility');
      }
    } catch (error) {
      console.error('Error toggling public:', error);
      alert('An error occurred while updating visibility');
    }
  };

  // Filter updates
  const filteredUpdates = updates.filter((update) => {
    const matchesSearch = 
      update.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (update.excerpt && update.excerpt.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (update.author && update.author.displayName.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory = categoryFilter === 'all' || 
      update.categories.some((c: any) => c.id === categoryFilter);
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'public' && update.isPublic) || 
      (statusFilter === 'private' && !update.isPublic) ||
      (statusFilter === 'featured' && update.isFeatured);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredUpdates.length / itemsPerPage);
  const paginatedUpdates = filteredUpdates.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="animate-pulse text-center">
          <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
            <span className="font-display">AB</span>
          </div>
          <p className="text-ink/55">Loading Updates...</p>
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
            <Link href="/admin/dashboard">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>

          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold text-ink mb-2">Updates</h1>
              <p className="text-ink/55">
                Manage all news and updates
              </p>
            </div>
            <Button variant="default" asChild className="mt-4 md:mt-0">
              <Link href="/admin/content/updates/add">
                <Plus className="w-5 h-5 mr-2" />
                Add Update
              </Link>
            </Button>
          </div>

          {/* Filters */}
          <Card variant="glass" className="p-6 mb-8">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/55" />
                <Input
                  type="text"
                  placeholder="Search updates..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                />
              </div>
              <Select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </Select>
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="public">Public</SelectItem>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="featured">Featured</SelectItem>
              </Select>
            </div>
          </Card>

          {/* Results Count */}
          <p className="text-ink/55 text-sm mb-6">
            Showing {paginatedUpdates.length} of {filteredUpdates.length} updates
          </p>

          {/* Updates List */}
          <div className="space-y-4">
            {paginatedUpdates.length > 0 ? (
              paginatedUpdates.map((update) => (
                <Card
                  key={update.id}
                  variant="glass"
                  className="p-4 flex flex-col md:flex-row gap-4 hover:border-ink/25 transition-all"
                >
                  {/* Image */}
                  <div className="flex-shrink-0">
                    <div className="relative w-24 h-24 rounded-lg overflow-hidden">
                      {update.mainImage?.url ? (
                        <Image
                          src={update.mainImage.url}
                          alt={update.mainImage.altText || update.title}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center">
                          <span className="text-2xl font-bold text-ink">
                            {update.title.slice(0, 1)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-ink font-semibold">{update.title}</h3>
                      {update.isFeatured && (
                        <Badge variant="default" className="bg-yellow-500 text-black text-xs">
                          Featured
                        </Badge>
                      )}
                    </div>
                    {update.excerpt && (
                      <p className="text-ink/60 text-sm line-clamp-2">{update.excerpt}</p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {update.categories.map((category: any) => (
                        <Badge key={category.id} variant="glass">
                          <span className="text-ink/80 text-xs">{category.name}</span>
                        </Badge>
                      ))}
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-ink/55 text-xs">
                      {update.publishDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(update.publishDate)}
                        </span>
                      )}
                      {update.author && (
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {update.author.displayName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Visibility */}
                  <div className="flex-shrink-0">
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleTogglePublic(update.id, update.isPublic)}
                    >
                      {update.isPublic ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </Button>
                  </div>

                  {/* Actions */}
                  <div className="flex-shrink-0 flex gap-2">
                    <Button variant="glass" size="sm" asChild>
                      <Link href={`/admin/content/updates/edit/${update.id}`}>
                        <Edit className="w-4 h-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleDeleteUpdate(update.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <Card variant="glass" className="p-8 text-center">
                <p className="text-ink/55 mb-4">No updates found</p>
                <Button variant="glass" asChild>
                  <Link href="/admin/content/updates/add">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Update
                  </Link>
                </Button>
              </Card>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-8">
              <Button
                variant="glass"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <span className="text-ink/55 text-sm">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="glass"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
  );
}
