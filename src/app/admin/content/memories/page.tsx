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
  MapPin,
  Image as ImageIcon,
  ArrowLeft,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export default function AdminMemoriesPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [memories, setMemories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchMemories();
    }
  }, [status, session, router]);

  const fetchMemories = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/content/memories?limit=100&public=false');
      if (response.ok) {
        const data = await response.json();
        setMemories(data.data);
      }
    } catch (error) {
      console.error('Error fetching memories:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMemory = async (memoryId: string) => {
    if (!confirm('Are you sure you want to delete this memory? This action cannot be undone.')) return;

    try {
      const response = await fetch(`/api/content/memories/${memoryId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchMemories();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete memory');
      }
    } catch (error) {
      console.error('Error deleting memory:', error);
      alert('An error occurred while deleting the memory');
    }
  };

  const handleToggleFeatured = async (memoryId: string, currentFeatured: boolean) => {
    try {
      const response = await fetch(`/api/content/memories/${memoryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFeatured: !currentFeatured }),
      });

      if (response.ok) {
        fetchMemories();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update featured status');
      }
    } catch (error) {
      console.error('Error toggling featured:', error);
      alert('An error occurred while updating featured status');
    }
  };

  const handleTogglePublic = async (memoryId: string, currentPublic: boolean) => {
    try {
      const response = await fetch(`/api/content/memories/${memoryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !currentPublic }),
      });

      if (response.ok) {
        fetchMemories();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update visibility');
      }
    } catch (error) {
      console.error('Error toggling public:', error);
      alert('An error occurred while updating visibility');
    }
  };

  // Filter memories
  const filteredMemories = memories.filter((memory) => {
    const matchesSearch = 
      memory.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (memory.caption && memory.caption.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (memory.location && memory.location.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'public' && memory.isPublic) || 
      (statusFilter === 'private' && !memory.isPublic) ||
      (statusFilter === 'featured' && memory.isFeatured);

    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredMemories.length / itemsPerPage);
  const paginatedMemories = filteredMemories.slice(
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
          <p className="text-ink/55">Loading Memories...</p>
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
              <h1 className="text-3xl font-bold text-ink mb-2">Memories</h1>
              <p className="text-ink/55">
                Manage all memories and photos
              </p>
            </div>
            <Button variant="default" asChild className="mt-4 md:mt-0">
              <Link href="/admin/content/memories/add">
                <Plus className="w-5 h-5 mr-2" />
                Add Memory
              </Link>
            </Button>
          </div>

          {/* Filters */}
          <Card variant="glass" className="p-6 mb-8">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/55" />
                <Input
                  type="text"
                  placeholder="Search memories..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                />
              </div>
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
            Showing {paginatedMemories.length} of {filteredMemories.length} memories
          </p>

          {/* Memories Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginatedMemories.length > 0 ? (
              paginatedMemories.map((memory) => (
                <Card
                  key={memory.id}
                  variant="glass"
                  className="group overflow-hidden hover:border-ink/25 transition-all"
                >
                  <div className="relative w-full h-48">
                    {memory.mainImage?.url ? (
                      <Image
                        src={memory.mainImage.url}
                        alt={memory.mainImage.altText || memory.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                        <ImageIcon className="w-12 h-12 text-ink" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
                    <div className="absolute top-4 right-4 flex gap-2">
                      <Button
                        variant="glass"
                        size="sm"
                        onClick={() => handleToggleFeatured(memory.id, memory.isFeatured)}
                      >
                        {memory.isFeatured ? (
                          <span className="text-yellow-400">★</span>
                        ) : (
                          <span className="text-ink/55">☆</span>
                        )}
                      </Button>
                      <Button
                        variant="glass"
                        size="sm"
                        onClick={() => handleTogglePublic(memory.id, memory.isPublic)}
                      >
                        {memory.isPublic ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    <h3 className="text-ink font-semibold mb-2">{memory.title}</h3>
                    {memory.caption && (
                      <p className="text-ink/60 text-sm line-clamp-2">{memory.caption}</p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-2 text-ink/55 text-xs">
                      {memory.date && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatDate(memory.date)}
                        </span>
                      )}
                      {memory.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {memory.location}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button variant="glass" size="sm" asChild className="flex-1">
                        <Link href={`/admin/content/memories/edit/${memory.id}`}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Link>
                      </Button>
                      <Button
                        variant="glass"
                        size="sm"
                        onClick={() => handleDeleteMemory(memory.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <Card variant="glass" className="p-8 text-center md:col-span-2 lg:col-span-3">
                <p className="text-ink/55 mb-4">No memories found</p>
                <Button variant="glass" asChild>
                  <Link href="/admin/content/memories/add">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Memory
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
