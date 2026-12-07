import { PerformanceForm } from '@/components/admin/PerformanceForm';

export default async function EditPerformancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PerformanceForm performanceId={id} />;
}
