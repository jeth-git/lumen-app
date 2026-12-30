import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthScreen } from '@/components/auth-screen';
import { getCurrentUser } from '@/lib/auth';
import type { Role } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in — Lumen',
  description: 'Sign in to the Lumen client workspace, the Counselor Portal or the Admin Panel.',
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; apply?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) {
    if (user.role === 'counselor') redirect('/counselor');
    if (user.role === 'admin') redirect('/admin');
    redirect('/guidance');
  }

  const { role, apply } = await searchParams;
  const initialRole: Role = role === 'counselor' || role === 'admin' ? role : 'client';
  return <AuthScreen initialRole={initialRole} initialApply={apply === '1'} />;
}
