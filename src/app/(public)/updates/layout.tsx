import { FeatureGate } from '@/components/layout/FeatureGate';

export default function UpdatesLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate features={['updates']}>{children}</FeatureGate>;
}
