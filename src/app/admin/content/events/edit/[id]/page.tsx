import { AdminContentEditor } from '@/components/forms/AdminContentEditor';

export default async function EditEventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminContentEditor kind="events" id={id} />;
}
