'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  ClipboardCheck,
  Languages,
  MessagesSquare,
  ShieldCheck,
  ShieldUser,
  Signal,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  MarketingShell,
  bodyMd,
  bodySm,
  btnBase,
  btnPrimary,
  btnSecondary,
  headlineLg,
  headlineMd,
  labelLg,
  labelMd,
  labelSm,
  monoSm,
  section,
  titleMd,
  useMarketingLang,
  type MarketingLang,
} from './marketing';
import { cn } from './ui';

const SPECIALIST_AVATARS = ['/avatars/amara.jpg', '/avatars/jean-luc.jpg', '/avatars/fatima.jpg'];

type LandingCopy = {
  hero: { badge: string; headline: string; subtitle: string; start: string; browse: string; trust: [string, string, string]; imageAlt: string };
  preview: {
    hub: string;
    session: string;
    private: string;
    aiLabel: string;
    aiText: string;
    summaryTitle: string;
    consentNeeded: string;
    consentApproved: string;
    summaryText: string;
    visibleYou: string;
    visibleSpecialist: string;
    approve: string;
    revoke: string;
    specialist: string;
    specialistMeta: string;
    next: string;
  };
  how: { title: string; sub: string; steps: Array<{ title: string; body: string }> };
  categories: { title: string; sub: string; label: string; items: Array<{ name: string; detail: string }> };
  lowData: { title: string; body: string; rows: Array<[string, string]>; imageAlt: string };
  specialists: { title: string; sub: string; people: Array<{ name: string; role: string; langs: string }> };
  circles: {
    title: string;
    sub: string;
    live: string;
    items: Array<{ name: string; meta: string; badge: string }>;
    joined: string;
    explore: string;
    imageAlt: string;
  };
  cta: { title: string; body: string; start: string; roleSignIn: string };
};

const COPY: Record<MarketingLang, LandingCopy> = {
  en: {
    hero: {
      badge: 'Private by default · Consent-first care',
      headline: 'Private guidance first. Verified specialists when you are ready.',
      subtitle:
        'Speak with Lumen AI in English, French, or Pidgin under a protected nickname. When you want human support, approve a concise case summary so you never have to repeat your story.',
      start: 'Start free AI guidance',
      browse: 'Browse specialists',
      trust: ['2FA-verified counselors', 'EN, FR & Pidgin', 'Low-data mode built in'],
      imageAlt: 'Young adult in a quiet sunlit room taking a calm moment for private reflection',
    },
    preview: {
      hub: 'Lumen Guidance Hub',
      session: 'Session active · @QuietRiver',
      private: 'Private',
      aiLabel: 'Lumen AI · Academic & career',
      aiText:
        'It makes sense that final-year exams and family expectations feel heavy together. I drafted a short summary below if you would like to meet with a career counselor.',
      summaryTitle: 'Case Summary #LM-204',
      consentNeeded: 'Consent needed',
      consentApproved: 'Consent approved',
      summaryText: 'Includes primary concern, 3-week timeline, and English/Pidgin preference. Shared only when you approve.',
      visibleYou: 'Visible to: You only',
      visibleSpecialist: 'Visible to: Dr. Amara Okafor',
      approve: 'Approve & share',
      revoke: 'Revoke consent',
      specialist: 'Dr. Amara Okafor',
      specialistMeta: 'Verified Specialist · EN, Pidgin',
      next: 'Next: 14:30',
    },
    how: {
      title: 'Calm, structured support at your own pace',
      sub: 'Move from quiet self-reflection to a verified human counselor without losing your privacy or repeating your story.',
      steps: [
        {
          title: 'Start with AI guidance',
          body: 'Talk through what is on your mind in English, French, or Pidgin under an anonymous nickname.',
        },
        {
          title: 'Approve your Case Summary',
          body: 'Review a clear summary of your goals and timeline. Nothing reaches a specialist until you give explicit consent.',
        },
        {
          title: 'Meet a specialist or Circle',
          body: 'Book a 45-minute text or video session with a vetted counselor, or join a moderated peer circle safely.',
        },
      ],
    },
    categories: {
      title: 'Support across eight everyday life areas',
      sub: 'Select a topic to see how Lumen AI and our verified specialists structure your first conversation.',
      label: 'Counseling categories',
      items: [
        {
          name: 'Emotional wellbeing',
          detail: 'Unpack anxiety, low mood, or overwhelming weeks with calm grounding prompts and optional referral to a licensed counselor.',
        },
        {
          name: 'Academic & career',
          detail: 'Sort through exam pressure, degree choices, or career transitions and match with specialists who know your field.',
        },
        {
          name: 'Family & relationships',
          detail: 'Navigate family expectations, partner communication, or boundary setting in a private, judgment-free space.',
        },
        {
          name: 'Stress & burnout',
          detail: 'Identify early burnout signals, rebuild daily energy rhythms, and get practical recovery steps.',
        },
        {
          name: 'Grief & loss',
          detail: 'Process bereavement or major life changes gently, with access to grief-trained specialists when ready.',
        },
        {
          name: 'Financial stress',
          detail: 'Separate immediate money worries from longer-term planning with clear, step-by-step guidance.',
        },
        {
          name: 'Identity & belonging',
          detail: 'Reflect on cultural transitions, personal identity, or feeling out of place in moderated circles or 1:1 care.',
        },
        {
          name: 'Sleep & habits',
          detail: 'Build steadier rest, focus, and evening wind-down routines tailored to your schedule.',
        },
      ],
    },
    lowData: {
      title: 'Built for low-bandwidth access',
      body: 'Toggle Low-data mode anytime to keep sessions lightweight, text-first, and reliable on slower mobile connections.',
      rows: [
        ['Interface languages', 'EN · FR · Pidgin'],
        ['Identity protection', 'Nickname only'],
        ['Session formats', 'Text & Video'],
      ],
      imageAlt: 'Online counseling session on a tablet in soft morning daylight',
    },
    specialists: {
      title: 'Verified specialists you can trust',
      sub: 'Every counselor on Lumen completes credential review and 2FA verification before accepting bookings.',
      people: [
        { name: 'Dr. Amara Okafor', role: 'Academic & Career · 9 yrs', langs: 'EN · Pidgin' },
        { name: 'Jean-Luc Mbarga', role: 'Stress & Burnout · 7 yrs', langs: 'FR · EN' },
        { name: 'Dr. Fatima Mansour', role: 'Family & Grief · 11 yrs', langs: 'EN · FR' },
      ],
    },
    circles: {
      title: 'Anonymous Circles',
      sub: 'Join small, moderated peer groups under your nickname when shared perspective helps.',
      live: 'Live',
      items: [
        { name: 'Exam & Career Crossroads', meta: 'Moderated by Dr. Amara · 12 participants', badge: 'Live' },
        { name: 'Quiet Evening Check-in', meta: 'Moderated by Jean-Luc · Starts 20:00', badge: 'FR / EN' },
      ],
      joined: 'Joined as @QuietRiver',
      explore: 'Explore circles',
      imageAlt: 'Small supportive peer group listening in a sunlit studio',
    },
    cta: {
      title: 'Take the first step at your own pace.',
      body: 'Begin with private AI guidance as a client, or sign in to the Counselor Portal or Admin Panel.',
      start: 'Start AI guidance',
      roleSignIn: 'Role sign in',
    },
  },

  fr: {
    hero: {
      badge: 'Privé par défaut · Soins avec consentement',
      headline: 'Un soutien privé d’abord. Des spécialistes vérifiés quand vous êtes prêt.',
      subtitle:
        'Échangez avec Lumen IA en français, anglais ou pidgin sous un pseudonyme protégé. Approuvez un résumé clair avant toute mise en relation humaine.',
      start: 'Démarrer l’orientation IA gratuite',
      browse: 'Voir les spécialistes',
      trust: ['Conseillers vérifiés en 2FA', 'FR, EN & Pidgin', 'Mode éco intégré'],
      imageAlt: 'Jeune adulte dans une pièce calme et ensoleillée, prenant un moment de réflexion privée',
    },
    preview: {
      hub: 'Espace d’orientation Lumen',
      session: 'Session active · @QuietRiver',
      private: 'Privé',
      aiLabel: 'Lumen AI · Études & carrière',
      aiText:
        'C’est compréhensible que les examens de fin d’année et les attentes familiales pèsent lourd en même temps. J’ai préparé un court résumé ci-dessous si vous souhaitez rencontrer un conseiller en orientation.',
      summaryTitle: 'Résumé du cas #LM-204',
      consentNeeded: 'Accord requis',
      consentApproved: 'Accord donné',
      summaryText:
        'Inclut la préoccupation principale, l’échéance à 3 semaines et la préférence français/pidgin. Partagé uniquement avec votre accord.',
      visibleYou: 'Visible par : vous uniquement',
      visibleSpecialist: 'Visible par : Dr Amara Okafor',
      approve: 'Approuver & partager',
      revoke: 'Retirer l’accord',
      specialist: 'Dr Amara Okafor',
      specialistMeta: 'Spécialiste vérifiée · EN, Pidgin',
      next: 'Prochain : 14:30',
    },
    how: {
      title: 'Un accompagnement calme et structuré, à votre rythme',
      sub: 'Passez d’une réflexion personnelle tranquille à un conseiller humain vérifié, sans perdre votre vie privée ni répéter votre histoire.',
      steps: [
        {
          title: 'Commencez avec l’orientation IA',
          body: 'Parlez de ce qui vous préoccupe en français, anglais ou pidgin sous un pseudonyme anonyme.',
        },
        {
          title: 'Approuvez votre résumé du cas',
          body: 'Relisez un résumé clair de vos objectifs et de votre échéance. Rien ne parvient à un spécialiste sans votre accord explicite.',
        },
        {
          title: 'Rencontrez un spécialiste ou un cercle',
          body: 'Réservez une séance texte ou vidéo de 45 minutes avec un conseiller vérifié, ou rejoignez un cercle de pairs modéré en toute sécurité.',
        },
      ],
    },
    categories: {
      title: 'Un soutien pour huit domaines du quotidien',
      sub: 'Choisissez un sujet pour découvrir comment Lumen IA et nos spécialistes vérifiés structurent votre premier échange.',
      label: 'Catégories d’accompagnement',
      items: [
        {
          name: 'Bien-être émotionnel',
          detail:
            'Déposez l’anxiété, la baisse de moral ou les semaines trop lourdes grâce à des exercices d’ancrage apaisants, avec un accompagnement vers un conseiller agréé si vous le souhaitez.',
        },
        {
          name: 'Études & carrière',
          detail: 'Démêlez la pression des examens, les choix d’orientation ou les transitions professionnelles et trouvez des spécialistes qui connaissent votre domaine.',
        },
        {
          name: 'Famille & relations',
          detail: 'Abordez les attentes familiales, la communication dans le couple ou la pose de limites dans un espace privé et sans jugement.',
        },
        {
          name: 'Stress & épuisement',
          detail: 'Repérez les premiers signes d’épuisement, retrouvez un rythme d’énergie quotidien et recevez des étapes concrètes de récupération.',
        },
        {
          name: 'Deuil & perte',
          detail: 'Traversez doucement un deuil ou un grand changement de vie, avec accès à des spécialistes formés au deuil quand vous êtes prêt.',
        },
        {
          name: 'Stress financier',
          detail: 'Séparez les inquiétudes d’argent immédiates de la planification à long terme grâce à des conseils clairs, étape par étape.',
        },
        {
          name: 'Identité & appartenance',
          detail: 'Réfléchissez aux transitions culturelles, à votre identité ou au sentiment de ne pas être à sa place, en cercle modéré ou en entretien individuel.',
        },
        {
          name: 'Sommeil & habitudes',
          detail: 'Instaurez un repos, une concentration et des rituels du soir plus réguliers, adaptés à votre emploi du temps.',
        },
      ],
    },
    lowData: {
      title: 'Conçu pour les connexions à faible débit',
      body: 'Activez le mode éco à tout moment pour garder des séances légères, centrées sur le texte et fiables sur les connexions mobiles lentes.',
      rows: [
        ['Langues de l’interface', 'FR · EN · Pidgin'],
        ['Protection de l’identité', 'Surnom uniquement'],
        ['Formats de séance', 'Texte & Vidéo'],
      ],
      imageAlt: 'Séance d’accompagnement en ligne sur une tablette dans une douce lumière du matin',
    },
    specialists: {
      title: 'Des spécialistes vérifiés en qui avoir confiance',
      sub: 'Chaque conseiller sur Lumen passe par une vérification de ses diplômes et de sa double authentification avant d’accepter des réservations.',
      people: [
        { name: 'Dr Amara Okafor', role: 'Études & carrière · 9 ans', langs: 'EN · Pidgin' },
        { name: 'Jean-Luc Mbarga', role: 'Stress & épuisement · 7 ans', langs: 'FR · EN' },
        { name: 'Dr Fatima Mansour', role: 'Famille & deuil · 11 ans', langs: 'EN · FR' },
      ],
    },
    circles: {
      title: 'Cercles anonymes',
      sub: 'Rejoignez de petits groupes de pairs modérés sous votre surnom quand le regard partagé aide.',
      live: 'En direct',
      items: [
        { name: 'Carrefour examens & carrière', meta: 'Modéré par Dr Amara · 12 participants', badge: 'En direct' },
        { name: 'Causerie du soir au calme', meta: 'Modéré par Jean-Luc · Début 20:00', badge: 'FR / EN' },
      ],
      joined: 'Rejoint en tant que @QuietRiver',
      explore: 'Explorer les cercles',
      imageAlt: 'Petit groupe de pairs bienveillants à l’écoute dans un studio lumineux',
    },
    cta: {
      title: 'Faites le premier pas, à votre rythme.',
      body: 'Commencez par l’orientation IA privée en tant que client, ou connectez-vous au portail conseiller ou au panneau admin.',
      start: 'Démarrer l’orientation IA',
      roleSignIn: 'Connexion par rôle',
    },
  },

  pidgin: {
    hero: {
      badge: 'Private by default · Consent first',
      headline: 'Private advice first. Real verified counselors when you ready.',
      subtitle:
        'Talk with Lumen AI for English, French, or Pidgin with your secret nickname. If you want human counselor, approve your short summary so you no go repeat story.',
      start: 'Start free AI guidance',
      browse: 'Check specialists',
      trust: ['2FA-verified counselors', 'EN, FR & Pidgin', 'Low-data mode dey inside'],
      imageAlt: 'Young person for quiet room wey light dey enter, dey take calm moment for private reflection',
    },
    preview: {
      hub: 'Lumen Guidance Hub',
      session: 'Session dey active · @QuietRiver',
      private: 'Private',
      aiLabel: 'Lumen AI · School & career',
      aiText:
        'E make sense say final year exam and family expectation dey feel heavy together. I draft short summary for below if you wan meet career counselor.',
      summaryTitle: 'Case Summary #LM-204',
      consentNeeded: 'We need your consent',
      consentApproved: 'You approve am',
      summaryText: 'E include main wahala, 3-week timeline, and English/Pidgin choice. We only go share am when you approve.',
      visibleYou: 'Who dey see am: Na only you',
      visibleSpecialist: 'Who dey see am: Dr. Amara Okafor',
      approve: 'Approve & share',
      revoke: 'Revoke consent',
      specialist: 'Dr. Amara Okafor',
      specialistMeta: 'Verified Specialist · EN, Pidgin',
      next: 'Next: 14:30',
    },
    how: {
      title: 'Calm, structured support for your own pace',
      sub: 'Move from quiet self-reflection go meet verified human counselor without losing your privacy or repeating your story.',
      steps: [
        {
          title: 'Start with AI guidance',
          body: 'Talk wetin dey your mind for English, French, or Pidgin with anonymous nickname.',
        },
        {
          title: 'Approve your Case Summary',
          body: 'Check clear summary of your goal and timeline. Nothing no go reach specialist until you give consent.',
        },
        {
          title: 'Meet specialist or Circle',
          body: 'Book 45-minute text or video session with vetted counselor, or join moderated peer circle safe.',
        },
      ],
    },
    categories: {
      title: 'Support for eight everyday life areas',
      sub: 'Pick one topic make you see how Lumen AI and our verified specialists go arrange your first talk.',
      label: 'Counseling categories',
      items: [
        {
          name: 'How you dey feel',
          detail: 'Talk out anxiety, low mood, or week wey too heavy with calm grounding prompts, and if you want we go connect you to licensed counselor.',
        },
        {
          name: 'School & career',
          detail: 'Arrange exam pressure, course choice, or career change, and match with specialists wey sabi your field.',
        },
        {
          name: 'Family & relationship',
          detail: 'Talk family expectation, partner communication, or how to set boundary for private space wey nobody go judge you.',
        },
        {
          name: 'Stress & burnout',
          detail: 'See early burnout signs, build better daily energy rhythm, and get practical steps to recover.',
        },
        {
          name: 'Loss & grief',
          detail: 'Take bereavement or big life change small small, with grief-trained specialists when you ready.',
        },
        {
          name: 'Money wahala',
          detail: 'Separate money worry wey dey urgent from long-term plan with clear step-by-step guidance.',
        },
        {
          name: 'Identity & belonging',
          detail: 'Think about cultural change, who you be, or feeling like you no belong, for moderated circles or 1:1 care.',
        },
        {
          name: 'Sleep & habits',
          detail: 'Build better rest, focus, and evening wind-down routine wey fit your schedule.',
        },
      ],
    },
    lowData: {
      title: 'Built for low-bandwidth access',
      body: 'Toggle Low-data mode anytime make sessions stay light, text-first, and reliable on slow mobile connection.',
      rows: [
        ['Language for interface', 'EN · FR · Pidgin'],
        ['Identity protection', 'Nickname only'],
        ['Session format', 'Text & Video'],
      ],
      imageAlt: 'Online counseling session on tablet for soft morning light',
    },
    specialists: {
      title: 'Verified specialists you fit trust',
      sub: 'Every counselor on Lumen dey pass credential review and 2FA check before dem accept booking.',
      people: [
        { name: 'Dr. Amara Okafor', role: 'School & Career · 9 yrs', langs: 'EN · Pidgin' },
        { name: 'Jean-Luc Mbarga', role: 'Stress & Burnout · 7 yrs', langs: 'FR · EN' },
        { name: 'Dr. Fatima Mansour', role: 'Family & Grief · 11 yrs', langs: 'EN · FR' },
      ],
    },
    circles: {
      title: 'Anonymous Circles',
      sub: 'Join small moderated peer groups under your nickname when shared perspective dey help.',
      live: 'Live',
      items: [
        { name: 'Exam & Career Crossroads', meta: 'Dr. Amara dey moderate · 12 participants', badge: 'Live' },
        { name: 'Quiet Evening Check-in', meta: 'Jean-Luc dey moderate · E start 20:00', badge: 'FR / EN' },
      ],
      joined: 'You join as @QuietRiver',
      explore: 'Check circles',
      imageAlt: 'Small supportive peer group dey listen for sunlit studio',
    },
    cta: {
      title: 'Take the first step for your own pace.',
      body: 'Start with private AI guidance as client, or sign in to Counselor Portal or Admin Panel.',
      start: 'Start AI guidance',
      roleSignIn: 'Role sign in',
    },
  },
};

const HOW_ICONS = [MessagesSquare, ClipboardCheck, Users];

export function LandingPage() {
  const [lang, setLang] = useMarketingLang();
  const [approved, setApproved] = useState(false);
  const [category, setCategory] = useState(0);

  const c = COPY[lang];
  const activeCategory = c.categories.items[category] ?? c.categories.items[0];

  return (
    <MarketingShell testId="landing" lang={lang} onLangChange={setLang}>
        {/* Hero */}
        <section className={section}>
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex flex-col items-start gap-6 lg:col-span-6">
              <div className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-gold-soft px-4 py-1 text-gold-ink">
                <ShieldUser size={16} aria-hidden />
                <span className={labelMd}>{c.hero.badge}</span>
              </div>

              <h1
                id="hero-headline"
                className="font-display text-[28px] leading-[34px] font-semibold tracking-[-0.25px] text-balance text-ink sm:text-[40px] sm:leading-[48px] sm:tracking-[-0.5px]"
              >
                {c.hero.headline}
              </h1>

              <p id="hero-subtitle" className="max-w-prose text-[16px] leading-6 text-pretty text-ink-soft">
                {c.hero.subtitle}
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <Link href="/signin" id="start-guidance" className={cn('inline-flex min-h-[40px] px-6', btnPrimary)}>
                  <Sparkles size={18} aria-hidden />
                  {c.hero.start}
                </Link>
                <Link href="/counselors" className={cn('inline-flex min-h-[40px] px-6', btnSecondary)}>
                  {c.hero.browse}
                </Link>
              </div>

              <div className="grid w-full grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-3">
                <div className="flex items-center gap-1">
                  <ShieldCheck size={18} className="shrink-0 text-gold" aria-hidden />
                  <span className={cn(bodySm, 'text-ink-soft')}>{c.hero.trust[0]}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Languages size={18} className="shrink-0 text-gold" aria-hidden />
                  <span className={cn(bodySm, 'text-ink-soft')}>{c.hero.trust[1]}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Signal size={18} className="shrink-0 text-gold" aria-hidden />
                  <span className={cn(bodySm, 'text-ink-soft')}>{c.hero.trust[2]}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:col-span-6">
              <img
                src="/landing/hero.jpg"
                alt={c.hero.imageAlt}
                className="h-56 w-full rounded-xl border border-line object-cover"
              />

              <article className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
                <header className="flex items-center justify-between gap-2 border-b border-line pb-2">
                  <div className="flex items-center gap-2">
                    <img
                      src="/lumen-logo.png"
                      alt="Lumen AI"
                      className="h-8 w-8 rounded-full border border-line object-cover"
                    />
                    <div className="flex flex-col">
                      <span className={titleMd}>{c.preview.hub}</span>
                      <span className={cn(monoSm, 'text-ink-soft')}>{c.preview.session}</span>
                    </div>
                  </div>
                  <span className={cn('shrink-0 rounded-full bg-green-bg px-2 py-1 text-green-ink', labelMd)}>
                    {c.preview.private}
                  </span>
                </header>

                <div className="flex flex-col gap-1 rounded-lg border border-line bg-low p-4">
                  <span className={cn(labelSm, 'text-ink-soft')}>{c.preview.aiLabel}</span>
                  <p className={cn(bodyMd, 'text-pretty text-ink')}>{c.preview.aiText}</p>
                </div>

                <div className="flex flex-col gap-2 rounded-lg border border-line bg-mid p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className={cn(titleMd, 'tabular-nums')}>{c.preview.summaryTitle}</span>
                    <span
                      data-testid="preview-consent-badge"
                      className={cn(
                        'rounded-full px-2 py-1',
                        labelMd,
                        approved ? 'bg-green-bg text-green-ink' : 'bg-gold-bg text-gold-ink',
                      )}
                    >
                      {approved ? c.preview.consentApproved : c.preview.consentNeeded}
                    </span>
                  </div>
                  <p className={cn(bodySm, 'text-pretty text-ink-soft')}>{c.preview.summaryText}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span data-testid="preview-consent-visible" className={cn(monoSm, 'text-ink-soft')}>
                      {approved ? c.preview.visibleSpecialist : c.preview.visibleYou}
                    </span>
                    <button
                      type="button"
                      data-testid="preview-consent"
                      aria-pressed={approved}
                      onClick={() => setApproved((v) => !v)}
                      className={cn(
                        'inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg bg-night px-4 py-1 text-white transition-colors hover:bg-night-2',
                        labelMd,
                      )}
                    >
                      <CheckCircle2 size={16} aria-hidden />
                      <span>{approved ? c.preview.revoke : c.preview.approve}</span>
                    </button>
                  </div>
                </div>

                <footer className="flex items-center justify-between gap-4 pt-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <img
                      src={SPECIALIST_AVATARS[0]}
                      alt={c.preview.specialist}
                      className="h-10 w-10 shrink-0 rounded-full border border-line object-cover"
                    />
                    <div className="flex min-w-0 flex-col">
                      <span className={titleMd}>{c.preview.specialist}</span>
                      <span className={cn(bodySm, 'text-ink-soft')}>{c.preview.specialistMeta}</span>
                    </div>
                  </div>
                  <span className={cn(monoSm, 'shrink-0 text-ink-soft')}>{c.preview.next}</span>
                </footer>
              </article>
            </div>
          </div>
        </section>

        {/* How Lumen works */}
        <section id="how-it-works" className={cn('scroll-mt-20', section, 'border-y border-line bg-low')}>
          <div className="mx-auto flex max-w-[1280px] flex-col gap-8">
            <div className="flex max-w-[720px] flex-col gap-1">
              <h2 className={cn(headlineLg, 'text-ink')}>{c.how.title}</h2>
              <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{c.how.sub}</p>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
              {c.how.steps.map((step, i) => {
                const Icon = HOW_ICONS[i] ?? MessagesSquare;
                return (
                  <article key={step.title} className="flex h-full flex-col gap-4 rounded-xl border border-line bg-card p-6">
                    <div
                      className={cn(
                        'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
                        i === 1 ? 'bg-gold-soft text-gold-ink' : 'bg-mid text-night',
                      )}
                    >
                      <Icon size={20} aria-hidden />
                    </div>
                    <div className="flex flex-col gap-1">
                      <h3 className="font-display text-[18px] leading-6 font-semibold text-ink">{step.title}</h3>
                      <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{step.body}</p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Eight counseling categories + low-data card */}
        <section id="categories" className={cn('scroll-mt-20', section)}>
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-7">
              <div className="flex flex-col gap-1">
                <h2 className={cn(headlineLg, 'text-ink')}>{c.categories.title}</h2>
                <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{c.categories.sub}</p>
              </div>

              <div
                data-testid="category-chips"
                role="group"
                aria-label={c.categories.label}
                className="flex flex-wrap items-center gap-2"
              >
                {c.categories.items.map((item, i) => {
                  const active = i === category;
                  return (
                    <button
                      key={i}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(i)}
                      className={cn(
                        'inline-flex min-h-[32px] items-center gap-1 rounded-full border px-4 py-1 transition-colors',
                        labelMd,
                        active
                          ? 'border-night bg-night text-white'
                          : 'border-line bg-card text-ink hover:bg-mid',
                      )}
                    >
                      {item.name}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col gap-1 rounded-xl border border-line bg-low p-6">
                <span data-testid="category-detail-title" className={titleMd}>
                  {activeCategory.name}
                </span>
                <p data-testid="category-detail-body" className={cn(bodyMd, 'text-pretty text-ink-soft')}>
                  {activeCategory.detail}
                </p>
              </div>
            </div>

            <div className="lg:col-span-5">
              <article className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
                <img
                  src="/landing/low-data.jpg"
                  alt={c.lowData.imageAlt}
                  className="h-44 w-full rounded-lg border border-line object-cover"
                />
                <div className="flex items-center gap-2">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-ink">
                    <Signal size={20} aria-hidden />
                  </div>
                  <h3 className="font-display text-[18px] leading-6 font-semibold text-ink">{c.lowData.title}</h3>
                </div>
                <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{c.lowData.body}</p>
                <div className="flex flex-col gap-2 border-t border-line pt-2">
                  {c.lowData.rows.map(([label, value]) => (
                    <div key={label} className="flex items-center justify-between gap-4">
                      <span className={cn(bodySm, 'text-ink')}>{label}</span>
                      <span className={cn(monoSm, 'text-right text-ink-soft')}>{value}</span>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Verified specialists + anonymous circles */}
        <section id="specialists" className={cn('scroll-mt-20', section, 'border-y border-line bg-low')}>
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-7">
              <div className="flex flex-col gap-1">
                <h2 className={cn(headlineMd, 'text-ink')}>{c.specialists.title}</h2>
                <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{c.specialists.sub}</p>
              </div>

              <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-3">
                {c.specialists.people.map((person, i) => (
                  <article key={person.name} className="flex h-full flex-col gap-2 rounded-xl border border-line bg-card p-4">
                    <img
                      src={SPECIALIST_AVATARS[i]}
                      alt={person.name}
                      className="h-12 w-12 rounded-full border border-line object-cover"
                    />
                    <div className="flex flex-col gap-1">
                      <h3 className={titleMd}>{person.name}</h3>
                      <p className={cn(bodySm, 'text-ink-soft')}>{person.role}</p>
                    </div>
                    <span className={cn(monoSm, 'mt-auto text-ink-soft')}>{person.langs}</span>
                  </article>
                ))}
              </div>
            </div>

            <div id="circles" className="flex scroll-mt-20 flex-col gap-6 lg:col-span-5">
              <div className="flex flex-col gap-1">
                <h2 className={cn(headlineMd, 'text-ink')}>{c.circles.title}</h2>
                <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{c.circles.sub}</p>
              </div>

              <article className="flex flex-1 flex-col justify-between gap-4 rounded-xl border border-line bg-card p-6">
                <img
                  src="/landing/circles.jpg"
                  alt={c.circles.imageAlt}
                  className="h-44 w-full rounded-lg border border-line object-cover"
                />

                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
                    <div className="flex min-w-0 flex-col">
                      <span className={titleMd}>{c.circles.items[0].name}</span>
                      <span className={cn(bodySm, 'text-ink-soft')}>{c.circles.items[0].meta}</span>
                    </div>
                    <span className={cn('shrink-0 rounded-full bg-green-bg px-2 py-1 text-green-ink', labelMd)}>
                      {c.circles.items[0].badge}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-col">
                      <span className={titleMd}>{c.circles.items[1].name}</span>
                      <span className={cn(bodySm, 'text-ink-soft')}>{c.circles.items[1].meta}</span>
                    </div>
                    <span className={cn('shrink-0 rounded-full bg-mid px-2 py-1 text-ink-soft', labelMd)}>
                      {c.circles.items[1].badge}
                    </span>
                  </div>
                </div>

                <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                  <span className={cn(monoSm, 'text-ink-soft')}>{c.circles.joined}</span>
                  <Link
                    href="/anonymous-circles"
                    className={cn(
                      'inline-flex min-h-[36px] items-center justify-center rounded-lg border border-line bg-card px-4 py-1 text-ink transition-colors hover:bg-low',
                      labelMd,
                    )}
                  >
                    {c.circles.explore}
                  </Link>
                </footer>
              </article>
            </div>
          </div>
        </section>

        {/* Closing CTA banner */}
        <section id="sign-in" className={cn('scroll-mt-20', section)}>
          <div className="mx-auto max-w-[1280px]">
            <div className="flex flex-col justify-between gap-6 rounded-xl bg-night p-8 text-white md:flex-row md:items-center">
              <div className="flex max-w-prose flex-col gap-1">
                <h2 className={cn(headlineLg, 'text-white')}>{c.cta.title}</h2>
                <p className={cn(bodyMd, 'text-pretty text-[#858c97]')}>{c.cta.body}</p>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <Link href="/signin" className={cn('inline-flex min-h-[40px] px-6', btnBase, 'bg-gold-soft text-gold-ink transition-opacity hover:opacity-90')}>
                  {c.cta.start}
                </Link>
                <Link href="/signin" className={cn('inline-flex min-h-[40px] px-6', btnBase, 'border border-[#858c97] text-white transition-colors hover:bg-night-2')}>
                  {c.cta.roleSignIn}
                </Link>
              </div>
            </div>
          </div>
        </section>
    </MarketingShell>
  );
}
