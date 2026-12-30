import type { Metadata } from 'next';
import { SupportAreasPage } from '@/components/support-areas-page';

export const metadata: Metadata = {
  title: 'Support Areas — Lumen',
  description:
    'Explore eight everyday support areas—emotional wellbeing, academic and career, family, burnout, grief, finances, identity and sleep—with AI guidance and verified counselors.',
};

export default function Page() {
  return <SupportAreasPage />;
}
