import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LandingPage } from '@/components/landing-page';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Lumen — Private AI Guidance & Verified Counseling',
  description:
    'Private guidance first: speak with Lumen AI in English, French or Pidgin under a protected nickname, then approve a concise case summary before meeting a verified counselor.',
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (user) {
    if (user.role === 'counselor') redirect('/counselor');
    if (user.role === 'admin') redirect('/admin');
    redirect('/guidance');
  }
  return <LandingPage />;
}
