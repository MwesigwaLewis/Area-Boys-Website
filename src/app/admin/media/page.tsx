'use client';

import { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Select, SelectItem, Badge, Avatar, MediaPreview } from '@/components/ui';
import { cn, formatDate, formatFileSize, truncate } from '@/lib/utils';
import { 
  Plus, 
  Search, 
  Edit, 
  Trash2,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Music,
  Video,
  File,
  Upload,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

export default function AdminMediaPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [media, setMedia] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(12);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/member/dashboard');
    } else if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      fetchMedia();
    }
  }, [status, session, router]);

  const fetchMedia = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetch('/api/media?limit=100');
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to load media files');
      }
      setMedia(data.data);
    } catch (error) {
      console.error('Error fetching media:', error);
      setError(error instanceof Error ? error.message : 'Failed to load media files');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setSuccess(null);
    setIsUploading(true);

    try {
      let reusedCount = 0;
      for (const file of Array.from(files)) {
        // Validate file
        if (file.size > 10 * 1024 * 1024) {
          setError(`File ${file.name} is too large. Max 10MB`);
          continue;
        }

        const formData = new FormData();
        formData.append('file', file);
        formData.append('altText', file.name.split('.')[0]);
        formData.append('isPublic', 'true');

        const response = await fetch('/api/media', {
          method: 'POST',
          body: formData,
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to upload file');
        }
        if (data.reused) reusedCount += 1;
      }
      
      setSuccess(reusedCount
        ? `${files.length} file(s) processed; ${reusedCount} duplicate(s) reused from the media library.`
        : `${files.length} file(s) uploaded successfully!`);
      fetchMedia();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred during upload');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDeleteMedia = async (mediaId: string) => {
    if (!confirm('Are you sure you want to delete this media file? This action cannot be undone.')) return;

    try {
      const response = await fetch(`/api/media/${mediaId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        setMedia((currentMedia) => currentMedia.filter((item) => item.id !== mediaId));
        setSuccess('Media deleted successfully!');
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to delete media');
      }
    } catch (error) {
      console.error('Error deleting media:', error);
      setError('An error occurred while deleting the media');
    }
  };

  const handleTogglePublic = async (mediaId: string, currentPublic: boolean) => {
    try {
      const response = await fetch(`/api/media/${mediaId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublic: !currentPublic }),
      });

      if (response.ok) {
        fetchMedia();
      } else {
        const data = await response.json();
        setError(data.error || 'Failed to update visibility');
      }
    } catch (error) {
      console.error('Error toggling public:', error);
      setError('An error occurred while updating visibility');
    }
  };

  // Filter media
  const filteredMedia = media.filter((item) => {
    const matchesSearch = 
      item.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.altText && item.altText.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.caption && item.caption.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = typeFilter === 'all' || item.mediaType === typeFilter;

    return matchesSearch && matchesType;
  });

  // Pagination
  const totalPages = Math.ceil(filteredMedia.length / itemsPerPage);
  const paginatedMedia = filteredMedia.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    } else if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const getMediaIcon = (type: string) => {
    switch (type) {
      case 'IMAGE':
        return ImageIcon;
      case 'AUDIO':
        return Music;
      case 'VIDEO':
        return Video;
      default:
        return File;
    }
  };

  const getMediaTypeColor = (type: string) => {
    switch (type) {
      case 'IMAGE':
        return 'bg-blue-500';
      case 'AUDIO':
        return 'bg-purple-500';
      case 'VIDEO':
        return 'bg-green-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper">
        <div className="animate-pulse text-center">
          <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
            <span className="font-display">AB</span>
          </div>
          <p className="text-ink/55">Loading Media...</p>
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
              <h1 className="text-3xl font-bold text-ink mb-2">Media Library</h1>
              <p className="text-ink/55">
                Manage all uploaded media files
              </p>
            </div>
            <div className="flex gap-2 mt-4 md:mt-0">
              <Button
                variant="default"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                <Upload className="w-5 h-5 mr-2" />
                {isUploading ? 'Uploading...' : 'Upload Media'}
              </Button>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*,audio/*,video/*"
                multiple
                className="hidden"
              />
            </div>
          </div>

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

          {/* Filters */}
          <Card variant="glass" className="p-6 mb-8">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-ink/55" />
                <Input
                  type="text"
                  placeholder="Search media..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-10"
                />
              </div>
              <Select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="IMAGE">Images</SelectItem>
                <SelectItem value="AUDIO">Audio</SelectItem>
                <SelectItem value="VIDEO">Videos</SelectItem>
                <SelectItem value="DOCUMENT">Documents</SelectItem>
              </Select>
            </div>
          </Card>

          {/* Results Count */}
          <p className="text-ink/55 text-sm mb-6">
            Showing {paginatedMedia.length} of {filteredMedia.length} files
          </p>

          {/* Media Grid */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {paginatedMedia.length > 0 ? (
              paginatedMedia.map((item) => {
                const Icon = getMediaIcon(item.mediaType);
                
                return (
                  <Card
                    key={item.id}
                    variant="glass"
                    className="group overflow-hidden"
                  >
                    {/* Media Preview */}
                    <div className="relative w-full h-48">
                      {item.mediaType === 'IMAGE' && item.url && (
                        <MediaPreview media={item} alt={item.altText || item.filename} />
                      )}
                      {item.mediaType === 'AUDIO' && (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                          <Music className="w-12 h-12 text-ink" />
                        </div>
                      )}
                      {item.mediaType === 'VIDEO' && (
                        <>
                          <div className="absolute inset-0 bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center">
                            <Video className="w-12 h-12 text-ink" />
                          </div>
                          {item.url && <MediaPreview media={item} alt={item.altText || item.filename} controls className="relative z-10" />}
                        </>
                      )}
                      {item.mediaType === 'DOCUMENT' && (
                        <div className="w-full h-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                          <File className="w-12 h-12 text-ink" />
                        </div>
                      )}
                      
                      {/* Type Badge */}
                      <div className="absolute top-2 left-2">
                        <Badge variant="default" className={getMediaTypeColor(item.mediaType)}>
                          <span className="text-ink text-xs font-medium">
                            {item.mediaType}
                          </span>
                        </Badge>
                      </div>
                      
                      {/* Featured Badge */}
                      {item.isFeatured && (
                        <div className="absolute top-2 right-2">
                          <Badge variant="default" className="bg-yellow-500 text-black">
                            <span className="text-xs font-medium">Featured</span>
                          </Badge>
                        </div>
                      )}
                      
                      {/* Actions Overlay */}
                      <div className="absolute top-12 right-2 z-20 flex gap-2 opacity-100 pointer-events-auto md:opacity-0 md:pointer-events-none md:group-hover:opacity-100 md:group-hover:pointer-events-auto transition-opacity">
                          <Button
                            variant="glass"
                            size="sm"
                            onClick={() => handleTogglePublic(item.id, item.isPublic)}
                            aria-label={item.isPublic ? 'Make media private' : 'Make media public'}
                            title={item.isPublic ? 'Make media private' : 'Make media public'}
                          >
                            {item.isPublic ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </Button>
                          {(item.mediaType === 'IMAGE' || item.mediaType === 'VIDEO') && (
                            <Button
                              variant="glass"
                              size="sm"
                              asChild
                              aria-label="Create memory from this media"
                              title="Create memory from this media"
                            >
                              <Link href={`/admin/content/memories/add?mediaId=${encodeURIComponent(item.id)}`}>
                                <Plus className="w-4 h-4" />
                              </Link>
                            </Button>
                          )}
                          <Button
                            variant="glass"
                            size="sm"
                            onClick={() => handleDeleteMedia(item.id)}
                            aria-label={`Delete ${item.filename}`}
                            title={`Delete ${item.filename}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                      </div>
                    </div>
                    
                    {/* Info */}
                    <div className="p-4">
                      <h3 className="text-ink font-medium text-sm truncate">{item.filename}</h3>
                      {item.altText && (
                        <p className="text-ink/60 text-xs truncate">{item.altText}</p>
                      )}
                      <div className="flex justify-between items-center mt-2 text-ink/55 text-xs">
                        <span>{formatFileSize(item.size)}</span>
                        {item.width && item.height && (
                          <span>{item.width}x{item.height}</span>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })
            ) : (
              <Card variant="glass" className="p-8 text-center md:col-span-2 lg:col-span-3 xl:col-span-4">
                <p className="text-ink/55 mb-4">
                  {error ? 'Media files could not be loaded.' : 'No media files found'}
                </p>
                {!error && (
                  <Button variant="default" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-5 h-5 mr-2" />
                    Upload Your First File
                  </Button>
                )}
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
