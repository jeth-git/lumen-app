'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { cn } from './ui';
import {
  CtaBanner,
  MarketingShell,
  bodyMd,
  bodySm,
  btnGoldOutline,
  btnNightOutline,
  btnSecondary,
  displayLg,
  headlineLg,
  headlineMd,
  headlineSm,
  inner,
  labelLg,
  labelMd,
  section,
  sectionBand,
  titleLg,
  titleMd,
  useMarketingLang,
  type MarketingLang,
} from './marketing';

type ApplyStep = {
  tab: string;
  time: string;
  title: string;
  badge: string;
  desc: string;
  fields: Array<{ label: string; value: string }>;
};

type BecomeCopy = {
  headerAction: string;
  headline: string;
  steps: Array<{ title: string; sub: string }>;
  primary: string;
  secondary: string;
  heroAlt: string;
  pillars: Array<{ title: string; body: string }>;
  checklist: { title: string; body: string; items: string[]; imgAlt: string };
  apply: {
    title: string;
    body: string;
    tabsLabel: string;
    steps: ApplyStep[];
    save: string;
    continue: string;
  };
  cta: { title: string; body: string; primary: string; secondary: string };
};

const APPLY_HREF = '/signin?role=counselor&apply=1';
const PORTAL_HREF = '/signin?role=counselor';
const IMG = '/landing/low-data.jpg';

const COPY: Record<MarketingLang, BecomeCopy> = {
  en: {
    headerAction: 'Become a counselor',
    headline: 'Make a living by guiding people on Lumen',
    steps: [
      { title: 'Sign up', sub: 'to create your counselor profile' },
      { title: 'Get approved', sub: 'by our team in 3 business days' },
      { title: 'Start earning', sub: 'by guiding clients with AI summaries!' },
    ],
    primary: 'Create a counselor profile now',
    secondary: 'Open Counselor Portal',
    heroAlt: 'Dr. Amara Okafor smiling during an online Lumen counseling session',
    pillars: [
      {
        title: 'Set your own rate',
        body: 'Choose your 45-minute session rate and change it anytime. On average, Lumen counselors charge $20–$35 per session.',
      },
      {
        title: 'Guide anytime, anywhere',
        body: 'Decide when and how many hours you want to guide. No minimum time commitment or fixed schedule. Be your own boss!',
      },
      {
        title: 'Grow professionally',
        body: 'Once you sign up and complete your application, you can be approved and start guiding in as little as three days.',
      },
    ],
    checklist: {
      title: 'Guide clients from across every community',
      body: "Lumen counselors support clients across career, family, faith, and personal growth. Join us and you'll have everything you need to guide effectively.",
      items: [
        'Consent-approved AI Case Summaries',
        'Smart weekly availability calendar',
        'Private video & low-data chat room',
        'Convenient payout methods (Mobile Money, Bank, Payoneer)',
        'Anonymous Circles moderation tools',
        'Supportive verified counselor community',
      ],
      imgAlt: 'Lumen running on a tablet in soft morning daylight',
    },
    apply: {
      title: 'How to become a verified counselor in 5 steps',
      body: 'Preview each step of your application. Most counselors are reviewed and listed within 3 business days.',
      tabsLabel: 'Application steps',
      save: 'Save progress anytime during application.',
      continue: 'Continue to portal',
      steps: [
        {
          tab: '1. Basic info & languages',
          time: '2 min',
          title: 'Step 1 · Basic info & languages',
          badge: 'Required · 2 min',
          desc: 'Share your full name, country, years of counseling experience, and the languages you guide in (English, French, or Pidgin) so clients can filter by their comfort language.',
          fields: [
            { label: 'Primary languages', value: 'English · Pidgin · French' },
            { label: 'Session format', value: 'Video & Low-data Text Chat' },
          ],
        },
        {
          tab: '2. Upload headshot photo',
          time: '1 min',
          title: 'Step 2 · Upload portrait headshot',
          badge: 'Required · 1 min',
          desc: 'Add a warm, well-lit portrait photo facing the camera. Clear, friendly photos help clients feel comfortable booking their first 45-minute session.',
          fields: [
            { label: 'Photo tips', value: 'Warm, well-lit, facing camera' },
            { label: 'Accepted formats', value: 'JPG or PNG · up to 5 MB' },
          ],
        },
        {
          tab: '3. Describe your strengths',
          time: '3 min',
          title: 'Step 3 · Describe your support strengths',
          badge: 'Required · 3 min',
          desc: 'Select your primary support areas (such as Academic & Career, Stress & Burnout, or Family & Grief) and write a concise bio explaining how you work with clients.',
          fields: [
            { label: 'Support areas', value: 'Academic & Career · Stress & Burnout · Family & Grief' },
            { label: 'Bio length', value: '150–400 characters' },
          ],
        },
        {
          tab: '4. Short video introduction',
          time: 'Up to 2 min',
          title: 'Step 4 · Record a 2-minute video intro',
          badge: 'Recommended · Up to 2 min',
          desc: 'Record a brief welcome clip in your guiding language so prospective clients can hear your voice and communication style before booking.',
          fields: [
            { label: 'Length', value: 'Up to 2 minutes' },
            { label: 'Languages', value: 'Record in EN, FR or Pidgin' },
          ],
        },
        {
          tab: '5. Availability & 2FA license',
          time: '3 min',
          title: 'Step 5 · Weekly availability & 2FA verification',
          badge: 'Reviewed in 3 days',
          desc: 'Pick your open UTC time slots, set your 45-minute rate, and upload your counseling credential for Admin review and mandatory 2FA activation.',
          fields: [
            { label: 'Availability', value: 'Weekly UTC slots' },
            { label: 'Verification', value: 'Credential upload · 2FA activation' },
          ],
        },
      ],
    },
    cta: {
      title: 'Ready to guide clients on your own schedule?',
      body: 'Join verified counselors across English, French, and Pidgin. Get approved in 3 business days.',
      primary: 'Create counselor profile',
      secondary: 'Counselor Portal',
    },
  },
  fr: {
    headerAction: 'Devenir conseiller',
    headline: 'Accompagnez des clients en ligne sur Lumen',
    steps: [
      { title: 'Inscrivez-vous', sub: 'pour créer votre profil de conseiller' },
      { title: 'Faites-vous approuver', sub: 'par notre équipe en 3 jours ouvrés' },
      { title: 'Commencez à gagner', sub: 'en guidant des clients avec les résumés IA !' },
    ],
    primary: 'Créer mon profil de conseiller',
    secondary: 'Ouvrir le portail conseiller',
    heroAlt: 'Dr Amara Okafor souriant pendant une séance de conseil Lumen en ligne',
    pillars: [
      {
        title: 'Fixez votre propre tarif',
        body: 'Choisissez votre tarif par séance de 45 minutes et modifiez-le quand vous voulez. En moyenne, les conseillers Lumen facturent 20 à 35 $ par séance.',
      },
      {
        title: 'Accompagnez quand et où vous voulez',
        body: 'Décidez quand et combien d’heures vous souhaitez accompagner. Aucun engagement horaire minimal ni planning fixe. Vous êtes votre propre patron !',
      },
      {
        title: 'Évoluez professionnellement',
        body: 'Une fois inscrit et votre candidature complétée, vous pouvez être approuvé et commencer à accompagner en seulement trois jours.',
      },
    ],
    checklist: {
      title: 'Accompagnez des clients de toutes les communautés',
      body: 'Les conseillers Lumen soutiennent des clients en carrière, famille, foi et développement personnel. Rejoignez-nous : vous aurez tout ce qu’il faut pour accompagner efficacement.',
      items: [
        'Résumés de dossier IA approuvés par le client',
        'Calendrier hebdomadaire de disponibilités intelligent',
        'Salle privée vidéo & chat faible consommation',
        'Moyens de paiement pratiques (Mobile Money, banque, Payoneer)',
        'Outils de modération des Cercles anonymes',
        'Communauté solidaire de conseillers vérifiés',
      ],
      imgAlt: 'Lumen sur une tablette dans une douce lumière matinale',
    },
    apply: {
      title: 'Comment devenir conseiller vérifié en 5 étapes',
      body: 'Découvrez chaque étape de votre candidature. La plupart des conseillers sont examinés et référencés sous 3 jours ouvrés.',
      tabsLabel: 'Étapes de candidature',
      save: 'Enregistrez votre progression à tout moment pendant la candidature.',
      continue: 'Continuer vers le portail',
      steps: [
        {
          tab: '1. Infos de base & langues',
          time: '2 min',
          title: 'Étape 1 · Infos de base & langues',
          badge: 'Requis · 2 min',
          desc: 'Indiquez votre nom complet, votre pays, vos années d’expérience en accompagnement et les langues dans lesquelles vous guidez (anglais, français ou pidgin) afin que les clients filtrent selon leur langue de confort.',
          fields: [
            { label: 'Langues principales', value: 'Anglais · Pidgin · Français' },
            { label: 'Format des séances', value: 'Vidéo & chat texte faible consommation' },
          ],
        },
        {
          tab: '2. Photo de profil',
          time: '1 min',
          title: 'Étape 2 · Téléverser une photo de profil',
          badge: 'Requis · 1 min',
          desc: 'Ajoutez une photo chaleureuse et bien éclairée, visage face à la caméra. Des photos nettes et bienveillantes rassurent les clients pour leur première séance de 45 minutes.',
          fields: [
            { label: 'Conseils photo', value: 'Chaleureuse, bien éclairée, face caméra' },
            { label: 'Formats acceptés', value: 'JPG ou PNG · jusqu’à 5 Mo' },
          ],
        },
        {
          tab: '3. Décrivez vos forces',
          time: '3 min',
          title: 'Étape 3 · Décrivez vos domaines de force',
          badge: 'Requis · 3 min',
          desc: 'Sélectionnez vos domaines principaux (comme Études & carrière, Stress & épuisement ou Famille & deuil) et rédigez une biographie concise expliquant votre façon de travailler.',
          fields: [
            { label: 'Domaines d’accompagnement', value: 'Études & carrière · Stress & épuisement · Famille & deuil' },
            { label: 'Longueur de la bio', value: '150 à 400 caractères' },
          ],
        },
        {
          tab: '4. Courte vidéo de présentation',
          time: 'Jusqu’à 2 min',
          title: 'Étape 4 · Enregistrez une vidéo de présentation de 2 minutes',
          badge: 'Recommandé · Jusqu’à 2 min',
          desc: 'Enregistrez un court message de bienvenue dans votre langue d’accompagnement pour que les futurs clients entendent votre voix et votre style de communication avant de réserver.',
          fields: [
            { label: 'Durée', value: 'Jusqu’à 2 minutes' },
            { label: 'Langues', value: 'Enregistrez en FR, EN ou pidgin' },
          ],
        },
        {
          tab: '5. Disponibilités & 2FA',
          time: '3 min',
          title: 'Étape 5 · Disponibilités hebdomadaires & vérification 2FA',
          badge: 'Examiné sous 3 jours',
          desc: 'Choisissez vos créneaux UTC, fixez votre tarif de 45 minutes et téléversez votre diplôme pour l’examen Admin et l’activation obligatoire de la 2FA.',
          fields: [
            { label: 'Disponibilités', value: 'Créneaux UTC hebdomadaires' },
            { label: 'Vérification', value: 'Envoi du diplôme · activation 2FA' },
          ],
        },
      ],
    },
    cta: {
      title: 'Prêt à accompagner des clients à votre rythme ?',
      body: 'Rejoignez des conseillers vérifiés en anglais, français et pidgin. Soyez approuvé en 3 jours ouvrés.',
      primary: 'Créer mon profil de conseiller',
      secondary: 'Portail conseiller',
    },
  },
  pidgin: {
    headerAction: 'Become a counselor',
    headline: 'Guide people online and earn for Lumen',
    steps: [
      { title: 'Sign up', sub: 'to create your counselor profile' },
      { title: 'Make dem approve you', sub: 'our team go check am for 3 business days' },
      { title: 'Start earn', sub: 'by guiding clients with AI summaries!' },
    ],
    primary: 'Create a counselor profile now',
    secondary: 'Open Counselor Portal',
    heroAlt: 'Dr. Amara Okafor dey smile during online Lumen counseling session',
    pillars: [
      {
        title: 'Set your own price',
        body: 'Choose your 45-minute session price and change am anytime. On average, Lumen counselors dey charge $20–$35 per session.',
      },
      {
        title: 'Guide anytime, anywhere',
        body: 'Decide when and how many hours you want guide. No minimum time or fixed schedule. Be your own oga!',
      },
      {
        title: 'Grow professionally',
        body: 'Once you sign up and finish your application, dem fit approve you and you start guiding in as little as three days.',
      },
    ],
    checklist: {
      title: 'Guide clients from every community',
      body: 'Lumen counselors dey support clients for career, family, faith, and personal growth. Join us and you go get everything you need to guide well.',
      items: [
        'AI Case Summaries wey client approve',
        'Smart weekly availability calendar',
        'Private video & low-data chat room',
        'Easy payout methods (Mobile Money, Bank, Payoneer)',
        'Anonymous Circles moderation tools',
        'Supportive verified counselor community',
      ],
      imgAlt: 'Lumen dey run for tablet inside soft morning light',
    },
    apply: {
      title: 'How to become verified counselor in 5 steps',
      body: 'Preview each step of your application. Most counselors dey get reviewed and listed within 3 business days.',
      tabsLabel: 'Application steps',
      save: 'You fit save your progress anytime during application.',
      continue: 'Continue to portal',
      steps: [
        {
          tab: '1. Basic info & languages',
          time: '2 min',
          title: 'Step 1 · Basic info & languages',
          badge: 'Required · 2 min',
          desc: 'Share your full name, country, years of counseling experience, and the languages you guide in (English, French, or Pidgin) so clients fit filter by language wey dey comfortable for dem.',
          fields: [
            { label: 'Primary languages', value: 'English · Pidgin · French' },
            { label: 'Session format', value: 'Video & Low-data Text Chat' },
          ],
        },
        {
          tab: '2. Upload headshot photo',
          time: '1 min',
          title: 'Step 2 · Upload portrait headshot',
          badge: 'Required · 1 min',
          desc: 'Add warm, well-lit portrait photo wey face camera. Clear, friendly photo dey help clients feel comfortable to book their first 45-minute session.',
          fields: [
            { label: 'Photo tips', value: 'Warm, well-lit, facing camera' },
            { label: 'Accepted formats', value: 'JPG or PNG · up to 5 MB' },
          ],
        },
        {
          tab: '3. Describe your strengths',
          time: '3 min',
          title: 'Step 3 · Describe your support strengths',
          badge: 'Required · 3 min',
          desc: 'Select your main support areas (like Academic & Career, Stress & Burnout, or Family & Grief) and write short bio wey explain how you dey work with clients.',
          fields: [
            { label: 'Support areas', value: 'Academic & Career · Stress & Burnout · Family & Grief' },
            { label: 'Bio length', value: '150–400 characters' },
          ],
        },
        {
          tab: '4. Short video introduction',
          time: 'Up to 2 min',
          title: 'Step 4 · Record a 2-minute video intro',
          badge: 'Recommended · Up to 2 min',
          desc: 'Record short welcome clip for your guiding language so future clients fit hear your voice and how you dey talk before dem book.',
          fields: [
            { label: 'Length', value: 'Up to 2 minutes' },
            { label: 'Languages', value: 'Record in EN, FR or Pidgin' },
          ],
        },
        {
          tab: '5. Availability & 2FA license',
          time: '3 min',
          title: 'Step 5 · Weekly availability & 2FA verification',
          badge: 'Reviewed in 3 days',
          desc: 'Pick your open UTC time slots, set your 45-minute price, and upload your counseling credential for Admin review and mandatory 2FA activation.',
          fields: [
            { label: 'Availability', value: 'Weekly UTC slots' },
            { label: 'Verification', value: 'Credential upload · 2FA activation' },
          ],
        },
      ],
    },
    cta: {
      title: 'You ready to guide clients on your own schedule?',
      body: 'Join verified counselors across English, French, and Pidgin. Get approved in 3 business days.',
      primary: 'Create counselor profile',
      secondary: 'Counselor Portal',
    },
  },
};

const goldCta = cn('inline-flex min-h-[44px] px-8', btnGoldOutline);

export function BecomeACounselorPage() {
  const [lang, setLang] = useMarketingLang();
  const [stepIndex, setStepIndex] = useState(0);
  const c = COPY[lang];
  const step = c.apply.steps[stepIndex] ?? c.apply.steps[0];

  return (
    <MarketingShell
      testId="become-a-counselor"
      lang={lang}
      onLangChange={setLang}
      headerAction={{ label: c.headerAction, href: '#apply-steps' }}
    >
      <section className={section}>
        <div className={cn(inner, 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12')}>
          <div className="flex flex-col items-start gap-6 lg:col-span-6">
            <h1 id="bc-headline" className={cn(displayLg, 'text-ink')}>
              {c.headline}
            </h1>

            <div className="relative w-full pt-1">
              <div aria-hidden className="absolute top-4 right-1/3 left-4 hidden h-px bg-line sm:block" />
              <div className="relative grid grid-cols-1 gap-6 sm:grid-cols-3">
                {c.steps.map((item, i) => (
                  <div key={item.title} className="flex flex-col gap-2">
                    <div
                      className={cn(
                        'relative z-10 flex h-8 w-8 items-center justify-center rounded-lg font-mono text-[12px] leading-4 font-medium',
                        i === 0 ? 'bg-night text-white' : 'border border-line bg-low text-ink',
                      )}
                    >
                      {i + 1}
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className={titleMd}>{item.title}</span>
                      <span className={cn(bodySm, 'text-ink-soft')}>{item.sub}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <Link href={APPLY_HREF} className={goldCta}>
                {c.primary}
              </Link>
              <Link href={PORTAL_HREF} className={cn('inline-flex min-h-[44px] px-6', btnSecondary)}>
                {c.secondary}
              </Link>
            </div>
          </div>

          <div className="relative pl-8 sm:pl-12 lg:col-span-6">
            <div
              aria-hidden
              className="absolute top-12 bottom-12 left-0 w-12 overflow-hidden rounded-l-xl border border-line opacity-45"
            >
              <img src="/landing/counselor.jpg" alt="" className="h-full w-full object-cover object-top" />
            </div>
            <div
              aria-hidden
              className="absolute top-6 bottom-6 left-4 w-12 overflow-hidden rounded-l-xl border border-line opacity-75 sm:left-6"
            >
              <img src="/landing/counselor.jpg" alt="" className="h-full w-full object-cover object-top" />
            </div>
            <img
              src="/landing/counselor.jpg"
              alt={c.heroAlt}
              className="relative z-10 h-[360px] w-full rounded-xl border border-line object-cover object-top"
            />
          </div>
        </div>
      </section>

      <section className={cn(section, 'border-t border-line')}>
        <div className={cn(inner, 'grid grid-cols-1 gap-8 md:grid-cols-3')}>
          {c.pillars.map((pillar) => (
            <article key={pillar.title} className="flex flex-col gap-2">
              <h2 className={cn(headlineSm, 'text-ink')}>{pillar.title}</h2>
              <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{pillar.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={sectionBand}>
        <div className={cn(inner, 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12')}>
          <div className="flex flex-col items-start gap-4 lg:col-span-6">
            <h2 className={cn(headlineLg, 'text-ink')}>{c.checklist.title}</h2>
            <p id="bc-subtitle" className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>
              {c.checklist.body}
            </p>
            <ul className="flex flex-col gap-2 py-1">
              {c.checklist.items.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Check size={18} aria-hidden className="shrink-0 text-night" />
                  <span className={cn(bodyMd, 'text-ink')}>{item}</span>
                </li>
              ))}
            </ul>
            <Link href={APPLY_HREF} className={goldCta}>
              {c.primary}
            </Link>
          </div>

          <div className="flex flex-col items-center lg:col-span-6">
            <img src={IMG} alt={c.checklist.imgAlt} className="relative z-10 h-72 w-full rounded-xl border border-line object-cover" />
            <div className="h-6 w-4/5 overflow-hidden rounded-b-xl border-x border-b border-line opacity-75">
              <img src={IMG} alt="" className="h-72 w-full object-cover object-bottom" />
            </div>
            <div className="h-5 w-3/5 overflow-hidden rounded-b-xl border-x border-b border-line opacity-45">
              <img src={IMG} alt="" className="h-72 w-full object-cover object-bottom" />
            </div>
          </div>
        </div>
      </section>

      <section id="apply-steps" className={cn(section, 'scroll-mt-24')}>
        <div className={cn(inner, 'flex flex-col gap-6')}>
          <div className="flex max-w-2xl flex-col gap-1">
            <h2 className={cn(headlineMd, 'text-ink')}>{c.apply.title}</h2>
            <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{c.apply.body}</p>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
            <div
              role="tablist"
              aria-label={c.apply.tabsLabel}
              data-testid="apply-steps-list"
              className="flex flex-col gap-2 lg:col-span-5"
            >
              {c.apply.steps.map((item, i) => {
                const active = i === stepIndex;
                return (
                  <button
                    key={item.tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStepIndex(i)}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl p-4 text-left transition-colors',
                      active ? 'bg-night text-white' : 'border border-line bg-card text-ink hover:bg-low',
                    )}
                  >
                    <span className="font-display text-[16px] leading-[22px] font-semibold">{item.tab}</span>
                    <span className={cn('shrink-0 font-mono text-[12px] leading-4 font-medium', active ? 'text-white/70' : 'text-ink-soft')}>
                      {item.time}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-4 rounded-xl border border-line bg-card p-8 lg:col-span-7">
              <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
                <h3 id="bc-step-title" className={titleLg}>
                  {step.title}
                </h3>
                <span id="bc-step-badge" className={cn('shrink-0 rounded-full bg-gold-soft px-2 py-1 text-gold-ink', labelMd)}>
                  {step.badge}
                </span>
              </div>
              <p id="bc-step-desc" className={cn(bodyMd, 'text-pretty text-ink-soft')}>
                {step.desc}
              </p>
              <div id="bc-step-fields" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {step.fields.map((field) => (
                  <div key={field.label} className="flex flex-col gap-1 rounded-lg border border-line bg-low p-4">
                    <span className={cn(labelMd, 'text-ink-soft')}>{field.label}</span>
                    <span className={cn(bodyMd, 'text-ink')}>{field.value}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                <span className={cn(bodySm, 'text-ink-soft')}>{c.apply.save}</span>
                <Link
                  href={PORTAL_HREF}
                  className={cn(
                    'inline-flex min-h-[40px] items-center justify-center rounded-lg bg-night px-6 py-2 text-white transition-colors hover:bg-night-2',
                    labelLg,
                  )}
                >
                  {c.apply.continue}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <CtaBanner title={c.cta.title} body={c.cta.body}>
        <Link href={APPLY_HREF} className={cn('inline-flex min-h-[40px] px-6', btnGoldOutline)}>
          {c.cta.primary}
        </Link>
        <Link href={PORTAL_HREF} className={cn('inline-flex min-h-[40px] px-6', btnNightOutline)}>
          {c.cta.secondary}
        </Link>
      </CtaBanner>
    </MarketingShell>
  );
}
