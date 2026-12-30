'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ShieldUser } from 'lucide-react';
import { cn } from './ui';
import {
  CtaBanner,
  FilterChips,
  InfoTile,
  MarketingShell,
  SectionBadge,
  SmallAction,
  bodyLg,
  bodyMd,
  bodySm,
  btnGold,
  btnNightOutline,
  displayLg,
  headlineMd,
  inner,
  labelMd,
  monoSm,
  section,
  sectionBand,
  titleLg,
  useMarketingLang,
  type FilterOption,
  type MarketingLang,
} from './marketing';

type Specialist = {
  avatar: string;
  languages: string[];
  name: string;
  meta: string;
  bio: string;
  chips: string[];
  next: string;
};

type SpecialistsCopy = {
  badge: string;
  headline: string;
  subtitle: string;
  filterLabel: string;
  filters: FilterOption[];
  verified: string;
  book: string;
  specialists: Specialist[];
  vetting: {
    title: string;
    body: string;
    alt: string;
    tiles: Array<{ title: string; body: string }>;
  };
  cta: { title: string; body: string; start: string; secondary: string };
};

const COPY: Record<MarketingLang, SpecialistsCopy> = {
  en: {
    badge: 'Credential-reviewed · 2FA verified',
    headline: 'Verified counselors who meet you with context, not forms',
    subtitle:
      'Every specialist on Lumen completes credential review and two-factor authentication. When you book a 45-minute session, they receive only the Case Summary you approve.',
    filterLabel: 'Filter specialists by language',
    filters: [
      { id: 'all', label: 'All languages' },
      { id: 'en', label: 'English' },
      { id: 'fr', label: 'French' },
      { id: 'pidgin', label: 'Pidgin' },
    ],
    verified: '2FA Verified',
    book: 'Book session',
    specialists: [
      {
        avatar: '/avatars/amara.jpg',
        languages: ['en', 'pidgin'],
        name: 'Dr. Amara Okafor',
        meta: 'Academic & Career · Financial Stress · 9 yrs',
        bio: 'Helps university students and early-career professionals sort through exam pressure, career pivots, and financial decisions.',
        chips: ['EN', 'Pidgin', 'Text & Video'],
        next: 'Next: 14:30',
      },
      {
        avatar: '/avatars/jean-luc.jpg',
        languages: ['fr', 'en'],
        name: 'Jean-Luc Mbarga',
        meta: 'Stress & Burnout · Sleep & Habits · 7 yrs',
        bio: 'Focuses on workplace burnout, daily energy recovery, sleep routines, and navigating cultural transitions.',
        chips: ['FR', 'EN', 'Text & Video'],
        next: 'Next: 16:00',
      },
      {
        avatar: '/avatars/fatima.jpg',
        languages: ['en', 'fr'],
        name: 'Dr. Fatima Mansour',
        meta: 'Family & Grief · Emotional Wellbeing · 11 yrs',
        bio: 'Supports clients through family boundaries, bereavement, and emotional resilience with calm, structured care.',
        chips: ['EN', 'FR', 'Text & Video'],
        next: 'Next: 09:30',
      },
    ],
    vetting: {
      title: 'How Lumen vets and supports every specialist',
      body: 'Before a counselor appears in the directory, our Admin team verifies their license and enables mandatory two-factor authentication. Counselors never read your raw AI chat—they only see the Case Summary you approve.',
      alt: 'Lumen running on a tablet in soft morning daylight',
      tiles: [
        { title: '45-minute sessions', body: 'Available in text-only (Low-data) or video format.' },
        { title: 'Continuity notes', body: 'Shared action steps appear in My Progress after each session.' },
      ],
    },
    cta: {
      title: 'Ready to connect with a specialist?',
      body: 'Start with Lumen AI to prepare your Case Summary, or sign in as a verified counselor.',
      start: 'Start AI guidance',
      secondary: 'How it works',
    },
  },
  fr: {
    badge: 'Diplômes vérifiés · 2FA activée',
    headline: 'Des conseillers vérifiés qui vous accueillent avec votre contexte',
    subtitle:
      'Chaque spécialiste sur Lumen est vérifié par notre équipe et protégé par 2FA. Il ne reçoit que le résumé de dossier que vous approuvez.',
    filterLabel: 'Filtrer les spécialistes par langue',
    filters: [
      { id: 'all', label: 'Toutes les langues' },
      { id: 'en', label: 'Anglais' },
      { id: 'fr', label: 'Français' },
      { id: 'pidgin', label: 'Pidgin' },
    ],
    verified: 'Vérifié 2FA',
    book: 'Réserver',
    specialists: [
      {
        avatar: '/avatars/amara.jpg',
        languages: ['en', 'pidgin'],
        name: 'Dr Amara Okafor',
        meta: 'Études & carrière · Stress financier · 9 ans',
        bio: 'Aide les étudiants et les jeunes professionnels à démêler la pression des examens, les reconversions et les décisions financières.',
        chips: ['EN', 'Pidgin', 'Texte & vidéo'],
        next: 'Prochain : 14:30',
      },
      {
        avatar: '/avatars/jean-luc.jpg',
        languages: ['fr', 'en'],
        name: 'Jean-Luc Mbarga',
        meta: 'Stress & épuisement · Sommeil & habitudes · 7 ans',
        bio: 'Accompagne l’épuisement professionnel, la récupération d’énergie, les routines de sommeil et les transitions culturelles.',
        chips: ['FR', 'EN', 'Texte & vidéo'],
        next: 'Prochain : 16:00',
      },
      {
        avatar: '/avatars/fatima.jpg',
        languages: ['en', 'fr'],
        name: 'Dr Fatima Mansour',
        meta: 'Famille & deuil · Bien-être émotionnel · 11 ans',
        bio: 'Soutient les clients sur les limites familiales, le deuil et la résilience émotionnelle avec des soins calmes et structurés.',
        chips: ['EN', 'FR', 'Texte & vidéo'],
        next: 'Prochain : 09:30',
      },
    ],
    vetting: {
      title: 'Comment Lumen vérifie et soutient chaque spécialiste',
      body: 'Avant qu’un conseiller n’apparaisse dans l’annuaire, notre équipe Admin vérifie son diplôme et active l’authentification à deux facteurs obligatoire. Les conseillers ne lisent jamais votre conversation IA brute—ils ne voient que le résumé de dossier que vous approuvez.',
      alt: 'Lumen sur une tablette dans une douce lumière matinale',
      tiles: [
        { title: 'Séances de 45 minutes', body: 'Disponibles en texte uniquement (faible consommation) ou en vidéo.' },
        { title: 'Notes de suivi', body: 'Les étapes partagées apparaissent dans Mes progrès après chaque séance.' },
      ],
    },
    cta: {
      title: 'Prêt à échanger avec un spécialiste ?',
      body: 'Commencez avec Lumen IA pour préparer votre résumé de dossier, ou connectez-vous comme conseiller vérifié.',
      start: 'Démarrer l’orientation IA',
      secondary: 'Comment ça marche',
    },
  },
  pidgin: {
    badge: 'Credential-reviewed · 2FA verified',
    headline: 'Verified counselors wey go meet you with context, no long forms',
    subtitle:
      'Every specialist for Lumen don pass credential check and 2FA. When you book 45-minute session, dem go only see the Case Summary wey you approve.',
    filterLabel: 'Filter specialists by language',
    filters: [
      { id: 'all', label: 'All languages' },
      { id: 'en', label: 'English' },
      { id: 'fr', label: 'French' },
      { id: 'pidgin', label: 'Pidgin' },
    ],
    verified: '2FA Verified',
    book: 'Book session',
    specialists: [
      {
        avatar: '/avatars/amara.jpg',
        languages: ['en', 'pidgin'],
        name: 'Dr. Amara Okafor',
        meta: 'Academic & Career · Financial Stress · 9 yrs',
        bio: 'Dey help university students and early-career people sort exam pressure, career change, and money decisions.',
        chips: ['EN', 'Pidgin', 'Text & Video'],
        next: 'Next: 14:30',
      },
      {
        avatar: '/avatars/jean-luc.jpg',
        languages: ['fr', 'en'],
        name: 'Jean-Luc Mbarga',
        meta: 'Stress & Burnout · Sleep & Habits · 7 yrs',
        bio: 'Dey focus on workplace burnout, daily energy recovery, sleep routine, and cultural transitions.',
        chips: ['FR', 'EN', 'Text & Video'],
        next: 'Next: 16:00',
      },
      {
        avatar: '/avatars/fatima.jpg',
        languages: ['en', 'fr'],
        name: 'Dr. Fatima Mansour',
        meta: 'Family & Grief · Emotional Wellbeing · 11 yrs',
        bio: 'Dey support clients with family boundaries, loss, and emotional strength through calm, structured care.',
        chips: ['EN', 'FR', 'Text & Video'],
        next: 'Next: 09:30',
      },
    ],
    vetting: {
      title: 'How Lumen dey check and support every specialist',
      body: 'Before counselor show for directory, our Admin team dey verify their license and turn on mandatory two-factor authentication. Counselors no dey ever read your raw AI chat—na only the Case Summary wey you approve dem dey see.',
      alt: 'Lumen dey run for tablet inside soft morning light',
      tiles: [
        { title: '45-minute sessions', body: 'You fit take am as text only (Low-data) or video.' },
        { title: 'Continuity notes', body: 'Shared action steps dey show for My Progress after each session.' },
      ],
    },
    cta: {
      title: 'You ready to connect with specialist?',
      body: 'Start with Lumen AI to prepare your Case Summary, or sign in as verified counselor.',
      start: 'Start AI guidance',
      secondary: 'How e dey work',
    },
  },
};

const chipClass = 'rounded-full bg-mid px-2 py-1 font-mono text-[12px] leading-4 font-medium text-ink-soft';

export function CounselorsPage() {
  const [lang, setLang] = useMarketingLang();
  const [filter, setFilter] = useState('all');
  const c = COPY[lang];
  const visible = c.specialists.filter((s) => filter === 'all' || s.languages.includes(filter));

  return (
    <MarketingShell testId="counselors" active="specialists" lang={lang} onLangChange={setLang}>
      <section className={section}>
        <div className={cn(inner, 'flex flex-col items-start gap-4')}>
          <SectionBadge icon={ShieldUser}>{c.badge}</SectionBadge>
          <h1 id="sp-headline" className={cn(displayLg, 'text-ink')}>
            {c.headline}
          </h1>
          <p id="sp-subtitle" className={cn(bodyLg, 'max-w-prose text-pretty text-ink-soft')}>
            {c.subtitle}
          </p>
          <FilterChips
            ariaLabel={c.filterLabel}
            testId="specialist-filters"
            options={c.filters}
            value={filter}
            onChange={setFilter}
          />
        </div>
      </section>

      <section className={sectionBand}>
        <div id="specialists-grid" className={cn(inner, 'grid grid-cols-1 items-stretch gap-6 md:grid-cols-3')}>
          {visible.map((s) => (
            <article key={s.name} className="flex h-full flex-col gap-4 rounded-xl border border-line bg-card p-6">
              <div className="flex items-center justify-between gap-2">
                <img
                  src={s.avatar}
                  alt={s.name}
                  className="h-14 w-14 shrink-0 rounded-full border border-line object-cover"
                />
                <span className={cn('rounded-full bg-green-bg px-2 py-1 text-green-ink', labelMd)}>{c.verified}</span>
              </div>
              <div className="flex flex-col gap-1">
                <h2 className={cn(titleLg, 'text-ink')}>{s.name}</h2>
                <span className={cn(bodySm, 'text-ink-soft')}>{s.meta}</span>
              </div>
              <p className={cn(bodyMd, 'flex-1 text-pretty text-ink')}>{s.bio}</p>
              <div className="flex flex-wrap gap-1">
                {s.chips.map((chip) => (
                  <span key={chip} className={chipClass}>
                    {chip}
                  </span>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                <span className={cn(monoSm, 'text-ink-soft')}>{s.next}</span>
                <SmallAction href="/signin">{c.book}</SmallAction>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={section}>
        <div className={cn(inner, 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12')}>
          <div className="lg:col-span-5">
            <img
              src="/landing/low-data.jpg"
              alt={c.vetting.alt}
              className="h-64 w-full rounded-xl border border-line object-cover"
            />
          </div>
          <div className="flex flex-col gap-4 lg:col-span-7">
            <h2 className={cn(headlineMd, 'text-balance text-ink')}>{c.vetting.title}</h2>
            <p className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>{c.vetting.body}</p>
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              {c.vetting.tiles.map((tile) => (
                <InfoTile key={tile.title} title={tile.title}>
                  {tile.body}
                </InfoTile>
              ))}
            </div>
          </div>
        </div>
      </section>

      <CtaBanner title={c.cta.title} body={c.cta.body}>
        <Link href="/signin" className={cn('inline-flex min-h-[40px] px-6', btnGold)}>
          {c.cta.start}
        </Link>
        <Link href="/how-it-works" className={cn('inline-flex min-h-[40px] px-6', btnNightOutline)}>
          {c.cta.secondary}
        </Link>
      </CtaBanner>
    </MarketingShell>
  );
}
