'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Card, Button, Badge } from '@/components/ui';
import { cn, formatDate, truncate } from '@/lib/utils';
import { Calendar, MapPin, ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface Event {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  startDate: Date;
  endDate?: Date | null;
  startTime?: string | null;
  endTime?: string | null;
  location?: string | null;
  venue?: string | null;
  address?: string | null;
  status: 'UPCOMING' | 'PAST' | 'CANCELLED';
  isFeatured: boolean;
  isPublic: boolean;
  mainImage?: { url?: string; altText?: string } | null;
}

interface EventListProps {
  events: Event[];
  title?: string;
  subtitle?: string;
  showPast?: boolean;
}

export default function EventList({
  events,
  title = 'Events',
  subtitle = 'Our performances and gatherings',
  showPast = false,
}: EventListProps) {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  const upcomingEvents = events.filter((e) => e.status === 'UPCOMING');
  const pastEvents = showPast
    ? events
      .filter((e) => e.status === 'PAST')
      .sort((a, b) => new Date(String(b.startDate)).getTime() - new Date(String(a.startDate)).getTime())
    : [];
  const visibleEvents = activeTab === 'upcoming' ? upcomingEvents : pastEvents;

  if (upcomingEvents.length === 0 && pastEvents.length === 0) {
    return (
      <section className="section bg-paper">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-4xl text-ink mb-4">{title}</h2>
          <p className="hand text-ballpoint text-xl">{subtitle}</p>
          <p className="text-ink/40 mt-8 text-sm">Nothing on the calendar yet.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="section bg-paper">
      <div className="container mx-auto px-4">
        {/* Section Header */}
        <div className="mb-10 max-w-2xl">
          <p className="hand text-ballpoint text-xl mb-1">mark it on the calendar</p>
          <h1 className="text-4xl md:text-6xl text-ink">{title}</h1>
          <p className="text-ink/60 text-lg mt-3">{subtitle}</p>
        </div>

        {/* Tabs — actually switch the list now */}
        <div className="flex gap-3 mb-10">
          <button onClick={() => setActiveTab('upcoming')}>
            <Badge variant={activeTab === 'upcoming' ? 'default' : 'subtle'} className="px-4 py-1.5 text-sm rotate-0">
              Upcoming ({upcomingEvents.length})
            </Badge>
          </button>
          {showPast && (
            <button onClick={() => setActiveTab('past')}>
              <Badge variant={activeTab === 'past' ? 'default' : 'subtle'} className="px-4 py-1.5 text-sm rotate-0">
                Past ({pastEvents.length})
              </Badge>
            </button>
          )}
        </div>

        {/* Events List — register rows */}
        {visibleEvents.length === 0 ? (
          <p className="text-ink/40 text-sm">
            {activeTab === 'upcoming' ? 'No upcoming events right now — check back soon.' : 'No past events yet.'}
          </p>
        ) : (
          <div className="space-y-5">
            {visibleEvents.map((event) => {
              const isCancelled = event.status === 'CANCELLED';
              return (
                <Link key={event.id} href={`/events/${event.slug}`} className="group block">
                  <Card
                    variant="default"
                    className={cn('p-5 md:p-6 flex flex-col md:flex-row gap-6', isCancelled && 'opacity-60')}
                  >
                    {/* Date stamp */}
                    <div className="shrink-0 flex md:flex-col items-center md:items-start gap-3 md:gap-0">
                      <div className="stamp text-stamp w-20 h-20 flex flex-col items-center justify-center rounded-none">
                        <span className="text-2xl leading-none">{formatDate(event.startDate, { day: 'numeric' })}</span>
                        <span className="text-[0.65rem] uppercase">{formatDate(event.startDate, { month: 'short' })}</span>
                      </div>
                      {isCancelled && (
                        <span className="mt-2 text-xs font-display uppercase tracking-wider text-stamp border border-stamp px-2 py-0.5">
                          Cancelled
                        </span>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <h3 className="text-xl md:text-2xl text-ink group-hover:text-stamp transition-colors">{event.title}</h3>
                      {event.venue && <p className="hand text-ballpoint text-lg -mt-0.5">{event.venue}</p>}
                      {event.description && (
                        <p className="text-ink/60 text-sm mt-2 line-clamp-2">{truncate(event.description, 180)}</p>
                      )}
                      <div className="flex flex-wrap gap-4 text-ink/45 text-xs mt-3">
                        {event.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />
                            {event.location}
                          </span>
                        )}
                        {event.startTime && (
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {event.startTime}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Image */}
                    {event.mainImage?.url && (
                      <div className="shrink-0 w-full md:w-32 h-32 border border-ink/15 overflow-hidden">
                        <div className="relative w-full h-full">
                          <Image
                            src={event.mainImage.url}
                            alt={event.mainImage.altText || event.title}
                            fill
                            className="object-cover grayscale-[15%] group-hover:grayscale-0 transition-all duration-300"
                          />
                        </div>
                      </div>
                    )}

                    <div className="hidden md:flex items-center">
                      <ChevronRight className="w-5 h-5 text-ink/30 group-hover:text-stamp group-hover:translate-x-1 transition-all" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
