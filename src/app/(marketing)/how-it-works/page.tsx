import type { Metadata } from 'next';
import { HowItWorksPage } from '@/components/how-it-works-page';

export const metadata: Metadata = {
  title: 'How It Works — Lumen',
  description:
    'See how Lumen carries context from private AI guidance to a consent-approved Case Summary, verified specialist booking, My Progress and Anonymous Circles.',
};

export default function Page() {
  return <HowItWorksPage />;
}
