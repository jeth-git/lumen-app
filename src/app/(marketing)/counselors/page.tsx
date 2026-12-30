import type { Metadata } from 'next';
import { CounselorsPage } from '@/components/counselors-page';

export const metadata: Metadata = {
  title: 'Specialists — Lumen',
  description:
    'Meet credential-reviewed, 2FA-verified Lumen counselors in English, French and Pidgin, and see how consent-approved Case Summaries prepare every 45-minute session.',
};

export default function Page() {
  return <CounselorsPage />;
}
