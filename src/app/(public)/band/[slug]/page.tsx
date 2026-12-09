import db from '@/lib/db-helpers';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Card, LoadingScreen, ProfilePhotoImage } from '@/components/ui';
import InstrumentIcon, { parseInstrumentList } from '@/components/InstrumentIcon';
import { cn, formatDate, getInitials } from '@/lib/utils';
import { Music, School, Calendar, ArrowLeft, Users, MapPin, Mail } from 'lucide-react';
import SocialLinkIcon from '@/components/SocialLinkIcon';
import { getPublicSiteConfig } from '@/lib/public-site-config';
import { SITE_CONFIG } from '@/lib/constants';

export function generateStaticParams(): { slug: string }[] {
  return [];
}

// Loading fallback
function Loading() {
  return <LoadingScreen message="Pulling the file..." />;
}

function getMemberSeoDescription(member: {
  displayName: string;
  role?: string | null;
  instrument?: string | null;
  currentSchool?: string | null;
  biography?: string | null;
}, siteName: string): string {
  const biography = member.biography?.replace(/\s+/g, ' ').trim();
  const details = [member.role, member.instrument, member.currentSchool, biography]
    .filter((detail): detail is string => Boolean(detail?.trim()))
    .join('. ');
  const description = details
    ? `${member.displayName} is a member of ${siteName}. ${details}`
    : `Meet ${member.displayName}, a member of ${siteName}.`;

  return description.length > 160
    ? `${description.slice(0, 157).trimEnd()}...`
    : description;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { featureFlags, siteSettings } = await getPublicSiteConfig();
  const siteName = siteSettings?.siteName || SITE_CONFIG.name;
  if (!featureFlags.band || !featureFlags.member_profiles) notFound();

  const member = await db.memberProfile.findUnique({
    publicCache: true,
    where: { slug, isPublic: true, status: 'ACTIVE' },
    include: { profilePhoto: featureFlags.member_photos },
  });
  if (!member || !member.isPublic || member.status !== 'ACTIVE') notFound();

  const canonicalUrl = new URL(`/band/${encodeURIComponent(member.slug)}`, SITE_CONFIG.url).toString();
  const description = getMemberSeoDescription(member, siteName);
  const profileImage = member.profilePhoto?.url
    ? [{ url: member.profilePhoto.url, alt: `${member.displayName} profile photo` }]
    : undefined;
  const shareTitle = `${member.displayName} | ${siteName}`;

  return {
    title: { absolute: shareTitle },
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'website',
      siteName,
      title: shareTitle,
      description,
      url: canonicalUrl,
      ...(profileImage ? { images: profileImage } : {}),
    },
    twitter: {
      card: profileImage ? 'summary_large_image' : 'summary',
      title: shareTitle,
      description,
      ...(profileImage ? { images: profileImage.map(({ url }) => url) } : {}),
    },
  };
}

// Async component
async function MemberProfilePageContent({ slug }: { slug: string }) {
  const { featureFlags } = await getPublicSiteConfig();
  if (!featureFlags.band || !featureFlags.member_profiles) notFound();

  const member = await db.memberProfile.findUnique({
    publicCache: true,
    where: { slug, isPublic: true, status: 'ACTIVE' },
    include: {
      profilePhoto: featureFlags.member_photos,
      ...(featureFlags.member_photos ? { additionalPhotos: 'public' } : {}),
      ...(featureFlags.social_links
        ? { socialMedia: true, user: { select: { email: true } } }
        : {}),
      ...(featureFlags.music ? {
        musicContributions: {
          include: { artwork: true, album: true },
          orderBy: { orderIndex: 'asc' },
        },
      } : {}),
      ...(featureFlags.memories ? {
        selectedMemories: {
          include: { mainImage: true },
          orderBy: { orderIndex: 'asc' },
        },
      } : {}),
      ...(featureFlags.events ? {
        events: {
          include: { event: { include: { mainImage: true } } },
          orderBy: { event: { startDate: 'desc' } },
        },
      } : {}),
    },
  });

  if (!member || !member.isPublic || member.status !== 'ACTIVE') {
    return notFound();
  }

  const publicEmail = featureFlags.social_links && member.showEmail ? member.user?.email : null;
  const memberEvents = member.events || [];
  const upcomingEvents = memberEvents
    .filter((e: any) => e.event.status === 'UPCOMING')
    .map((e: any) => e.event);
  const pastEvents = memberEvents
    .filter((e: any) => e.event.status === 'PAST')
    .map((e: any) => e.event);

  return (
    <div>
      {/* Profile Header — the file front page */}
      <section className="pt-12 pb-16 ruled-page">
        <div className="container mx-auto px-4 hole-margin">
          <Button variant="outline" size="sm" asChild className="mb-8">
            <Link href="/band">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to the Register
            </Link>
          </Button>

          <div className="grid gap-10 md:grid-cols-3">
            {/* Profile Image — pinned ID photo */}
            <div className="md:col-span-1">
              <div className="relative w-64 md:w-full max-w-xs mx-auto md:mx-0">
                <div className="relative w-full aspect-square border-2 border-ink overflow-hidden -rotate-1 bg-paper-white">
                  {member.profilePhoto?.url ? (
                    <ProfilePhotoImage
                      src={member.profilePhoto.url}
                      alt={member.profilePhoto.altText || member.displayName}
                      positionX={member.profilePhotoPositionX}
                      positionY={member.profilePhotoPositionY}
                      className="object-cover grayscale-[20%]"
                      priority
                    />
                  ) : (
                    <div className="w-full h-full bg-uniform-light flex items-center justify-center">
                      <span className="font-display text-5xl text-uniform">
                        {getInitials(member.displayName)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Profile Info */}
            <div className="md:col-span-2">
              <p className="hand text-ballpoint text-xl mb-1">Register entry</p>
              <h1 className="text-4xl md:text-6xl text-ink">{member.displayName}</h1>
              {member.role && <p className="hand text-2xl text-ink/70 mt-1">{member.role}</p>}

              {/* Quick Stats — register row */}
              <div className="flex flex-wrap gap-x-8 gap-y-3 mt-6 pt-5 border-t-2 border-ink">
                {member.instrument && (
                  parseInstrumentList(member.instrument).map((instrument, index) => (
                    <div key={`${instrument.toLowerCase()}-${index}`} className="flex items-center gap-2">
                      <InstrumentIcon instrument={instrument} className="w-4 h-4 text-ballpoint" />
                      <span className="text-ink/75 text-sm">{instrument}</span>
                    </div>
                  ))
                )}
                {member.currentSchool && (
                  <div className="flex items-center gap-2">
                    <School className="w-4 h-4 text-uniform" />
                    <span className="text-ink/75 text-sm">{member.currentSchool}</span>
                  </div>
                )}
                {member.status && (
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-stamp" />
                    <span className="text-ink/75 text-sm capitalize">{member.status.toLowerCase()}</span>
                  </div>
                )}
              </div>

              {member.biography && (
                <div className="mt-6 pt-5 border-t border-ink/20">
                  <h3 className="font-display uppercase text-xs tracking-widest text-ink/50 mb-2">About</h3>
                  <p className="text-ink/70 whitespace-pre-wrap leading-relaxed">{member.biography}</p>
                </div>
              )}

              {member.personalDesc && (
                <section
                  className="mt-8 border-l-4 border-ballpoint bg-paper-white p-5 md:p-6"
                  aria-labelledby="member-note-heading"
                >
                  <h2
                    id="member-note-heading"
                    className="mb-3 font-display text-xs tracking-widest text-ballpoint"
                  >
                    In Their Words
                  </h2>
                  <blockquote className="hand whitespace-pre-wrap text-xl leading-relaxed text-ink md:text-2xl">
                    &ldquo;{member.personalDesc}&rdquo;
                  </blockquote>
                  <p className="mt-3 text-right text-sm text-ink/55">&mdash; {member.displayName}</p>
                </section>
              )}

              {featureFlags.social_links &&
                ((member.socialMedia?.length || 0) > 0 || publicEmail) && (
                <div className="mt-6 pt-5 border-t border-ink/20">
                  <h3 className="font-display uppercase text-xs tracking-widest text-ink/50 mb-3">Connect</h3>
                  <div className="flex flex-wrap gap-3">
                    {member.socialMedia?.map((social: any) => (
                      <a
                        key={social.platform}
                        href={social.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-ballpoint underline underline-offset-4 hover:text-stamp transition-colors"
                      >
                        <SocialLinkIcon platform={social.platform} className="h-4 w-4" />
                        {social.platform}
                      </a>
                    ))}
                    {publicEmail && (
                      <a
                        href={`mailto:${publicEmail}`}
                        className="inline-flex items-center gap-2 text-sm text-ballpoint underline underline-offset-4 hover:text-stamp transition-colors"
                      >
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        {publicEmail}
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Additional Photos */}
      {featureFlags.member_photos && member.additionalPhotos && member.additionalPhotos.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Photos</h2>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {member.additionalPhotos.map((photo: any, i: number) => (
                <div
                  key={photo.id}
                  className={cn('relative w-full border-2 border-ink bg-paper-white overflow-hidden group', i % 2 === 0 ? '-rotate-1' : 'rotate-1')}
                  style={{
                    aspectRatio: photo.width > 0 && photo.height > 0
                      ? `${photo.width} / ${photo.height}`
                      : '4 / 3',
                  }}
                >
                  <Image
                    src={photo.url}
                    alt={photo.altText || `Uploaded by ${member.displayName}`}
                    fill
                    sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                    className="object-contain grayscale-[15%] group-hover:grayscale-0 transition-all duration-300"
                  />
                  {photo.caption && (
                    <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-ink/80 to-transparent">
                      <p className="hand text-paper-light text-lg">{photo.caption}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Music Contributions */}
      {featureFlags.music && member.musicContributions && member.musicContributions.length > 0 && (
        <section className="section bg-paper">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-2">Music Contributions</h2>
            <p className="hand text-ballpoint text-lg mb-8">tracks {member.displayName.split(' ')[0]} helped make</p>
            <Card variant="default" className="p-4 md:p-6">
              {member.musicContributions.map((song: any, i: number) => (
                <div key={song.id} className="register-row group">
                  <span className="register-no">{String(i + 1).padStart(2, '0')}</span>
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div className="relative w-12 h-12 shrink-0 border border-ink/20 overflow-hidden">
                      {song.artwork?.url ? (
                        <Image src={song.artwork.url} alt={song.artwork.altText || song.title} fill className="object-cover" />
                      ) : (
                        <div className="w-full h-full bg-ballpoint-light flex items-center justify-center">
                          <Music className="w-5 h-5 text-ballpoint" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{song.title}</p>
                      {song.album && <p className="text-ink/45 text-xs">{song.album.title}</p>}
                    </div>
                    <Button variant="outline" size="sm" asChild className="ml-auto">
                      <Link href={`/music/${song.slug}`}>View</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </section>
      )}

      {/* Selected Memories */}
      {featureFlags.memories && member.selectedMemories && member.selectedMemories.length > 0 && (
        <section className="section bg-paper-light">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Memories</h2>
            <div className="grid gap-6 md:grid-cols-2">
              {member.selectedMemories.map((memory: any) => (
                <Link key={memory.id} href={`/memories/${memory.slug}`}>
                  <Card variant="default" className="p-4 group">
                    {memory.mainImage?.url && (
                      <div className="relative w-full h-48 overflow-hidden mb-4 border border-ink/15">
                        <Image
                          src={memory.mainImage.url}
                          alt={memory.mainImage.altText || memory.title}
                          fill
                          className="object-cover grayscale-[15%] group-hover:grayscale-0 transition-all duration-300"
                        />
                      </div>
                    )}
                    <h4 className="text-lg text-ink group-hover:text-stamp transition-colors">{memory.title}</h4>
                    {memory.caption && <p className="text-ink/55 text-sm line-clamp-2 mt-1">{memory.caption}</p>}
                    {memory.date && <p className="hand text-ballpoint text-base mt-2">{formatDate(memory.date)}</p>}
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Events */}
      {featureFlags.events && (upcomingEvents.length > 0 || pastEvents.length > 0) && (
        <section className="section bg-paper">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl text-ink mb-8">Events</h2>

            {upcomingEvents.length > 0 && (
              <div className="mb-10">
                <h3 className="font-display uppercase text-sm tracking-widest text-ballpoint mb-3">Upcoming</h3>
                <Card variant="default" className="p-4 md:p-6">
                  {upcomingEvents.map((event: any, i: number) => (
                    <Link key={event.id} href={`/events/${event.slug}`} className="register-row group">
                      <span className="register-no">{String(i + 1).padStart(2, '0')}</span>
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <Calendar className="w-5 h-5 text-stamp shrink-0" />
                        <div className="min-w-0">
                          <p className="text-ink font-medium truncate group-hover:text-stamp transition-colors">{event.title}</p>
                          {event.location && (
                            <p className="text-ink/45 text-xs flex items-center gap-1"><MapPin className="w-3 h-3" />{event.location}</p>
                          )}
                        </div>
                        <span className="hand text-ballpoint text-lg ml-auto whitespace-nowrap">
                          {formatDate(event.startDate, { weekday: 'short', month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </Link>
                  ))}
                </Card>
              </div>
            )}

            {pastEvents.length > 0 && (
              <div>
                <h3 className="font-display uppercase text-sm tracking-widest text-ink/40 mb-3">Past Events</h3>
                <Card variant="default" className="p-4 md:p-6 opacity-75">
                  {pastEvents.map((event: any, i: number) => (
                    <Link key={event.id} href={`/events/${event.slug}`} className="register-row group">
                      <span className="register-no">{String(i + 1).padStart(2, '0')}</span>
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <Calendar className="w-5 h-5 text-ink/30 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-ink font-medium truncate">{event.title}</p>
                          {event.location && <p className="text-ink/40 text-xs">{event.location}</p>}
                        </div>
                        <span className="text-ink/40 text-sm ml-auto whitespace-nowrap">
                          {formatDate(event.startDate, { month: 'short', year: 'numeric' })}
                        </span>
                      </div>
                    </Link>
                  ))}
                </Card>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

// Main page component
export default async function MemberProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <MemberProfilePageContent slug={slug} />
      </main>
    </Suspense>
  );
}
