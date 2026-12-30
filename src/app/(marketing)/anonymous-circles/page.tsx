import type { Metadata } from 'next';
import { AnonymousCirclesPage } from '@/components/anonymous-circles-page';

export const metadata: Metadata = {
  title: 'Anonymous Circles — Lumen',
  description:
    'Join small, counselor-moderated peer support circles under an auto-generated pseudonym—no real names, emails or AI chat history shared.',
};

export default function Page() {
  return <AnonymousCirclesPage />;
}
