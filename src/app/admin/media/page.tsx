'use client';

import { useCallback, useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Card, Button, Input, Select, SelectItem, Badge, Avatar, MediaPreview, LoadingScreen } from '@/components/ui';
import MediaLibraryViewer, { type MediaLibraryItem } from '@/components/admin/MediaLibraryViewer';
import { cn, formatDate, formatFileSize, truncate } from '@/lib/utils';
import { uploadAdminMedia } from '@/lib/admin-media-upload';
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
  AlertCircle,
  Check,
  X,
  Play,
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
  const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
  const [mediaNameDraft, setMediaNameDraft] = useState('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<MediaLibraryItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const closeMediaViewer = useCallback(() => setSelectedMedia(null), []);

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
      let uploadedCount = 0;
      let reusedCount = 0;
      const uploadErrors: string[] = [];
      for (const file of Array.from(files)) {
        try {
          const media = await uploadAdminMedia(file, {
            altText: file.name.split('.')[0],
            isPublic: true,
          });
          uploadedCount += 1;
          if (media.reused) reusedCount += 1;
        } catch (uploadError) {
          uploadErrors.push(
            `${file.name}: ${uploadError instanceof Error ? uploadError.message : 'Upload failed for an unknown reason.'}`
          );
        }
      }

      if (uploadedCount > 0) {
        setSuccess(reusedCount
          ? `${uploadedCount} file(s) processed; ${reusedCount} duplicate(s) reused from the media library.`
          : `${uploadedCount} file(s) uploaded successfully.`);
        await fetchMedia();
      }
      if (uploadErrors.length > 0) setError(uploadErrors.join(' '));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed for an unknown reason. Please retry.');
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
        if (selectedMedia?.id === mediaId) setSelectedMedia(null);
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

  const startRename = (item: { id: string; filename: string; title?: string }) => {
    setEditingMediaId(item.id);
    setMediaNameDraft(item.title || item.filename);
    setError(null);
    setSuccess(null);
  };

  const handleRenameMedia = async (
    event: React.FormEvent<HTMLFormElement>,
    mediaId: string
  ) => {
    event.preventDefault();
    const title = mediaNameDraft.trim();

    if (!title) {
      setError('Media name cannot be empty.');
      return;
    }

    const currentItem = media.find((item) => item.id === mediaId);
    if (currentItem && title === (currentItem.title || currentItem.filename)) {
      setEditingMediaId(null);
      setMediaNameDraft('');
      return;
    }

    setIsRenaming(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/media/${encodeURIComponent(mediaId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to rename media');
      }

      setMedia((currentMedia) =>
        currentMedia.map((item) => item.id === mediaId ? data.data : item)
      );
      setEditingMediaId(null);
      setMediaNameDraft('');
      setSuccess('Media renamed successfully.');
    } catch (renameError) {
      console.error('Error renaming media:', renameError);
      setError(renameError instanceof Error ? renameError.message : 'Failed to rename media');
    } finally {
      setIsRenaming(false);
    }
  };

  // Filter media
  const filteredMedia = media.filter((item) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      (item.title && item.title.toLowerCase().includes(query)) ||
      item.filename.toLowerCase().includes(query) ||
      (item.altText && item.altText.toLowerCase().includes(query)) ||
      (item.caption && item.caption.toLowerCase().includes(query));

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
    return <LoadingScreen message="Loading Media..." />;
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
            <div role="alert" className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg mb-6 flex items-center gap-2">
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
                        <MediaPreview media={item} alt={item.altText || item.title || item.filename} />
                      )}
                      {item.mediaType === 'AUDIO' && (
                        <div className="w-full h-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
                          <Music className="w-12 h-12 text-ink" />
                        </div>
                      )}
                      {item.mediaType === 'VIDEO' && (
                        <>
                          {item.url ? (
                            <MediaPreview
                              media={item}
                              alt={item.altText || item.title || item.filename}
                              muted
                              preload="metadata"
                              className="bg-black object-cover"
                            />
                          ) : (
                            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-green-500 to-emerald-500">
                              <Video className="h-12 w-12 text-ink" />
                            </div>
                          )}
                        </>
                      )}
                      {item.mediaType === 'DOCUMENT' && (
                        <div className="w-full h-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                          <File className="w-12 h-12 text-ink" />
                        </div>
                      )}

                      {item.url && (
                        <button
                          type="button"
                          className="absolute inset-0 z-10 flex items-center justify-center bg-ink/0 text-paper-white transition-colors hover:bg-ink/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ballpoint"
                          onClick={() => setSelectedMedia(item)}
                          aria-label={`Open ${item.title || item.filename} in media viewer`}
                          title={`Open ${item.title || item.filename} in media viewer`}
                        >
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ink/70 text-paper-white opacity-100 shadow transition-opacity md:opacity-0 md:group-hover:opacity-100">
                            {item.mediaType === 'AUDIO' || item.mediaType === 'VIDEO' ? (
                              <Play className="ml-0.5 h-5 w-5 fill-current" aria-hidden="true" />
                            ) : (
                              <Eye className="h-5 w-5" aria-hidden="true" />
                            )}
                            <span className="sr-only">Open in media viewer</span>
                          </span>
                        </button>
                      )}
                      
                      {/* Type Badge */}
                      <div className="absolute top-2 left-2 z-20">
                        <Badge variant="default" className={getMediaTypeColor(item.mediaType)}>
                          <span className="text-ink text-xs font-medium">
                            {item.mediaType}
                          </span>
                        </Badge>
                      </div>
                      
                      {/* Featured Badge */}
                      {item.isFeatured && (
                        <div className="absolute top-2 right-2 z-20">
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
                      {editingMediaId === item.id ? (
                        <form
                          onSubmit={(event) => handleRenameMedia(event, item.id)}
                          className="flex items-center gap-1"
                        >
                          <Input
                            autoFocus
                            required
                            maxLength={255}
                            aria-label={`New name for ${item.title || item.filename}`}
                            value={mediaNameDraft}
                            onChange={(event) => setMediaNameDraft(event.target.value)}
                            className="min-w-0"
                          />
                          <Button
                            type="submit"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0"
                            disabled={isRenaming}
                            aria-label="Save media name"
                            title="Save media name"
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0"
                            disabled={isRenaming}
                            onClick={() => {
                              setEditingMediaId(null);
                              setMediaNameDraft('');
                            }}
                            aria-label="Cancel renaming"
                            title="Cancel"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </form>
                      ) : (
                        <div className="flex items-center gap-1">
                          <h3
                            className="min-w-0 flex-1 truncate text-sm font-medium text-ink"
                            title={item.title || item.filename}
                          >
                            {item.title || item.filename}
                          </h3>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 shrink-0"
                            disabled={isRenaming}
                            onClick={() => startRename(item)}
                            aria-label={`Rename ${item.title || item.filename}`}
                            title="Rename media"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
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
        {selectedMedia && (
          <MediaLibraryViewer media={selectedMedia} onClose={closeMediaViewer} />
        )}
      </div>
  );
}
