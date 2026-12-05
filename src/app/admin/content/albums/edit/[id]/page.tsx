import { AdminContentEditor } from '@/components/forms/AdminContentEditor';

export default async function EditAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminContentEditor kind="albums" id={id} />;
}
