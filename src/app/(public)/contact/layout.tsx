import { FeatureGate } from '@/components/layout/FeatureGate';

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate features={['contact']}>{children}</FeatureGate>;
}
