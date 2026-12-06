import { Card } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import Image from 'next/image';

interface TimelineEntry {
  id: string;
  date?: Date | string | null;
  title: string;
  description: string;
  location?: string | null;
  photograph?: { url?: string; altText?: string } | null;
}

interface StoryTimelineProps {
  title: string;
  description?: string | null;
  entries: TimelineEntry[];
  headingLevel?: 1 | 2;
  sectionId: string;
  sectionNumber: number;
  sectionCount: number;
  chapters?: Array<{ id: string; title: string }>;
}

export default function StoryTimeline({
  title,
  description,
  entries,
  headingLevel = 1,
  sectionId,
  sectionNumber,
  sectionCount,
  chapters,
}: StoryTimelineProps) {
  const Heading = headingLevel === 1 ? 'h1' : 'h2';
  const isLead = headingLevel === 1;

  return (
    <section
      id={sectionId}
      aria-labelledby={`${sectionId}-heading`}
      className={cn(
        'scroll-mt-24 border-t border-rule',
        isLead ? 'bg-paper-light py-12 md:py-16' : 'bg-paper py-10 md:py-14'
      )}
    >
      <div className="container mx-auto px-4">
        <header className="max-w-4xl">
          <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <p className="hand text-ballpoint text-xl">
              {isLead ? 'the register, from the start' : `chapter ${String(sectionNumber).padStart(2, '0')}`}
            </p>
            <span className="stamp text-stamp text-[0.6rem]">
              {String(sectionNumber).padStart(2, '0')} / {String(sectionCount).padStart(2, '0')}
            </span>
          </div>
          <Heading id={`${sectionId}-heading`} className={cn('text-ink', isLead ? 'text-5xl md:text-7xl' : 'text-4xl md:text-6xl')}>
            {title}
          </Heading>
          {description && (
            <p className="mt-4 max-w-2xl font-[Georgia] text-base leading-relaxed text-ink/75 md:text-lg">
              {description}
            </p>
          )}
        </header>

        {chapters && chapters.length > 1 && (
          <nav aria-label="Story chapters" className="mt-9 max-w-4xl border-y border-rule py-4">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-ink/55">Jump to a chapter</p>
            <ol className="grid grid-cols-2 gap-x-5 gap-y-1 sm:grid-cols-3 lg:grid-cols-4">
              {chapters.map((chapter, index) => (
                <li key={chapter.id} className="min-w-0">
                  <a
                    href={`#${chapter.id}`}
                    className="group flex min-h-10 items-center gap-2 border-b border-rule/60 py-2 text-sm text-ink/75 hover:text-stamp"
                  >
                    <span className="register-no shrink-0 text-xs">{String(index + 1).padStart(2, '0')}</span>
                    <span className="truncate">{chapter.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}

        {entries.length > 0 && (
          <ol className="mt-9 max-w-5xl space-y-8 md:mt-12 md:space-y-12">
            {entries.map((entry, index) => {
              const hasPhotograph = Boolean(entry.photograph?.url);

              return (
                <li key={entry.id}>
                  <div className="grid items-center md:grid-cols-2">
                    {hasPhotograph && entry.photograph?.url && (
                      <div
                        className={cn(
                          'relative aspect-[4/3] overflow-hidden border-[7px] border-paper-white bg-ballpoint-light shadow-paper',
                          index % 2 === 0
                            ? 'md:order-1 md:rotate-[-0.4deg]'
                            : 'md:order-2 md:rotate-[0.4deg]'
                        )}
                      >
                        <Image
                          src={entry.photograph.url}
                          alt={entry.photograph.altText || entry.title}
                          fill
                          sizes="(min-width: 768px) 50vw, 100vw"
                          className="object-cover"
                        />
                      </div>
                    )}

                    <Card
                      variant="default"
                      className={cn(
                        'relative z-10 p-5 md:p-7',
                        hasPhotograph
                          ? index % 2 === 0
                            ? 'md:order-2 md:-ml-8'
                            : 'md:order-1 md:-mr-8'
                          : 'md:max-w-2xl'
                      )}
                    >
                      <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="register-no text-xs">
                          Entry {String(index + 1).padStart(2, '0')}
                        </span>
                        {entry.date && (
                          <span className="text-xs uppercase tracking-wide text-ballpoint">
                            {formatDate(entry.date, { month: 'short', year: 'numeric' })}
                          </span>
                        )}
                        {entry.location && (
                          <span className="hand text-base text-ink/60">{entry.location}</span>
                        )}
                      </div>
                      <h3 className="mb-3 text-2xl text-ink md:text-3xl">{entry.title}</h3>
                      <p className="font-[Georgia] text-base leading-relaxed text-ink/75 md:text-lg">
                        {entry.description}
                      </p>
                    </Card>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
