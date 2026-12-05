'use client';

import { Card } from '@/components/ui';
import { cn, formatDate } from '@/lib/utils';
import Image from 'next/image';

interface TimelineEntry {
  id: string;
  date: Date;
  title: string;
  description: string;
  location?: string | null;
  photograph?: { url?: string; altText?: string } | null;
}

interface StoryTimelineProps {
  title: string;
  description?: string | null;
  entries: TimelineEntry[];
}

export default function StoryTimeline({ title, description, entries }: StoryTimelineProps) {
  if (entries.length === 0) {
    return (
      <section className="section bg-paper">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">{title}</h2>
          <p className="text-ink/50">No timeline entries yet.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-16 max-w-2xl">
          <p className="hand text-ballpoint text-xl mb-1">the register, from the start</p>
          <h1 className="text-4xl md:text-6xl text-ink">{title}</h1>
          {description && (
            <p className="text-ink/60 text-lg mt-4 leading-relaxed">{description}</p>
          )}
        </div>

        {/* Ledger timeline */}
        <div className="max-w-3xl hole-margin">
          {entries.map((entry, index) => (
            <div key={entry.id} className="relative pl-8 pb-12 last:pb-0 border-l-2 border-rule ml-2 last:border-transparent">
              {/* Entry marker */}
              <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-ballpoint border-2 border-paper" />

              {/* Date, ballpoint-margin style */}
              <div className="mb-3 flex items-baseline gap-3 flex-wrap">
                <span className="font-display text-2xl text-ballpoint uppercase tracking-wide">
                  {formatDate(entry.date, { month: 'short', year: 'numeric' })}
                </span>
                <span className="register-no text-sm">Entry {String(index + 1).padStart(2, '0')}</span>
                {entry.location && (
                  <span className="hand text-ink/60 text-lg">— {entry.location}</span>
                )}
              </div>

              <Card variant="default" className="p-5 md:p-6">
                {entry.photograph?.url && (
                  <div className="relative w-full h-56 md:h-64 overflow-hidden mb-4 border border-ink/15 -rotate-[0.4deg]">
                    <Image
                      src={entry.photograph.url}
                      alt={entry.photograph.altText || entry.title}
                      fill
                      className="object-cover grayscale-[15%]"
                    />
                  </div>
                )}
                <h3 className="text-xl md:text-2xl text-ink mb-2">{entry.title}</h3>
                <p className="text-ink/65 leading-relaxed">{entry.description}</p>
              </Card>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
