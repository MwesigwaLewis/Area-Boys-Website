import { FeatureGate } from '@/components/layout/FeatureGate';

export default function MemoriesLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate features={['memories']}>{children}</FeatureGate>;
}
