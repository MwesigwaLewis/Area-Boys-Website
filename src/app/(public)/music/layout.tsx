import { FeatureGate } from '@/components/layout/FeatureGate';

export default function MusicLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate features={['music']}>{children}</FeatureGate>;
}
