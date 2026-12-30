import { redirect } from 'next/navigation';
import { WorkspaceProvider } from '@/components/workspace-provider';
import { WorkspaceShell } from '@/components/workspace-shell';
import { getCurrentUser, sanitizeUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function ClientLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/signin');
  if (user.role !== 'client') redirect(user.role === 'counselor' ? '/counselor' : '/admin');
  return (
    <WorkspaceProvider initialUser={sanitizeUser(user)}>
      <WorkspaceShell>{children}</WorkspaceShell>
    </WorkspaceProvider>
  );
}
