import { AdminContentEditor } from '@/components/forms/AdminContentEditor';

export default async function EditMemoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminContentEditor kind="memories" id={id} />;
}
