import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Camera } from 'lucide-react';
import { auth } from '@/lib/auth';
import { userStorage } from '@/lib/storage';
import { Button, Card } from '@/components/ui';
import { MemberMemoryUploadForm } from '@/components/forms/MemberMemoryUploadForm';

export default async function MemberMemoryUploadPage() {
  const session = await auth();
  if (!session?.user) redirect('/member/login');
  if (session.user.role !== 'MEMBER') redirect('/admin/dashboard');

  const user = await userStorage.findById(session.user.id);
  if (!user || user.canUploadMemories === false) {
    return (
      <main className="px-4 py-10 md:px-8">
        <Card className="mx-auto max-w-2xl p-8 text-center">
          <Camera className="mx-auto mb-4 h-10 w-10 text-stamp" />
          <h1 className="font-display text-2xl text-ink">Memory uploads are unavailable</h1>
          <p className="mt-3 text-sm text-ink/60">
            Your memory upload permission is currently disabled. Contact an administrator if you think this is a mistake.
          </p>
          <Button className="mt-6" asChild>
            <Link href="/member/dashboard">Back to dashboard</Link>
          </Button>
        </Card>
      </main>
    );
  }

  return <MemberMemoryUploadForm />;
}
