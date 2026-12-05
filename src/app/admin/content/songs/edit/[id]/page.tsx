import { AdminContentEditor } from '@/components/forms/AdminContentEditor';

export default async function EditSongPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminContentEditor kind="songs" id={id} />;
}
