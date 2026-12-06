import { LoadingScreen } from '@/components/ui';
import db from '@/lib/db-helpers';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { MusicGrid } from '@/components/sections';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

// Loading fallback
function Loading() {
  return <LoadingScreen message="Cueing up the tape..." />;
}

// Async component
async function MusicPageContent() {
  if (!(await isPublicFeatureEnabled('music'))) notFound();

  const [songs, albums] = await Promise.all([
    db.song.findMany({
      publicCache: true,
      where: { isPublic: true },
      include: {
        artwork: true,
        audioFile: true,
        album: { select: { title: true, slug: true } },
      },
      orderBy: [{ isFeatured: 'desc' }, { orderIndex: 'asc' }, { title: 'asc' }],
    }),
    db.album.findMany({
      publicCache: true,
      where: { isPublic: true },
      include: {
        artwork: true,
        songs: { where: { isPublic: true }, orderBy: { orderIndex: 'asc' } },
      },
      orderBy: [{ orderIndex: 'asc' }, { title: 'asc' }],
    }),
  ]);

  return (
    <MusicGrid
      songs={songs.map((s: any) => ({
        id: s.id,
        title: s.title,
        slug: s.slug,
        description: s.description || undefined,
        duration: s.duration || undefined,
        releaseDate: s.releaseDate || undefined,
        artwork: s.artwork || undefined,
        audioFile: s.audioFile || undefined,
        album: s.album || undefined,
        isFeatured: s.isFeatured,
        isPublic: s.isPublic,
      }))}
      albums={albums.map((a: any) => ({
        id: a.id,
        title: a.title,
        slug: a.slug,
        description: a.description || undefined,
        releaseDate: a.releaseDate || undefined,
        artwork: a.artwork || undefined,
        songs: a.songs,
      }))}
      title="Our Music"
      subtitle="Listen to our tracks and albums"
      showAlbums={true}
    />
  );
}

// Main page component
export default function MusicPage() {
  return (
    <Suspense fallback={<Loading />}>
      <main className="min-h-screen bg-paper">
        <MusicPageContent />
      </main>
    </Suspense>
  );
}
