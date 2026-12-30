import { redirect } from 'next/navigation';
import { PortalShell } from '@/components/portal-shell';
import { tEn } from '@/components/i18n';
import { getCurrentUser } from '@/lib/auth';
import { readDb } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function CounselorLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/signin');
  if (user.role !== 'counselor') redirect(user.role === 'admin' ? '/admin' : '/guidance');

  const profile = readDb().counselors.find((c) => c.userId === user.id);
  const status = profile?.status || 'pending';
  const badge =
    status === 'verified'
      ? { label: tEn('cp_2fa_verified'), tone: 'green' as const }
      : status === 'rejected'
        ? { label: tEn('cp_2fa_rejected'), tone: 'red' as const }
        : { label: tEn('cp_2fa_pending'), tone: 'gold' as const };

  return (
    <PortalShell portal="counselor" user={{ name: user.name, email: user.email, avatar: user.avatar }} badge={badge}>
      {children}
    </PortalShell>
  );
}
