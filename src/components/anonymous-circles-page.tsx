'use client';

import { useState } from 'react';
import Link from 'next/link';
import { UsersRound } from 'lucide-react';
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

type Circle = {
  topic: string;
  topicLabel: string;
  time: string;
  name: string;
  body: string;
  host: string;
  langs: string;
  seats: string;
};

type CirclesCopy = {
  badge: string;
  headline: string;
  subtitle: string;
  filterLabel: string;
  filters: FilterOption[];
  reserve: string;
  circles: Circle[];
  safety: {
    title: string;
    body: string;
    alt: string;
    tiles: Array<{ title: string; body: string }>;
  };
  cta: { title: string; body: string; start: string; secondary: string };
};

const COPY: Record<MarketingLang, CirclesCopy> = {
  en: {
    badge: 'Pseudonym-only · Counselor-moderated',
    headline: 'Peer support circles without sharing your name',
    subtitle:
      'Join small, counselor-moderated group sessions around shared life challenges. Every participant appears only as an auto-generated pseudonym—never your real name or profile.',
    filterLabel: 'Filter circles by topic',
    filters: [
      { id: 'all', label: 'All circles' },
      { id: 'academic', label: 'Academic & Career' },
      { id: 'stress', label: 'Stress & Burnout' },
      { id: 'family', label: 'Family & Grief' },
      { id: 'sleep', label: 'Sleep & Habits' },
    ],
    reserve: 'Reserve seat',
    circles: [
      {
        topic: 'academic',
        topicLabel: 'Academic & Career',
        time: 'Tue · 18:00 UTC',
        name: 'Exam Pressure & Focus Circle',
        body: 'Structured check-in for students and early-career members managing study overload, deadlines, and performance worry.',
        host: 'Host: Dr. Amara Okafor',
        langs: 'EN / Pidgin',
        seats: '7 of 12 seats open · AmberFinch-19',
      },
      {
        topic: 'stress',
        topicLabel: 'Stress & Burnout',
        time: 'Wed · 19:00 UTC',
        name: 'Burnout Recovery & Boundaries',
        body: 'Practical peer space for rebuilding daily energy, setting work limits, and sharing small recovery wins without pressure.',
        host: 'Host: Jean-Luc Mbarga',
        langs: 'FR / EN',
        seats: '5 of 10 seats open · QuietCedar-42',
      },
      {
        topic: 'family',
        topicLabel: 'Family & Grief',
        time: 'Thu · 17:30 UTC',
        name: 'Grief, Change & Family Care',
        body: 'A calm, moderated circle for navigating bereavement, caregiving fatigue, and shifting family expectations.',
        host: 'Host: Dr. Fatima Mansour',
        langs: 'EN / FR',
        seats: '4 of 8 seats open · WarmRiver-08',
      },
      {
        topic: 'sleep',
        topicLabel: 'Sleep & Habits',
        time: 'Sat · 20:00 UTC',
        name: 'Evening Wind-Down & Sleep Reset',
        body: 'Gentle weekend reflection on sleep routines, late-night rumination, and steady habits for the week ahead.',
        host: 'Host: Jean-Luc Mbarga',
        langs: 'EN / FR',
        seats: '6 of 12 seats open · StillLantern-31',
      },
    ],
    safety: {
      title: 'Built for safety, never public profiles',
      body: 'When you enter a circle, Lumen assigns a fresh pseudonym such as AmberFinch-19. Other members never see your real name, email, or AI chat history, and a verified counselor guides every room.',
      alt: 'Supportive peer circle seated in warm daylight',
      tiles: [
        { title: 'Zero-identity rooms', body: 'Text-first participation works on low-bandwidth connections.' },
        { title: 'Active moderation', body: 'Counselors keep discussions respectful, focused, and confidential.' },
      ],
    },
    cta: {
      title: 'Ready to join a circle—or start privately?',
      body: 'Begin with Lumen AI guidance anytime, or sign in to reserve a seat with your pseudonym.',
      start: 'Start AI guidance',
      secondary: 'Meet our specialists',
    },
  },
  fr: {
    badge: 'Pseudonyme uniquement · Modéré par un conseiller',
    headline: 'Des cercles de soutien entre pairs sans partager votre nom',
    subtitle:
      'Rejoignez de petits groupes modérés par un conseiller. Chaque participant apparaît uniquement sous un pseudonyme généré automatiquement.',
    filterLabel: 'Filtrer les cercles par sujet',
    filters: [
      { id: 'all', label: 'Tous les cercles' },
      { id: 'academic', label: 'Études & carrière' },
      { id: 'stress', label: 'Stress & épuisement' },
      { id: 'family', label: 'Famille & deuil' },
      { id: 'sleep', label: 'Sommeil & habitudes' },
    ],
    reserve: 'Réserver ma place',
    circles: [
      {
        topic: 'academic',
        topicLabel: 'Études & carrière',
        time: 'Mar · 18:00 UTC',
        name: 'Cercle pression des examens & concentration',
        body: 'Point structuré pour les étudiants et jeunes actifs confrontés à la surcharge d’études, aux échéances et à l’angoisse de performance.',
        host: 'Animation : Dr Amara Okafor',
        langs: 'EN / Pidgin',
        seats: '7 places libres sur 12 · AmberFinch-19',
      },
      {
        topic: 'stress',
        topicLabel: 'Stress & épuisement',
        time: 'Mer · 19:00 UTC',
        name: 'Burnout : récupérer & poser des limites',
        body: 'Espace entre pairs pour reconstruire son énergie, poser des limites au travail et partager de petites victoires sans pression.',
        host: 'Animation : Jean-Luc Mbarga',
        langs: 'FR / EN',
        seats: '5 places libres sur 10 · QuietCedar-42',
      },
      {
        topic: 'family',
        topicLabel: 'Famille & deuil',
        time: 'Jeu · 17:30 UTC',
        name: 'Deuil, changement & soins familiaux',
        body: 'Un cercle calme et modéré pour traverser le deuil, la fatigue du proche aidant et l’évolution des attentes familiales.',
        host: 'Animation : Dr Fatima Mansour',
        langs: 'EN / FR',
        seats: '4 places libres sur 8 · WarmRiver-08',
      },
      {
        topic: 'sleep',
        topicLabel: 'Sommeil & habitudes',
        time: 'Sam · 20:00 UTC',
        name: 'Rituel du soir & sommeil retrouvé',
        body: 'Réflexion douce du week-end sur les routines de sommeil, les ruminations nocturnes et des habitudes stables pour la semaine à venir.',
        host: 'Animation : Jean-Luc Mbarga',
        langs: 'EN / FR',
        seats: '6 places libres sur 12 · StillLantern-31',
      },
    ],
    safety: {
      title: 'Conçu pour la sécurité, jamais pour des profils publics',
      body: 'Quand vous entrez dans un cercle, Lumen vous attribue un nouveau pseudonyme comme AmberFinch-19. Les autres membres ne voient jamais votre vrai nom, votre e-mail ou votre historique de conversation IA, et un conseiller vérifié guide chaque salle.',
      alt: 'Cercle de soutien entre pairs assis dans une lumière chaleureuse',
      tiles: [
        { title: 'Salles sans identité', body: 'La participation par écrit fonctionne sur les connexions à faible débit.' },
        { title: 'Modération active', body: 'Les conseillers gardent les échanges respectueux, ciblés et confidentiels.' },
      ],
    },
    cta: {
      title: 'Prêt à rejoindre un cercle—ou à commencer en privé ?',
      body: 'Commencez avec Lumen IA à tout moment, ou connectez-vous pour réserver votre place sous pseudonyme.',
      start: 'Démarrer l’orientation IA',
      secondary: 'Rencontrer nos spécialistes',
    },
  },
  pidgin: {
    badge: 'Pseudonym only · Counselor-moderated',
    headline: 'Peer support circles wey you no need share your real name',
    subtitle:
      'Join small group sessions wey verified counselor dey guide. Everybody go only show with auto-generated pseudonym—nobody go see your real name.',
    filterLabel: 'Filter circles by topic',
    filters: [
      { id: 'all', label: 'All circles' },
      { id: 'academic', label: 'School & career' },
      { id: 'stress', label: 'Stress & burnout' },
      { id: 'family', label: 'Family & grief' },
      { id: 'sleep', label: 'Sleep & habits' },
    ],
    reserve: 'Reserve seat',
    circles: [
      {
        topic: 'academic',
        topicLabel: 'School & career',
        time: 'Tue · 18:00 UTC',
        name: 'Exam Pressure & Focus Circle',
        body: 'Structured check-in for students and early-career people wey dey manage too much study, deadlines, and worry about performance.',
        host: 'Host: Dr. Amara Okafor',
        langs: 'EN / Pidgin',
        seats: '7 of 12 seats open · AmberFinch-19',
      },
      {
        topic: 'stress',
        topicLabel: 'Stress & burnout',
        time: 'Wed · 19:00 UTC',
        name: 'Burnout Recovery & Boundaries',
        body: 'Practical peer space for rebuild daily energy, set work limits, and share small wins without pressure.',
        host: 'Host: Jean-Luc Mbarga',
        langs: 'FR / EN',
        seats: '5 of 10 seats open · QuietCedar-42',
      },
      {
        topic: 'family',
        topicLabel: 'Family & grief',
        time: 'Thu · 17:30 UTC',
        name: 'Grief, Change & Family Care',
        body: 'Calm, moderated circle for navigate loss, caregiving tiredness, and changing family expectations.',
        host: 'Host: Dr. Fatima Mansour',
        langs: 'EN / FR',
        seats: '4 of 8 seats open · WarmRiver-08',
      },
      {
        topic: 'sleep',
        topicLabel: 'Sleep & habits',
        time: 'Sat · 20:00 UTC',
        name: 'Evening Wind-Down & Sleep Reset',
        body: 'Gentle weekend reflection on sleep routine, late-night thinking, and steady habits for the week wey dey come.',
        host: 'Host: Jean-Luc Mbarga',
        langs: 'EN / FR',
        seats: '6 of 12 seats open · StillLantern-31',
      },
    ],
    safety: {
      title: 'Built for safety, no public profile',
      body: 'When you enter circle, Lumen go assign fresh pseudonym like AmberFinch-19. Other members no go ever see your real name, email, or AI chat history, and verified counselor dey guide every room.',
      alt: 'Supportive peer circle wey sit down inside warm daylight',
      tiles: [
        { title: 'Zero-identity rooms', body: 'Text-first participation dey work on low-bandwidth connection.' },
        { title: 'Active moderation', body: 'Counselors dey keep discussion respectful, focused, and confidential.' },
      ],
    },
    cta: {
      title: 'You ready to join circle—or start privately?',
      body: 'Begin with Lumen AI guidance anytime, or sign in to reserve seat with your pseudonym.',
      start: 'Start AI guidance',
      secondary: 'Meet our specialists',
    },
  },
};

const chipClass = 'rounded-full bg-mid px-2 py-1 font-mono text-[12px] leading-4 font-medium text-ink-soft';

export function AnonymousCirclesPage() {
  const [lang, setLang] = useMarketingLang();
  const [filter, setFilter] = useState('all');
  const c = COPY[lang];
  const visible = c.circles.filter((circle) => filter === 'all' || circle.topic === filter);

  return (
    <MarketingShell testId="anonymous-circles" active="circles" lang={lang} onLangChange={setLang}>
      <section className={section}>
        <div className={cn(inner, 'flex flex-col items-start gap-4')}>
          <SectionBadge icon={UsersRound}>{c.badge}</SectionBadge>
          <h1 id="ac-headline" className={cn(displayLg, 'text-ink')}>
            {c.headline}
          </h1>
          <p id="ac-subtitle" className={cn(bodyLg, 'max-w-prose text-pretty text-ink-soft')}>
            {c.subtitle}
          </p>
          <FilterChips
            ariaLabel={c.filterLabel}
            testId="circle-filters"
            options={c.filters}
            value={filter}
            onChange={setFilter}
          />
        </div>
      </section>

      <section className={sectionBand}>
        <div id="circles-grid" className={cn(inner, 'grid grid-cols-1 items-stretch gap-6 md:grid-cols-2')}>
          {visible.map((circle) => (
            <article key={circle.name} className="flex h-full flex-col gap-4 rounded-xl border border-line bg-card p-6">
              <div className="flex flex-1 flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={cn('rounded-full bg-gold-soft px-2 py-1 text-gold-ink', labelMd)}>
                    {circle.topicLabel}
                  </span>
                  <span className={cn(monoSm, 'text-ink-soft')}>{circle.time}</span>
                </div>
                <h2 className={cn(titleLg, 'text-ink')}>{circle.name}</h2>
                <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{circle.body}</p>
                <div className="flex flex-wrap items-center gap-1 pt-1">
                  <span className={chipClass}>{circle.host}</span>
                  <span className={chipClass}>{circle.langs}</span>
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                <span className={cn(monoSm, 'text-ink-soft')}>{circle.seats}</span>
                <SmallAction href="/signin">{c.reserve}</SmallAction>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={section}>
        <div className={cn(inner, 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12')}>
          <div className="lg:col-span-5">
            <img
              src="/landing/circles.jpg"
              alt={c.safety.alt}
              className="h-64 w-full rounded-xl border border-line object-cover"
            />
          </div>
          <div className="flex flex-col gap-4 lg:col-span-7">
            <h2 className={cn(headlineMd, 'text-balance text-ink')}>{c.safety.title}</h2>
            <p className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>{c.safety.body}</p>
            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              {c.safety.tiles.map((tile) => (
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
        <Link href="/counselors" className={cn('inline-flex min-h-[40px] px-6', btnNightOutline)}>
          {c.cta.secondary}
        </Link>
      </CtaBanner>
    </MarketingShell>
  );
}
