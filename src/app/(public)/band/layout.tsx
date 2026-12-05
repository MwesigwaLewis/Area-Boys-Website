import { FeatureGate } from '@/components/layout/FeatureGate';

export default function BandLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate features={['band', 'member_profiles']}>{children}</FeatureGate>;
}
