import { AdminContentEditor } from '@/components/forms/AdminContentEditor';

export default async function EditUpdatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AdminContentEditor kind="updates" id={id} />;
}
