'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card, Button, Badge } from '@/components/ui';
import { cn, formatDate, truncate } from '@/lib/utils';
import { Calendar, User, ChevronRight } from 'lucide-react';

interface Update {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  content: string;
  publishDate?: Date | null;
  author?: { id: string; displayName: string; slug: string } | null;
  mainImage?: { url?: string; altText?: string } | null;
  isFeatured: boolean;
  isPublic: boolean;
  categories?: Array<{ name: string; slug: string; color?: string }>;
}

interface UpdateListProps {
  updates: Update[];
  title?: string;
  subtitle?: string;
  showFeatured?: boolean;
}

export default function UpdateList({
  updates,
  title = 'Updates',
  subtitle = 'Latest news and announcements',
  showFeatured = true,
}: UpdateListProps) {
  if (updates.length === 0) {
    return (
      <section className="section bg-paper">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">{title}</h2>
          <p className="hand text-ballpoint text-xl">{subtitle}</p>
          <p className="text-ink/40 mt-8 text-sm">No updates posted yet.</p>
        </div>
      </section>
    );
  }

  const featuredUpdates = showFeatured ? updates.filter((u) => u.isFeatured) : [];
  const regularUpdates = showFeatured ? updates.filter((u) => !u.isFeatured) : updates;
  const featured = featuredUpdates[0];

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-14 max-w-2xl">
          <p className="hand text-ballpoint text-xl mb-1">notice board</p>
          <h1 className="text-4xl md:text-6xl text-ink">{title}</h1>
          <p className="text-ink/60 text-lg mt-3">{subtitle}</p>
        </div>

        {/* Featured Update — front-page clipping */}
        {featured && (
          <div className="mb-16">
            <Link href={`/updates/${featured.slug}`} className="group block">
              <Card variant="default" className="p-6 md:p-8 flex flex-col md:flex-row gap-8 -rotate-[0.3deg]">
                {featured.mainImage?.url && (
                  <div className="shrink-0 w-full md:w-2/5">
                    <div className="relative w-full h-64 md:h-80 border border-ink/20 overflow-hidden">
                      <Image
                        src={featured.mainImage.url}
                        alt={featured.mainImage.altText || featured.title}
                        fill
                        className="object-cover grayscale-[15%] group-hover:grayscale-0 transition-all duration-300"
                      />
                    </div>
                  </div>
                )}
                <div className="flex-1">
                  <span className="stamp text-stamp text-xs mb-4 inline-block">Front Page</span>
                  {featured.categories && featured.categories.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {featured.categories.map((category) => (
                        <Badge key={category.slug} variant="subtle">{category.name}</Badge>
                      ))}
                    </div>
                  )}
                  <h2 className="text-3xl md:text-4xl text-ink group-hover:text-stamp transition-colors">{featured.title}</h2>
                  <p className="text-ink/60 mt-4 leading-relaxed">{featured.excerpt || truncate(featured.content, 220)}</p>
                  <div className="flex flex-wrap items-center justify-between gap-4 mt-6 pt-4 border-t border-ink/15">
                    <div className="flex items-center gap-4 text-ink/45 text-sm">
                      {featured.publishDate && (
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" /> {formatDate(featured.publishDate)}
                        </span>
                      )}
                      {featured.author && (
                        <span className="flex items-center gap-1">
                          <User className="w-4 h-4" /> {featured.author.displayName}
                        </span>
                      )}
                    </div>
                    <span className="text-sm text-ballpoint underline underline-offset-4 group-hover:text-stamp flex items-center gap-1">
                      Read More <ChevronRight className="w-4 h-4" />
                    </span>
                  </div>
                </div>
              </Card>
            </Link>
          </div>
        )}

        {/* Regular Updates — register rows */}
        {regularUpdates.length > 0 && (
          <div>
            {featured && <h3 className="font-display uppercase text-sm tracking-widest text-ink/50 mb-4">More Updates</h3>}
            <Card variant="default" className="p-4 md:p-6">
              {regularUpdates.map((update, i) => (
                <Link key={update.id} href={`/updates/${update.slug}`} className="register-row group">
                  <span className="register-no">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    {update.mainImage?.url ? (
                      <div className="relative w-12 h-12 shrink-0 border border-ink/20 overflow-hidden">
                        <Image src={update.mainImage.url} alt={update.mainImage.altText || update.title} fill className="object-cover" />
                      </div>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{update.title}</p>
                      <p className="text-ink/45 text-xs line-clamp-1">{update.excerpt || truncate(update.content, 90)}</p>
                    </div>
                    {update.publishDate && (
                      <span className="hand text-ballpoint text-base ml-auto whitespace-nowrap hidden sm:block">
                        {formatDate(update.publishDate, { month: 'short', day: 'numeric' })}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </Card>
          </div>
        )}
      </div>
    </section>
  );
}
