import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, Badge } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import { ArrowLeft, Calendar, User } from 'lucide-react';
import { getPublicSiteConfig } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <div className="animate-pulse text-center">
        <div className="stamp text-stamp text-sm w-16 h-16 mx-auto mb-4 flex items-center justify-center rounded-none">
          <span className="font-display">AB</span>
        </div>
        <p className="text-ink/50 font-display uppercase text-xs tracking-widest">Reading the notice...</p>
      </div>
    </div>
  );
}

// Async component
async function UpdatePageContent({ slug }: { slug: string }) {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.updates) notFound();

  const update = await db.update.findUnique({
    where: { slug },
    include: {
      mainImage: true,
      ...(featureFlags.band && featureFlags.member_profiles ? {
        author: { include: { profilePhoto: featureFlags.member_photos } },
      } : {}),
      categories: { select: { name: true, slug: true, color: true } },
    },
  });

  if (!update || !update.isPublic) {
    return notFound();
  }

  // Related updates: other public posts, most recent first, current one excluded.
  const otherUpdates = await db.update.findMany({
    where: { isPublic: true },
    include: { mainImage: true },
    orderBy: [{ publishDate: 'desc' }, { orderIndex: 'asc' }],
  });
  const relatedUpdates = otherUpdates.filter((u: any) => u.id !== update.id).slice(0, 3);

  return (
    <div>
      {/* Update Header */}
      <section className="pt-12 pb-16 ruled-page">
        <div className="container mx-auto px-4 hole-margin">
          <Button variant="outline" size="sm" asChild className="mb-8">
            <Link href="/updates">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Updates
            </Link>
          </Button>

          <div className="max-w-3xl">
            {update.categories && update.categories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-5">
                {update.categories.map((category: any) => (
                  <Badge key={category.slug} variant="subtle">{category.name}</Badge>
                ))}
              </div>
            )}

            <p className="hand text-ballpoint text-xl mb-1">Notice board entry</p>
            <h1 className="text-4xl md:text-6xl text-ink">{update.title}</h1>

            <div className="flex flex-wrap gap-6 mt-5 pt-5 border-t-2 border-ink">
              {update.publishDate && (
                <div className="flex items-center gap-2 text-ink/70 text-sm">
                  <Calendar className="w-4 h-4 text-ballpoint" />
                  <span>{formatDate(update.publishDate)}</span>
                </div>
              )}
              {featureFlags.band && featureFlags.member_profiles && update.author && (
                <Link href={`/band/${update.author.slug}`} className="flex items-center gap-2 text-ink/70 text-sm hover:text-stamp transition-colors">
                  <div className="relative w-7 h-7 rounded-full overflow-hidden border border-ink/20">
                    {update.author.profilePhoto?.url ? (
                      <Image src={update.author.profilePhoto.url} alt={update.author.profilePhoto.altText || update.author.displayName} fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                        <User className="w-3.5 h-3.5 text-uniform" />
                      </div>
                    )}
                  </div>
                  <span>By {update.author.displayName}</span>
                </Link>
              )}
            </div>

            {update.mainImage?.url && (
              <div className="relative w-full h-80 md:h-96 border-2 border-ink overflow-hidden mt-8 -rotate-[0.3deg]">
                <Image src={update.mainImage.url} alt={update.mainImage.altText || update.title} fill className="object-cover" priority />
              </div>
            )}

            {update.excerpt && (
              <p className="hand text-ballpoint text-2xl mt-8">{update.excerpt}</p>
            )}

            <div className="prose mt-6">
              <p className="text-ink/70 whitespace-pre-wrap leading-relaxed">{update.content}</p>
            </div>

            {update.isFeatured && (
              <div className="mt-8 pt-6 border-t border-ink/20">
                <span className="stamp text-stamp text-xs">Featured Update</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Updates */}
      {relatedUpdates.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-2">More From the Board</h2>
            <p className="hand text-ballpoint text-lg mb-8">other stories you might like</p>
            <div className="grid gap-6 md:grid-cols-3">
              {relatedUpdates.map((related: any, i: number) => (
                <Link key={related.id} href={`/updates/${related.slug}`} className="group block">
                  <Card variant="default" className={cn('p-4', i % 2 === 0 ? '-rotate-1' : 'rotate-1', 'group-hover:rotate-0')}>
                    {related.mainImage?.url && (
                      <div className="relative w-full h-40 overflow-hidden mb-3 border border-ink/15">
                        <Image
                          src={related.mainImage.url}
                          alt={related.mainImage.altText || related.title}
                          fill
                          className="object-cover grayscale-[15%] group-hover:grayscale-0 transition-all duration-300"
                        />
                      </div>
                    )}
                    <h4 className="text-ink font-medium group-hover:text-stamp transition-colors line-clamp-2">{related.title}</h4>
                    {related.publishDate && (
                      <p className="hand text-ballpoint text-base mt-1">{formatDate(related.publishDate)}</p>
                    )}
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

// Main page component
export default async function UpdatePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <UpdatePageContent slug={slug} />
      </main>
    </Suspense>
  );
}
