import type { Metadata } from 'next';
import { BecomeACounselorPage } from '@/components/become-a-counselor-page';

export const metadata: Metadata = {
  title: 'Become a Counselor — Lumen',
  description:
    'Set your own rate and schedule, guide clients with consent-approved AI Case Summaries, and get approved as a verified Lumen counselor in as little as three days.',
};

export default function Page() {
  return <BecomeACounselorPage />;
}
