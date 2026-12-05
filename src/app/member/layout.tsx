import { MemberSidebar } from '@/components/layout';

export default function MemberLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper lg:flex">
      <MemberSidebar />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
