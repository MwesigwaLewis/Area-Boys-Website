'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Select, SelectItem, Badge } from '@/components/ui';
import { cn, formatDate, formatFileSize } from '@/lib/utils';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2,
  Eye,
  EyeOff,
  Calendar,
  Clock,
  Music,
  ArrowLeft,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

export default function AdminSongsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [songs, setSongs] = useState<any[]>([]);
  const [albums, setAlbums] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [albumFilter, setAlbumFilter] = useState('all');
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
      const [songsRes, albumsRes] = await Promise.all([
        fetch('/api/content/songs?limit=100&public=false'),
        fetch('/api/content/albums?limit=100'),
      ]);

      if (songsRes.ok) {
        const data = await songsRes.json();
        setSongs(data.data);
      }
      if (albumsRes.ok) {
        const data = await albumsRes.json();
        setAlbums(data.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteSong = async (songId: string) => {
    if (!confirm('Are you sure you want to delete this song? This action cannot be undone.')) return;

    try {
      const response = await fetch(`/api/content/songs/${songId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        fetchData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete song');
      }
    } catch (error) {
      console.error('Error deleting song:', error);
      alert('An error occurred while deleting the song');
    }
  };

  const handleToggleFeatured = async (songId: string, currentFeatured: boolean) => {
    try {
      const response = await fetch(`/api/content/songs/${songId}`, {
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

  const handleTogglePublic = async (songId: string, currentPublic: boolean) => {
    try {
      const response = await fetch(`/api/content/songs/${songId}`, {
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

  // Filter songs
  const filteredSongs = songs.filter((song) => {
    const matchesSearch = 
      song.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (song.album && song.album.title.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (song.description && song.description.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesAlbum = albumFilter === 'all' || song.albumId === albumFilter;
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'public' && song.isPublic) || 
      (statusFilter === 'private' && !song.isPublic) ||
      (statusFilter === 'featured' && song.isFeatured);

    return matchesSearch && matchesAlbum && matchesStatus;
  });

  // Pagination
  const totalPages = Math.ceil(filteredSongs.length / itemsPerPage);
  const paginatedSongs = filteredSongs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="animate-pulse text-center">
          <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
            <span className="font-display">AB</span>
          </div>
          <p className="text-ink/55">Loading Songs...</p>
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
              <h1 className="text-3xl font-bold text-ink mb-2">Songs</h1>
              <p className="text-ink/55">
                Manage all songs in the collection
              </p>
            </div>
            <Button variant="default" asChild className="mt-4 md:mt-0">
              <Link href="/admin/content/songs/add">
                <Plus className="w-5 h-5 mr-2" />
                Add Song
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
                  placeholder="Search songs..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                />
              </div>
              <Select
                value={albumFilter}
                onChange={(e) => {
                  setAlbumFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <SelectItem value="all">All Albums</SelectItem>
                {albums.map((album) => (
                  <SelectItem key={album.id} value={album.id}>
                    {album.title}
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
            Showing {paginatedSongs.length} of {filteredSongs.length} songs
          </p>

          {/* Songs Table */}
          <div className="space-y-4">
            {paginatedSongs.length > 0 ? (
              paginatedSongs.map((song) => (
                <Card
                  key={song.id}
                  variant="glass"
                  className="p-4 flex items-center gap-4 hover:border-ink/25 transition-all"
                >
                  {/* Artwork */}
                  <div className="flex-shrink-0">
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden">
                      {song.artwork?.url ? (
                        <Image
                          src={song.artwork.url}
                          alt={song.artwork.altText || song.title}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                          <Music className="w-6 h-6 text-ink" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-ink font-semibold">{song.title}</h3>
                    {song.album && (
                      <p className="text-ink/55 text-sm">{song.album.title}</p>
                    )}
                    <div className="flex flex-wrap gap-2 mt-1">
                      {song.genre && (
                        <Badge variant="glass">
                          <span className="text-ink/80 text-xs">{song.genre}</span>
                        </Badge>
                      )}
                      {song.key && (
                        <Badge variant="glass">
                          <span className="text-ink/80 text-xs">{song.key}</span>
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="flex-shrink-0 text-center">
                    {song.duration && (
                      <p className="text-ink/60 text-sm">{formatDuration(song.duration)}</p>
                    )}
                    {song.releaseDate && (
                      <p className="text-ink/55 text-xs">
                        {formatDate(song.releaseDate, { year: 'numeric' })}
                      </p>
                    )}
                  </div>

                  {/* Featured */}
                  <div className="flex-shrink-0">
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleToggleFeatured(song.id, song.isFeatured)}
                    >
                      {song.isFeatured ? (
                        <>
                          <span className="text-yellow-400">★</span>
                        </>
                      ) : (
                        <>
                          <span className="text-ink/55">☆</span>
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Visibility */}
                  <div className="flex-shrink-0">
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleTogglePublic(song.id, song.isPublic)}
                    >
                      {song.isPublic ? (
                        <>
                          <Eye className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          <EyeOff className="w-4 h-4" />
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Actions */}
                  <div className="flex-shrink-0 flex gap-2">
                    <Button variant="glass" size="sm" asChild>
                      <Link href={`/admin/content/songs/edit/${song.id}`}>
                        <Edit className="w-4 h-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="glass"
                      size="sm"
                      onClick={() => handleDeleteSong(song.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>
              ))
            ) : (
              <Card variant="glass" className="p-8 text-center">
                <p className="text-ink/55 mb-4">No songs found</p>
                <Button variant="glass" asChild>
                  <Link href="/admin/content/songs/add">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Song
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
