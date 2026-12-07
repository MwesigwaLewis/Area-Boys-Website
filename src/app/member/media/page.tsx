'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button, Card, Input, LoadingScreen, MediaPreview, Select, SelectItem } from '@/components/ui';
import { formatFileSize } from '@/lib/utils';
import type { Media } from '@/lib/storage';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  File,
  Image as ImageIcon,
  Music,
  Search,
  Video,
} from 'lucide-react';

const ITEMS_PER_PAGE = 12;

function getMediaIcon(mediaType: string) {
  switch (mediaType) {
    case 'IMAGE':
      return ImageIcon;
    case 'AUDIO':
      return Music;
    case 'VIDEO':
      return Video;
    default:
      return File;
  }
}

export default function MemberMediaPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [media, setMedia] = useState<Media[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/member/login');
      return;
    }
    if (status !== 'authenticated') return;
    if (session?.user?.role !== 'MEMBER') {
      router.replace('/admin/dashboard');
      return;
    }

    let isCurrent = true;
    const fetchMedia = async () => {
      try {
        const response = await fetch('/api/media');
        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || 'Failed to load media files');
        }
        if (isCurrent) setMedia(data.data);
      } catch (fetchError) {
        if (isCurrent) {
          setError(fetchError instanceof Error ? fetchError.message : 'Failed to load media files');
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    };

    void fetchMedia();
    return () => {
      isCurrent = false;
    };
  }, [status, session?.user?.role, router]);

  const filteredMedia = media.filter((item) => {
    const query = searchQuery.toLowerCase();
    const matchesSearch =
      item.filename.toLowerCase().includes(query) ||
      item.altText?.toLowerCase().includes(query) ||
      item.caption?.toLowerCase().includes(query);
    return matchesSearch && (typeFilter === 'all' || item.mediaType === typeFilter);
  });
  const totalPages = Math.ceil(filteredMedia.length / ITEMS_PER_PAGE);
  const paginatedMedia = filteredMedia.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  if (status === 'loading' || isLoading) {
    return <LoadingScreen message="Loading media library..." />;
  }

  if (!session?.user || session.user.role !== 'MEMBER') return null;

  return (
    <main className="px-4 py-8 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="hand mb-1 text-xl text-ballpoint">your member workspace</p>
          <h1 className="text-3xl text-ink md:text-4xl">Media library</h1>
          <p className="mt-2 text-sm text-ink/55">
            Browse photos, videos, and audio shared on the site.
          </p>
          <p className="mt-1 text-sm text-ink/55">
            Guys kindly note.
          </p>
          <p className="mt-1 text-sm text-ink/55">
          Everything ever uploaded to the website is stored here, including media that is hidden from the main public site.
          </p>

        </header>

        <Card className="mb-6 p-4 md:p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink/45" />
              <Input
                type="search"
                placeholder="Search media..."
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10"
              />
            </div>
            <Select
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setCurrentPage(1);
              }}
            >
              <SelectItem value="all">All media types</SelectItem>
              <SelectItem value="IMAGE">Images</SelectItem>
              <SelectItem value="VIDEO">Videos</SelectItem>
              <SelectItem value="AUDIO">Audio</SelectItem>
              <SelectItem value="DOCUMENT">Documents</SelectItem>
            </Select>
          </div>
        </Card>

        {error && (
          <p role="alert" className="mb-6 flex items-center gap-2 border border-stamp/25 bg-stamp/5 p-4 text-sm text-stamp">
            <AlertCircle className="h-5 w-5 shrink-0" />
            {error}
          </p>
        )}

        <p className="mb-5 text-sm text-ink/50">
          Showing {paginatedMedia.length} of {filteredMedia.length} files
        </p>

        {paginatedMedia.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {paginatedMedia.map((item, index) => {
              const Icon = getMediaIcon(item.mediaType);
              return (
                <Card key={item.id} className="overflow-hidden">
                  <div className="relative h-52 bg-paper">
                    {item.mediaType === 'IMAGE' || item.mediaType === 'VIDEO' ? (
                      <MediaPreview
                        media={item}
                        alt={item.altText || item.filename}
                        controls={item.mediaType === 'VIDEO'}
                        sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                        priority={item.mediaType === 'IMAGE' && index === paginatedMedia.findIndex((mediaItem) => mediaItem.mediaType === 'IMAGE')}
                        className="object-contain"
                      />
                    ) : item.mediaType === 'AUDIO' ? (
                      <div className="flex h-full flex-col items-center justify-center gap-4 bg-gradient-to-br from-purple-500 to-pink-500 p-4">
                        <Music className="h-10 w-10 text-ink" />
                        <audio controls preload="metadata" src={item.url} className="w-full max-w-sm">
                          Your browser does not support audio playback.
                        </audio>
                      </div>
                    ) : (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-full flex-col items-center justify-center gap-3 text-ballpoint hover:text-stamp"
                      >
                        <Icon className="h-10 w-10" />
                        <span className="text-sm">Open file</span>
                      </a>
                    )}
                  </div>
                  <div className="p-4">
                    <h2 className="truncate font-medium text-ink">{item.filename}</h2>
                    {item.altText && <p className="mt-1 truncate text-sm text-ink/55">{item.altText}</p>}
                    <div className="mt-3 flex justify-between gap-3 text-xs text-ink/45">
                      <span>{formatFileSize(item.size)}</span>
                      {item.width && item.height && <span>{item.width} × {item.height}</span>}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-ballpoint underline underline-offset-2 hover:text-stamp"
                      >
                        Open original
                      </a>
                      <a
                        href={`/api/media/${encodeURIComponent(item.id)}/download`}
                        download
                        className="inline-flex items-center gap-1 text-xs text-ballpoint underline underline-offset-2 hover:text-stamp"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </a>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="p-10 text-center">
            <p className="font-medium text-ink">
              {error ? 'Media could not be loaded.' : 'No media files found'}
            </p>
            {!error && <p className="mt-1 text-sm text-ink/50">There are no public media files to show yet.</p>}
          </Card>
        )}

        {totalPages > 1 && (
          <nav aria-label="Media library pages" className="mt-8 flex items-center justify-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
            <span className="text-sm text-ink/55">Page {currentPage} of {totalPages}</span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </nav>
        )}
      </div>
    </main>
  );
}
