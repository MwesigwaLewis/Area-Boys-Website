import { FeatureGate } from '@/components/layout/FeatureGate';

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate features={['events']}>{children}</FeatureGate>;
}
