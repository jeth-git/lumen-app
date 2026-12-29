import { redirect } from 'next/navigation';
import { AuthScreen } from '@/components/auth-screen';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role === 'counselor') redirect('/counselor');
    if (user.role === 'admin') redirect('/admin');
    redirect('/guidance');
  }
  return <AuthScreen />;
}
