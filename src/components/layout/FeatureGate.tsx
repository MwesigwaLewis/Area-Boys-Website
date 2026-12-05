import { notFound } from 'next/navigation';
import { isPublicFeatureEnabled } from '@/lib/public-site-config';

export async function FeatureGate({
  features,
  children,
}: {
  features: string[];
  children: React.ReactNode;
}) {
  const enabled = await Promise.all(features.map(isPublicFeatureEnabled));
  if (enabled.some((featureEnabled) => !featureEnabled)) notFound();

  return children;
}
