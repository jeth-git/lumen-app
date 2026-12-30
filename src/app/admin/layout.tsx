import { redirect } from 'next/navigation';
import { PortalShell } from '@/components/portal-shell';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/signin');
  if (user.role !== 'admin') redirect(user.role === 'counselor' ? '/counselor' : '/guidance');

  return (
    <PortalShell portal="admin" user={{ name: user.name, email: user.email, avatar: user.avatar }}>
      {children}
    </PortalShell>
  );
}
