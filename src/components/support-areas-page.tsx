'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BatteryWarning,
  Brain,
  Compass,
  GraduationCap,
  Heart,
  Languages,
  LayoutGrid,
  Moon,
  Signal,
  UsersRound,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { cn } from './ui';
import {
  CtaBanner,
  FilterChips,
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

type AreaCopy = { name: string; tag: string; body: string; starter: string; lead: string };

type AreasCopy = {
  badge: string;
  headline: string;
  subtitle: string;
  filterLabel: string;
  filters: FilterOption[];
  starterPrefix: string;
  starterSuffix: string;
  leadPrefix: string;
  startTopic: string;
  areas: AreaCopy[];
  band: { title: string; body: string; langs: string; lowData: string; alt: string };
  cta: { title: string; body: string; start: string; secondary: string };
};

const AREA_META: Array<{ group: string; icon: LucideIcon; gold?: boolean }> = [
  { group: 'emotional', icon: Brain },
  { group: 'work', icon: GraduationCap, gold: true },
  { group: 'life', icon: UsersRound },
  { group: 'work', icon: BatteryWarning },
  { group: 'emotional', icon: Heart },
  { group: 'work', icon: Wallet },
  { group: 'life', icon: Compass },
  { group: 'emotional', icon: Moon },
];

const COPY: Record<MarketingLang, AreasCopy> = {
  en: {
    badge: '8 structured counseling topics',
    headline: 'Eight everyday areas where Lumen meets you',
    subtitle:
      'Begin privately with AI guidance on any topic below, then match with a verified specialist or moderated Anonymous Circle whenever you choose.',
    filterLabel: 'Filter support areas',
    filters: [
      { id: 'all', label: 'All areas (8)' },
      { id: 'emotional', label: 'Emotional & daily health' },
      { id: 'work', label: 'Work, study & finances' },
      { id: 'life', label: 'Relationships & identity' },
    ],
    starterPrefix: 'Starter: “',
    starterSuffix: '”',
    leadPrefix: 'Lead:',
    startTopic: 'Start topic',
    areas: [
      {
        name: 'Emotional wellbeing',
        tag: 'AI · 1:1 · Circle',
        body: 'Unpack anxious thoughts, low mood, or overwhelming weeks with calm grounding prompts and counselor support.',
        starter: 'I feel stretched thin this month and need help sorting my thoughts.',
        lead: 'Dr. Fatima Mansour',
      },
      {
        name: 'Academic & career',
        tag: 'AI · 1:1 · Circle',
        body: 'Navigate exam pressure, degree choices, or early-career transitions alongside specialists who know the path.',
        starter: 'Final-year exams and family expectations are weighing on me.',
        lead: 'Dr. Amara Okafor',
      },
      {
        name: 'Family & relationships',
        tag: 'AI · 1:1',
        body: 'Work through household tension, partner communication, or healthy boundaries in a private space.',
        starter: 'I want to set clearer boundaries at home without creating conflict.',
        lead: 'Dr. Fatima Mansour',
      },
      {
        name: 'Stress & burnout',
        tag: 'AI · 1:1 · Circle',
        body: 'Spot early exhaustion signals, untangle workload demands, and build realistic recovery steps.',
        starter: 'Even after weekends, I still wake up feeling drained.',
        lead: 'Jean-Luc Mbarga',
      },
      {
        name: 'Grief & loss',
        tag: 'AI · 1:1',
        body: 'Process bereavement or sudden life changes gently, with access to grief-trained counselors when ready.',
        starter: 'I lost someone close recently and do not know how to talk about it.',
        lead: 'Dr. Fatima Mansour',
      },
      {
        name: 'Financial stress',
        tag: 'AI · 1:1',
        body: 'Separate immediate money anxiety from longer-term decisions with calm, step-by-step reflection.',
        starter: 'Money worries are keeping me up at night and affecting my focus.',
        lead: 'Dr. Amara Okafor',
      },
      {
        name: 'Identity & belonging',
        tag: 'AI · 1:1 · Circle',
        body: 'Reflect on cultural transitions, personal values, or feeling out of place in 1:1 care or moderated circles.',
        starter: 'Moving to a new city has left me feeling disconnected.',
        lead: 'Jean-Luc Mbarga',
      },
      {
        name: 'Sleep & habits',
        tag: 'AI · 1:1',
        body: 'Build steadier rest, evening wind-down routines, and sustainable daily habits around your schedule.',
        starter: 'My sleep schedule is irregular and I want a calmer routine.',
        lead: 'Jean-Luc Mbarga',
      },
    ],
    band: {
      title: 'Every topic works in EN, FR, and Pidgin—with Low-data mode',
      body: 'You never have to translate what you are feeling to fit a system. Switch languages anytime or toggle Low-data mode to keep every session fast and text-first.',
      langs: 'EN · FR · Pidgin',
      lowData: 'Low-data mode built in',
      alt: 'Lumen running on a tablet in soft morning daylight',
    },
    cta: {
      title: 'Not sure which area fits best?',
      body: 'Start typing in your own words with Lumen AI and it will help organize your thoughts.',
      start: 'Start AI guidance',
      secondary: 'How it works',
    },
  },
  fr: {
    badge: '8 sujets d’accompagnement structurés',
    headline: 'Huit domaines du quotidien où Lumen vous accompagne',
    subtitle:
      'Commencez en privé avec Lumen IA sur le sujet de votre choix, puis consultez un spécialiste vérifié ou rejoignez un Cercle Anonyme.',
    filterLabel: 'Filtrer les domaines d’accompagnement',
    filters: [
      { id: 'all', label: 'Tous les domaines (8)' },
      { id: 'emotional', label: 'Émotions & quotidien' },
      { id: 'work', label: 'Travail, études & finances' },
      { id: 'life', label: 'Relations & identité' },
    ],
    starterPrefix: 'Amorce : « ',
    starterSuffix: ' »',
    leadPrefix: 'Référent :',
    startTopic: 'Ouvrir le sujet',
    areas: [
      {
        name: 'Bien-être émotionnel',
        tag: 'IA · 1:1 · Cercle',
        body: 'Déposez vos pensées anxieuses, votre humeur basse ou vos semaines débordantes grâce à des exercices d’ancrage apaisants et un accompagnement par un conseiller.',
        starter: 'Je me sens débordé ce mois-ci et j’ai besoin d’aide pour y voir clair.',
        lead: 'Dr Fatima Mansour',
      },
      {
        name: 'Études & carrière',
        tag: 'IA · 1:1 · Cercle',
        body: 'Appréhendez la pression des examens, les choix de filière ou les débuts de carrière avec des spécialistes qui connaissent le parcours.',
        starter: 'Les examens de fin d’année et les attentes familiales me pèsent.',
        lead: 'Dr Amara Okafor',
      },
      {
        name: 'Famille & relations',
        tag: 'IA · 1:1',
        body: 'Travaillez les tensions familiales, la communication dans le couple ou les limites saines dans un espace privé.',
        starter: 'Je veux poser des limites plus claires à la maison sans créer de conflit.',
        lead: 'Dr Fatima Mansour',
      },
      {
        name: 'Stress & épuisement',
        tag: 'IA · 1:1 · Cercle',
        body: 'Repérez les premiers signes d’épuisement, démêlez les exigences de la charge de travail et construisez des étapes de récupération réalistes.',
        starter: 'Même après les week-ends, je me lève encore vidé.',
        lead: 'Jean-Luc Mbarga',
      },
      {
        name: 'Deuil & perte',
        tag: 'IA · 1:1',
        body: 'Traversez doucement un deuil ou un changement soudain, avec accès à des conseillers formés au deuil quand vous le souhaitez.',
        starter: 'J’ai perdu quelqu’un de proche récemment et je ne sais pas comment en parler.',
        lead: 'Dr Fatima Mansour',
      },
      {
        name: 'Stress financier',
        tag: 'IA · 1:1',
        body: 'Séparez l’anxiété financière immédiate des décisions de plus long terme avec une réflexion calme et progressive.',
        starter: 'Les soucis d’argent m’empêchent de dormir et affectent ma concentration.',
        lead: 'Dr Amara Okafor',
      },
      {
        name: 'Identité & appartenance',
        tag: 'IA · 1:1 · Cercle',
        body: 'Réfléchissez aux transitions culturelles, à vos valeurs personnelles ou au sentiment de ne pas être à sa place, en individuel ou en cercle modéré.',
        starter: 'Mon déménagement dans une nouvelle ville m’a laissé sans repères.',
        lead: 'Jean-Luc Mbarga',
      },
      {
        name: 'Sommeil & habitudes',
        tag: 'IA · 1:1',
        body: 'Installez un sommeil plus régulier, des rituels du soir apaisants et des habitudes durables adaptées à votre emploi du temps.',
        starter: 'Mon sommeil est irrégulier et je voudrais une routine plus calme.',
        lead: 'Jean-Luc Mbarga',
      },
    ],
    band: {
      title: 'Chaque sujet fonctionne en FR, EN et pidgin—avec le mode faible consommation',
      body: 'Vous n’avez jamais à traduire ce que vous ressentez pour entrer dans un moule. Changez de langue à tout moment ou activez le mode faible consommation pour des séances rapides, d’abord par écrit.',
      langs: 'FR · EN · Pidgin',
      lowData: 'Mode faible consommation intégré',
      alt: 'Lumen sur une tablette dans une douce lumière matinale',
    },
    cta: {
      title: 'Vous ne savez pas quel domaine choisir ?',
      body: 'Commencez à écrire avec vos propres mots avec Lumen IA : elle vous aidera à organiser vos pensées.',
      start: 'Démarrer l’orientation IA',
      secondary: 'Comment ça marche',
    },
  },
  pidgin: {
    badge: '8 structured counseling topics',
    headline: 'Eight everyday areas wey Lumen fit support you',
    subtitle:
      'Start privately with Lumen AI for any topic below, then match with verified specialist or moderated Anonymous Circle anytime you ready.',
    filterLabel: 'Filter support areas',
    filters: [
      { id: 'all', label: 'All areas (8)' },
      { id: 'emotional', label: 'Emotion & daily life' },
      { id: 'work', label: 'Work, school & money' },
      { id: 'life', label: 'Relationship & identity' },
    ],
    starterPrefix: 'Starter: “',
    starterSuffix: '”',
    leadPrefix: 'Lead:',
    startTopic: 'Start topic',
    areas: [
      {
        name: 'How you dey feel',
        tag: 'AI · 1:1 · Circle',
        body: 'Talk about anxious thoughts, low mood, or weeks wey too choke you with calm grounding prompts and counselor support.',
        starter: 'I feel stretched thin this month and I need help sort my thoughts.',
        lead: 'Dr. Fatima Mansour',
      },
      {
        name: 'School & career',
        tag: 'AI · 1:1 · Circle',
        body: 'Navigate exam pressure, course choice, or early-career moves with specialists wey know the road.',
        starter: 'Final-year exams and family expectation dey weigh me down.',
        lead: 'Dr. Amara Okafor',
      },
      {
        name: 'Family & relationship',
        tag: 'AI · 1:1',
        body: 'Work through wahala for house, communication with your partner, or healthy boundaries inside private space.',
        starter: 'I want set clearer boundaries for house without cause fight.',
        lead: 'Dr. Fatima Mansour',
      },
      {
        name: 'Stress & burnout',
        tag: 'AI · 1:1 · Circle',
        body: 'Spot early signs say you dey tire, untangle workload demands, and build recovery steps wey you fit really do.',
        starter: 'Even after weekend, I still dey wake up feeling drained.',
        lead: 'Jean-Luc Mbarga',
      },
      {
        name: 'Loss & grief',
        tag: 'AI · 1:1',
        body: 'Process loss or sudden life change gently, with grief-trained counselors ready when you ready.',
        starter: 'I lose person wey close to me recently and I no know how to talk about am.',
        lead: 'Dr. Fatima Mansour',
      },
      {
        name: 'Money wahala',
        tag: 'AI · 1:1',
        body: 'Separate money worry wey dey bite you now from longer decisions with calm, step-by-step reflection.',
        starter: 'Money worry dey keep me awake for night and e dey affect my focus.',
        lead: 'Dr. Amara Okafor',
      },
      {
        name: 'Identity & belonging',
        tag: 'AI · 1:1 · Circle',
        body: 'Think about cultural moves, your personal values, or feeling like you no belong, for 1:1 care or moderated circles.',
        starter: 'Moving to new city leave me feeling disconnected.',
        lead: 'Jean-Luc Mbarga',
      },
      {
        name: 'Sleep & habits',
        tag: 'AI · 1:1',
        body: 'Build better rest, evening wind-down routine, and daily habits wey fit your schedule.',
        starter: 'My sleep schedule dey irregular and I want calmer routine.',
        lead: 'Jean-Luc Mbarga',
      },
    ],
    band: {
      title: 'Every topic dey work for EN, FR, and Pidgin—plus Low-data mode',
      body: 'You no need translate wetin you dey feel to fit inside system. Switch language anytime or turn on Low-data mode so every session dey fast and text-first.',
      langs: 'EN · FR · Pidgin',
      lowData: 'Low-data mode dey inside',
      alt: 'Lumen dey run for tablet inside soft morning light',
    },
    cta: {
      title: 'You no sure which area fit you?',
      body: 'Start type with your own words for Lumen AI and e go help you arrange your thoughts.',
      start: 'Start AI guidance',
      secondary: 'How e dey work',
    },
  },
};

export function SupportAreasPage() {
  const [lang, setLang] = useMarketingLang();
  const [filter, setFilter] = useState('all');
  const c = COPY[lang];
  const visible = AREA_META.map((meta, i) => ({ meta, area: c.areas[i] })).filter(
    ({ meta }) => filter === 'all' || meta.group === filter,
  );

  return (
    <MarketingShell testId="support-areas" active="areas" lang={lang} onLangChange={setLang}>
      <section className={section}>
        <div className={cn(inner, 'flex flex-col items-start gap-4')}>
          <SectionBadge icon={LayoutGrid}>{c.badge}</SectionBadge>
          <h1 id="sa-headline" className={cn(displayLg, 'text-ink')}>
            {c.headline}
          </h1>
          <p id="sa-subtitle" className={cn(bodyLg, 'max-w-prose text-pretty text-ink-soft')}>
            {c.subtitle}
          </p>
          <FilterChips
            ariaLabel={c.filterLabel}
            testId="area-filters"
            options={c.filters}
            value={filter}
            onChange={setFilter}
          />
        </div>
      </section>

      <section className={sectionBand}>
        <div id="areas-grid" className={cn(inner, 'grid grid-cols-1 items-stretch gap-6 md:grid-cols-2')}>
          {visible.map(({ meta, area }) => {
            const Icon = meta.icon;
            return (
              <article
                key={area.name}
                className="flex h-full flex-col justify-between gap-4 rounded-xl border border-line bg-card p-6"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                        meta.gold ? 'bg-gold-soft text-gold-ink' : 'bg-mid text-night',
                      )}
                    >
                      <Icon size={20} aria-hidden />
                    </div>
                    <span className={cn(monoSm, 'text-ink-soft')}>{area.tag}</span>
                  </div>
                  <h2 className={cn(titleLg, 'text-ink')}>{area.name}</h2>
                  <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{area.body}</p>
                  <div className="rounded-lg border border-line bg-low p-2">
                    <p className={cn(bodySm, 'text-ink')}>
                      {c.starterPrefix}
                      {area.starter}
                      {c.starterSuffix}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                  <span className={cn(bodySm, 'text-ink-soft')}>
                    {c.leadPrefix} {area.lead}
                  </span>
                  <SmallAction href="/signin">{c.startTopic}</SmallAction>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className={section}>
        <div className={cn(inner, 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12')}>
          <div className="lg:col-span-5">
            <img
              src="/landing/low-data.jpg"
              alt={c.band.alt}
              className="h-64 w-full rounded-xl border border-line object-cover"
            />
          </div>
          <div className="flex flex-col gap-4 lg:col-span-7">
            <h2 className={cn(headlineMd, 'text-balance text-ink')}>{c.band.title}</h2>
            <p className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>{c.band.body}</p>
            <div className="flex flex-wrap items-center gap-4 pt-1">
              <span className="inline-flex items-center gap-1.5 text-gold">
                <Languages size={18} aria-hidden />
                <span className={cn(labelMd, 'text-ink')}>{c.band.langs}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-gold">
                <Signal size={18} aria-hidden />
                <span className={cn(labelMd, 'text-ink')}>{c.band.lowData}</span>
              </span>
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
