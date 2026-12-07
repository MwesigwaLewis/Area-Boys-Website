'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card } from '@/components/ui';
import { formatDate } from '@/lib/utils';
import { Calendar, Image as ImageIcon, MapPin, Plus } from 'lucide-react';

interface PublishedMemory {
  id: string;
  title: string;
  slug: string;
  caption?: string | null;
  date?: string | null;
  location?: string | null;
  imagePositionX?: number;
  imagePositionY?: number;
  mainImage?: { url?: string | null; altText?: string | null } | null;
}

interface PublishedMemoriesListProps {
  canUploadMemories: boolean;
}

export function PublishedMemoriesList({ canUploadMemories }: PublishedMemoriesListProps) {
  const [memories, setMemories] = useState<PublishedMemory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMemories = async () => {
      try {
        const response = await fetch('/api/content/memories?limit=all');
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.error || 'Failed to load published memories');
        }
        setMemories(result.data);
      } catch (fetchError) {
        console.error('Error fetching published memories:', fetchError);
        setError('Published memories are unavailable right now.');
      } finally {
        setIsLoading(false);
      }
    };

    void fetchMemories();
  }, []);

  return (
    <main className="px-4 py-8 pb-24 md:px-8 md:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="hand mb-1 text-xl text-ballpoint">member workspace</p>
          <h1 className="text-3xl text-ink md:text-4xl">Published memories</h1>
          <p className="mt-2 text-sm text-ink/55">All memories currently shared on the public site.</p>
        </header>

        {isLoading ? (
          <Card className="p-6 text-sm text-ink/55">Loading published memories...</Card>
        ) : error ? (
          <Card className="p-6 text-sm text-stamp" role="alert">{error}</Card>
        ) : memories.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {memories.map((memory) => (
              <Card key={memory.id} className="overflow-hidden">
                <Link href={`/memories/${memory.slug}`} className="group block h-full">
                  <div className="relative h-44 border-b border-ink/15 bg-paper-white">
                    {memory.mainImage?.url ? (
                      <Image
                        src={memory.mainImage.url}
                        alt={memory.mainImage.altText || memory.title}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        style={{
                          objectPosition: `${memory.imagePositionX ?? 50}% ${memory.imagePositionY ?? 50}%`,
                        }}
                        className="object-cover transition-transform group-hover:scale-[1.02]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ImageIcon className="h-8 w-8 text-ink/30" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h2 className="font-medium text-ink group-hover:text-stamp">{memory.title}</h2>
                    {memory.caption && <p className="mt-1 line-clamp-2 text-sm text-ink/55">{memory.caption}</p>}
                    {(memory.date || memory.location) && (
                      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/45">
                        {memory.date && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDate(memory.date)}
                          </span>
                        )}
                        {memory.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {memory.location}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </Link>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-6 text-center">
            <p className="text-sm text-ink/55">No memories have been published yet.</p>
          </Card>
        )}
      </div>

      {canUploadMemories && (
        <Button
          asChild
          className="fixed bottom-6 right-6 z-50 rounded-full px-5 shadow-lg"
        >
          <Link href="/member/memories/upload">
            <Plus className="mr-2 h-4 w-4" />
            Upload a memory
          </Link>
        </Button>
      )}
    </main>
  );
}
