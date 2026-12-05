import { FeatureGate } from '@/components/layout/FeatureGate';

export default function StoryLayout({ children }: { children: React.ReactNode }) {
  return <FeatureGate features={['story']}>{children}</FeatureGate>;
}
