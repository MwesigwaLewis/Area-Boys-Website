import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { userStorage } from '@/lib/storage';
import { PublishedMemoriesList } from '@/components/member/PublishedMemoriesList';

export default async function MemberMemoriesPage() {
  const session = await auth();
  if (!session?.user) redirect('/member/login');
  if (session.user.role !== 'MEMBER') redirect('/admin/dashboard');

  const user = await userStorage.findById(session.user.id);

  return <PublishedMemoriesList canUploadMemories={Boolean(user && user.canUploadMemories !== false)} />;
}
