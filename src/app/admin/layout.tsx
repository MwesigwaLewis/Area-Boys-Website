import { AdminSidebar } from '@/components/layout';

/**
 * Wraps every page under /admin (dashboard, content management, members,
 * media, settings). /admin/login is NOT wrapped by this — it lives in the
 * (auth) route group, a separate directory branch, so it correctly renders
 * without the sidebar even though its URL starts with /admin.
 *
 * Auth is enforced server-side by middleware.ts before any of this ever
 * renders; individual pages' client-side useSession() checks are a
 * secondary safety net, not the primary gate.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper lg:flex">
      <AdminSidebar />
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
