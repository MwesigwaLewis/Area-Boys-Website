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
  Music,
  ArrowLeft,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export default function AdminAlbumsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [albums, setAlbums] = useState<any[]>([]);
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
      fetchAlbums();
    }
  }, [status, session, router]);

  const fetchAlbums = async () => {
    try {
      setIsLoading(true);
      const response = await fetch('/api/content/albums?limit=100&public=false');
      if (response.ok) {
        const data = await response.json();
        setAlbums(data.data);
      }
    } catch (error) {
      console.error('Error fetching albums:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteAlbum = async (albumId: string) => {
    if (!confirm('Are you sure you want to delete this album? All songs in it will remain, but will no longer be associated with an album.')) return;

    try {
      const response = await fetch(`/api/content/albums/${albumId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchAlbums();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete album');
      }
    } catch (error) {
      console.error('Error deleting album:', error);
      alert('An error occurred while deleting the album');
    }
  };

  const handleTogglePublic = async (albumId: string, currentPublic: boolean) => {
    try {
      const response = await fetch(`/api/content/albums/${albumId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !currentPublic }),
      });

      if (response.ok) {
        fetchAlbums();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update visibility');
      }
    } catch (error) {
      console.error('Error toggling public:', error);
      alert('An error occurred while updating visibility');
    }
  };

  // Filter albums
  const filteredAlbums = albums.filter((album) => {
    const matchesSearch = 
      album.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (album.description && album.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'public' && album.isPublic) || 
      (statusFilter === 'private' && !album.isPublic);

    return matchesSearch && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredAlbums.length / itemsPerPage);
  const paginatedAlbums = filteredAlbums.slice(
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
          <p className="text-ink/55">Loading Albums...</p>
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
              <h1 className="text-3xl font-bold text-ink mb-2">Albums</h1>
              <p className="text-ink/55">
                Manage all albums in the collection
              </p>
            </div>
            <Button variant="default" asChild className="mt-4 md:mt-0">
              <Link href="/admin/content/albums/add">
                <Plus className="w-5 h-5 mr-2" />
                Add Album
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
                  placeholder="Search albums..."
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
              </Select>
            </div>
          </Card>

          {/* Results Count */}
          <p className="text-ink/55 text-sm mb-6">
            Showing {paginatedAlbums.length} of {filteredAlbums.length} albums
          </p>

          {/* Albums Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {paginatedAlbums.length > 0 ? (
              paginatedAlbums.map((album) => (
                <Card
                  key={album.id}
                  variant="glass"
                  className="group overflow-hidden hover:border-ink/25 transition-all"
                >
                  <div className="relative w-full h-48">
                    {album.artwork?.url ? (
                      <Image
                        src={album.artwork.url}
                        alt={album.artwork.altText || album.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                        <Music className="w-12 h-12 text-ink" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-black/40 group-hover:bg-black/20 transition-colors" />
                    <div className="absolute top-4 right-4 flex gap-2">
                      <Button
                        variant="glass"
                        size="sm"
                        onClick={() => handleTogglePublic(album.id, album.isPublic)}
                      >
                        {album.isPublic ? (
                          <Eye className="w-4 h-4" />
                        ) : (
                          <EyeOff className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-ink font-semibold">{album.title}</h3>
                      <Badge variant="glass">
                        <span className="text-ink/80 text-xs">{album.songs.length} tracks</span>
                      </Badge>
                    </div>
                    {album.description && (
                      <p className="text-ink/60 text-sm line-clamp-2">{album.description}</p>
                    )}
                    {album.releaseDate && (
                      <p className="text-ink/55 text-sm mt-2">
                        {formatDate(album.releaseDate, { year: 'numeric' })}
                      </p>
                    )}
                    <div className="flex gap-2 mt-4">
                      <Button variant="glass" size="sm" asChild className="flex-1">
                        <Link href={`/admin/content/albums/edit/${album.id}`}>
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Link>
                      </Button>
                      <Button
                        variant="glass"
                        size="sm"
                        onClick={() => handleDeleteAlbum(album.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))
            ) : (
              <Card variant="glass" className="p-8 text-center md:col-span-2 lg:col-span-3">
                <p className="text-ink/55 mb-4">No albums found</p>
                <Button variant="glass" asChild>
                  <Link href="/admin/content/albums/add">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Album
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
