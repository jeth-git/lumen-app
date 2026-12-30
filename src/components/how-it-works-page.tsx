'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  MessageCircle,
  Route,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import { cn } from './ui';
import {
  CtaBanner,
  MarketingShell,
  SectionBadge,
  bodyLg,
  bodyMd,
  bodySm,
  btnGold,
  btnNightOutline,
  displayLg,
  headlineLg,
  headlineMd,
  inner,
  labelMd,
  labelSm,
  monoSm,
  section,
  sectionBand,
  titleLg,
  titleMd,
  useMarketingLang,
  type MarketingLang,
} from './marketing';

type SummaryCopy = {
  title: string;
  needed: string;
  approved: string;
  sharedLabel: string;
  sharedValue: string;
  neverLabel: string;
  neverValue: string;
  visibleYou: string;
  visibleSpecialist: string;
  approve: string;
  revoke: string;
};

type HowCopy = {
  badge: string;
  headline: string;
  subtitle: string;
  stagesTitle: string;
  stages: string[];
  stage1: { kicker: string; title: string; body: string; chips: string[]; alt: string };
  stage2: { kicker: string; title: string; body: string; card: SummaryCopy };
  stage3: { kicker: string; title: string; body: string; specialist: string; specialistMeta: string; alt: string };
  stage4: { kicker: string; title: string; body: string; alt: string };
  roles: { title: string; sub: string; items: Array<{ label: string; title: string; body: string }> };
  faq: { title: string; items: Array<{ q: string; a: string }> };
  cta: { title: string; body: string; start: string; back: string };
};

const COPY: Record<MarketingLang, HowCopy> = {
  en: {
    badge: 'Continuity of care · Privacy first',
    headline: 'How Lumen supports you from first thought to human care',
    subtitle:
      'Start privately with AI guidance under a protected nickname. When you are ready for a human counselor, approve a concise summary so your context carries forward without repeating your story.',
    stagesTitle: 'Four connected stages',
    stages: [
      '1. Private AI Guidance',
      '2. Consent-Controlled Summary',
      '3. Verified Specialist Booking',
      '4. Progress & Anonymous Circles',
    ],
    stage1: {
      kicker: 'Stage 1 · Immediate access',
      title: 'Start privately in your preferred language',
      body: 'You sign in under a generated nickname such as @QuietRiver. Pick one of eight everyday support areas or begin typing in English, French, or Pidgin. Low-data mode keeps conversations fast on limited connections.',
      chips: ['Nickname-only identity', 'EN · FR · Pidgin', 'Low-data toggle'],
      alt: 'Young adult in a quiet sunlit room taking a calm moment for private reflection',
    },
    stage2: {
      kicker: 'Stage 2 · Explicit consent',
      title: 'Review and approve your Case Summary',
      body: 'When you decide you would like human support, Lumen drafts a short Case Summary covering your main concern, timeline, and language preference. Your full AI chat stays private—only the approved summary is shared.',
      card: {
        title: 'Case Summary #LM-204',
        needed: 'Consent needed',
        approved: 'Consent approved',
        sharedLabel: 'Shared if approved',
        sharedValue: 'Topic, 3-week timeline, preferred language',
        neverLabel: 'Never shared',
        neverValue: 'Raw AI chat transcript or personal identity',
        visibleYou: 'Visible to: You only',
        visibleSpecialist: 'Shared with: Dr. Amara Okafor',
        approve: 'Approve & share',
        revoke: 'Revoke consent',
      },
    },
    stage3: {
      kicker: 'Stage 3 · Vetted human care',
      title: 'Book a verified specialist without starting over',
      body: 'Filter specialists by focus area, experience, and language. Every counselor completes credential review and two-factor authentication. Choose a 45-minute text or video slot, and your approved summary arrives beforehand.',
      specialist: 'Dr. Amara Okafor',
      specialistMeta: 'Academic & Career · 2FA verified · EN, Pidgin',
      alt: 'Online counseling session on a tablet in soft morning daylight',
    },
    stage4: {
      kicker: 'Stage 4 · Ongoing continuity',
      title: 'Track your progress and join Anonymous Circles',
      body: 'After each session, revisit shared continuity goals and action steps in My Progress. Between 1:1 sessions, join small, counselor-moderated Anonymous Circles under your nickname.',
      alt: 'Small supportive peer group listening in a sunlit studio',
    },
    roles: {
      title: 'Clear separation across every role',
      sub: 'Lumen keeps client privacy, clinical counseling, and platform verification strictly separated.',
      items: [
        {
          label: 'Client',
          title: 'Protected nickname & consent',
          body: 'Controls AI guidance, approves or revokes Case Summaries, books sessions, and joins Anonymous Circles.',
        },
        {
          label: 'Counselor',
          title: '2FA-verified portal',
          body: 'Reviews only consent-approved summaries, conducts sessions, and updates shared continuity notes.',
        },
        {
          label: 'Admin',
          title: 'Credential & safety oversight',
          body: 'Verifies counselor licenses and monitors circle safety without reading private client conversations.',
        },
      ],
    },
    faq: {
      title: 'Common questions',
      items: [
        {
          q: 'Does a counselor see my full AI chat history?',
          a: 'No. Your AI conversations remain private. A specialist only sees the structured Case Summary after you review and tap Approve & share.',
        },
        {
          q: 'Can I switch between English, French, and Pidgin?',
          a: 'Yes. You can switch languages anytime in the top bar, and filter specialists by the languages they speak.',
        },
        {
          q: 'How does Low-data mode help on slower networks?',
          a: 'Low-data mode prioritizes lightweight text guidance and reduces heavy media so sessions stay reliable on low-bandwidth mobile data.',
        },
      ],
    },
    cta: {
      title: 'Ready to begin at your own pace?',
      body: 'Open private AI guidance under your nickname or sign in to your role workspace.',
      start: 'Start AI guidance',
      back: 'Back to home',
    },
  },
  fr: {
    badge: 'Continuité des soins · Confidentialité d’abord',
    headline: 'Comment Lumen vous accompagne de la première réflexion au suivi humain',
    subtitle:
      'Commencez en privé avec Lumen IA sous un pseudonyme protégé. Lorsque vous êtes prêt, approuvez un résumé clair afin de ne jamais répéter votre histoire.',
    stagesTitle: 'Quatre étapes liées',
    stages: [
      '1. Orientation IA privée',
      '2. Résumé contrôlé par vous',
      '3. Réservation d’un spécialiste vérifié',
      '4. Progrès & Cercles anonymes',
    ],
    stage1: {
      kicker: 'Étape 1 · Accès immédiat',
      title: 'Commencez en privé dans votre langue',
      body: 'Vous vous connectez sous un pseudonyme généré comme @QuietRiver. Choisissez l’un des huit domaines du quotidien ou commencez à écrire en français, en anglais ou en pidgin. Le mode faible consommation garde les échanges fluides sur les connexions limitées.',
      chips: ['Identité par pseudonyme', 'FR · EN · Pidgin', 'Mode faible consommation'],
      alt: 'Jeune adulte dans une pièce calme et ensoleillée, prenant un moment de réflexion privée',
    },
    stage2: {
      kicker: 'Étape 2 · Consentement explicite',
      title: 'Relisez et approuvez votre résumé de dossier',
      body: 'Lorsque vous souhaitez un accompagnement humain, Lumen rédige un court résumé de dossier avec votre préoccupation principale, votre chronologie et votre langue préférée. Votre conversation IA complète reste privée—seul le résumé approuvé est partagé.',
      card: {
        title: 'Résumé de dossier #LM-204',
        needed: 'Consentement requis',
        approved: 'Consentement approuvé',
        sharedLabel: 'Partagé si approuvé',
        sharedValue: 'Sujet, chronologie sur 3 semaines, langue préférée',
        neverLabel: 'Jamais partagé',
        neverValue: 'Transcription brute de la conversation IA ou identité personnelle',
        visibleYou: 'Visible par : vous uniquement',
        visibleSpecialist: 'Partagé avec : Dr Amara Okafor',
        approve: 'Approuver & partager',
        revoke: 'Retirer le consentement',
      },
    },
    stage3: {
      kicker: 'Étape 3 · Soins humains vérifiés',
      title: 'Réservez un spécialiste vérifié sans tout recommencer',
      body: 'Filtrez les spécialistes par domaine, expérience et langue. Chaque conseiller passe une vérification de diplôme et une authentification à deux facteurs. Choisissez un créneau de 45 minutes en texte ou en vidéo : votre résumé approuvé lui parvient à l’avance.',
      specialist: 'Dr Amara Okafor',
      specialistMeta: 'Études & carrière · vérifiée en 2FA · FR, EN',
      alt: 'Séance de conseil en ligne sur une tablette dans une douce lumière matinale',
    },
    stage4: {
      kicker: 'Étape 4 · Continuité dans le temps',
      title: 'Suivez vos progrès et rejoignez les Cercles anonymes',
      body: 'Après chaque séance, retrouvez vos objectifs partagés et vos étapes concrètes dans Mes progrès. Entre deux séances individuelles, rejoignez de petits Cercles anonymes modérés par un conseiller, sous votre pseudonyme.',
      alt: 'Petit groupe de soutien à l’écoute dans un studio ensoleillé',
    },
    roles: {
      title: 'Une séparation claire entre chaque rôle',
      sub: 'Lumen sépare strictement la vie privée des clients, le conseil clinique et la vérification de la plateforme.',
      items: [
        {
          label: 'Client',
          title: 'Pseudonyme protégé & consentement',
          body: 'Contrôle l’orientation IA, approuve ou retire les résumés de dossier, réserve des séances et rejoint les Cercles anonymes.',
        },
        {
          label: 'Conseiller',
          title: 'Portail vérifié par 2FA',
          body: 'Consulte uniquement les résumés approuvés, mène les séances et met à jour les notes de suivi partagées.',
        },
        {
          label: 'Admin',
          title: 'Supervision des diplômes & de la sécurité',
          body: 'Vérifie les licences des conseillers et surveille la sécurité des cercles sans lire les conversations privées.',
        },
      ],
    },
    faq: {
      title: 'Questions fréquentes',
      items: [
        {
          q: 'Un conseiller voit-il tout mon historique de conversation IA ?',
          a: 'Non. Vos conversations IA restent privées. Le spécialiste ne voit que le résumé de dossier structuré, après que vous avez relu et touché Approuver & partager.',
        },
        {
          q: 'Puis-je basculer entre le français, l’anglais et le pidgin ?',
          a: 'Oui. Vous pouvez changer de langue à tout moment dans la barre supérieure et filtrer les spécialistes selon les langues qu’ils parlent.',
        },
        {
          q: 'Comment le mode faible consommation aide-t-il sur les réseaux lents ?',
          a: 'Le mode faible consommation privilégie un accompagnement textuel léger et réduit les médias lourds pour que les séances restent fiables sur les données mobiles limitées.',
        },
      ],
    },
    cta: {
      title: 'Prêt à commencer à votre rythme ?',
      body: 'Ouvrez l’orientation IA privée sous votre pseudonyme ou connectez-vous à votre espace de rôle.',
      start: 'Démarrer l’orientation IA',
      back: 'Retour à l’accueil',
    },
  },
  pidgin: {
    badge: 'Care wey continue · Privacy first',
    headline: 'How Lumen dey support you from first thought reach real counselor',
    subtitle:
      'Start privately with Lumen AI under your secret nickname. When you ready for human counselor, approve your short summary so you no go repeat story.',
    stagesTitle: 'Four stages wey connect',
    stages: [
      '1. Private AI Guidance',
      '2. Summary wey you control',
      '3. Book verified specialist',
      '4. Progress & Anonymous Circles',
    ],
    stage1: {
      kicker: 'Stage 1 · Start sharp-sharp',
      title: 'Start privately for language wey you like',
      body: 'You sign in with nickname wey system generate like @QuietRiver. Pick one of the eight everyday support areas or just start typing for English, French, or Pidgin. Low-data mode dey keep conversation fast even when connection weak.',
      chips: ['Nickname only identity', 'EN · FR · Pidgin', 'Low-data toggle'],
      alt: 'Young adult for quiet room wey sun dey shine, dey take calm moment for private reflection',
    },
    stage2: {
      kicker: 'Stage 2 · You must agree first',
      title: 'Check and approve your Case Summary',
      body: 'When you decide say you want human support, Lumen go write short Case Summary wey cover your main worry, timeline, and language you prefer. Your full AI chat dey private—na only the summary wey you approve dem go share.',
      card: {
        title: 'Case Summary #LM-204',
        needed: 'We need your consent',
        approved: 'Consent approved',
        sharedLabel: 'Dem go share if you approve',
        sharedValue: 'Topic, 3-week timeline, language you prefer',
        neverLabel: 'Dem no go ever share',
        neverValue: 'Raw AI chat transcript or your real identity',
        visibleYou: 'Only you fit see am',
        visibleSpecialist: 'Dem share am with: Dr. Amara Okafor',
        approve: 'Approve & share',
        revoke: 'Remove consent',
      },
    },
    stage3: {
      kicker: 'Stage 3 · Human care wey dem verify',
      title: 'Book verified specialist without start over',
      body: 'Filter specialists by area, experience, and language. Every counselor dey pass credential check and two-factor authentication. Pick 45-minute text or video slot, and your approved summary go reach dem before time.',
      specialist: 'Dr. Amara Okafor',
      specialistMeta: 'Academic & Career · 2FA verified · EN, Pidgin',
      alt: 'Online counseling session for tablet inside soft morning light',
    },
    stage4: {
      kicker: 'Stage 4 · Care wey continue',
      title: 'Track your progress and join Anonymous Circles',
      body: 'After each session, come back check your shared goals and action steps for My Progress. Between 1:1 sessions, join small Anonymous Circles wey counselor dey moderate under your nickname.',
      alt: 'Small supportive peer group dey listen inside sunlit studio',
    },
    roles: {
      title: 'Clear separation for every role',
      sub: 'Lumen dey keep client privacy, clinical counseling, and platform verification separate well well.',
      items: [
        {
          label: 'Client',
          title: 'Protected nickname & consent',
          body: 'Dey control AI guidance, approve or remove Case Summaries, book sessions, and join Anonymous Circles.',
        },
        {
          label: 'Counselor',
          title: 'Portal wey 2FA protect',
          body: 'Dey see only summaries wey client approve, dey run sessions, and dey update shared continuity notes.',
        },
        {
          label: 'Admin',
          title: 'Credential & safety oversight',
          body: 'Dey verify counselor license and dey monitor circle safety without reading private client conversations.',
        },
      ],
    },
    faq: {
      title: 'Questions wey people dey ask',
      items: [
        {
          q: 'Counselor go see my full AI chat history?',
          a: 'No. Your AI conversations dey private. Specialist go only see the structured Case Summary after you check am and press Approve & share.',
        },
        {
          q: 'I fit switch between English, French, and Pidgin?',
          a: 'Yes. You can switch language anytime for the top bar, and filter specialists by the language wey dem dey speak.',
        },
        {
          q: 'How Low-data mode dey help when network slow?',
          a: 'Low-data mode dey put lightweight text guidance first and dey reduce heavy media so sessions go still work well on low-bandwidth mobile data.',
        },
      ],
    },
    cta: {
      title: 'You ready to start at your own pace?',
      body: 'Open private AI guidance under your nickname or sign in to your role workspace.',
      start: 'Start AI guidance',
      back: 'Back to home',
    },
  },
};

const STAGE_ANCHORS = ['#stage-1', '#stage-2', '#stage-3', '#stage-4'];

const chipClass = cn('rounded-full border border-line bg-card px-4 py-1 text-ink', labelMd);

export function HowItWorksPage() {
  const [lang, setLang] = useMarketingLang();
  const [approved, setApproved] = useState(false);
  const c = COPY[lang];

  const stageHeader = (kicker: string, icon: React.ReactNode, tone: 'night' | 'gold' | 'mid') => (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
          tone === 'night' && 'border border-line bg-card text-night',
          tone === 'gold' && 'bg-gold-soft text-gold-ink',
          tone === 'mid' && 'bg-mid text-night',
        )}
      >
        {icon}
      </div>
      <span className={cn(monoSm, 'text-ink-soft')}>{kicker}</span>
    </div>
  );

  return (
    <MarketingShell testId="how-it-works" active="how" lang={lang} onLangChange={setLang}>
      <section className={section}>
        <div className={cn(inner, 'grid grid-cols-1 items-center gap-8 lg:grid-cols-12')}>
          <div className="flex flex-col items-start gap-4 lg:col-span-7">
            <SectionBadge icon={Route}>{c.badge}</SectionBadge>
            <h1 id="hiw-headline" className={cn(displayLg, 'text-ink')}>
              {c.headline}
            </h1>
            <p id="hiw-subtitle" className={cn(bodyLg, 'max-w-prose text-pretty text-ink-soft')}>
              {c.subtitle}
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="flex flex-col gap-2 rounded-xl border border-line bg-low p-6">
              <span className={titleMd}>{c.stagesTitle}</span>
              <div className="flex flex-col gap-1">
                {c.stages.map((label, i) => (
                  <a
                    key={STAGE_ANCHORS[i]}
                    href={STAGE_ANCHORS[i]}
                    className={cn(
                      'flex items-center justify-between gap-2 py-1 text-ink transition-colors hover:text-night',
                      i > 0 && 'border-t border-line',
                    )}
                  >
                    <span className={bodyMd}>{label}</span>
                    <ArrowRight size={18} aria-hidden className="shrink-0 text-ink-soft" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={sectionBand}>
        <div className={cn(inner, 'flex flex-col gap-12')}>
          <div id="stage-1" className="grid scroll-mt-24 grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <img
                src="/landing/hero.jpg"
                alt={c.stage1.alt}
                className="h-72 w-full rounded-xl border border-line object-cover"
              />
            </div>
            <div className="flex flex-col gap-4 lg:col-span-6">
              {stageHeader(c.stage1.kicker, <MessageCircle size={20} aria-hidden />, 'night')}
              <h2 className={cn(headlineMd, 'text-balance text-ink')}>{c.stage1.title}</h2>
              <p className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>{c.stage1.body}</p>
              <div className="flex flex-wrap gap-2">
                {c.stage1.chips.map((chip) => (
                  <span key={chip} className={chipClass}>
                    {chip}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div id="stage-2" className="grid scroll-mt-24 grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-6">
              {stageHeader(c.stage2.kicker, <ClipboardCheck size={20} aria-hidden />, 'gold')}
              <h2 className={cn(headlineMd, 'text-balance text-ink')}>{c.stage2.title}</h2>
              <p className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>{c.stage2.body}</p>
            </div>
            <div className="lg:col-span-6">
              <article className="flex flex-col gap-4 rounded-xl border border-line bg-card p-6">
                <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
                  <span className={cn(titleMd, 'tabular-nums')}>{c.stage2.card.title}</span>
                  <span
                    data-testid="hiw-consent-badge"
                    className={cn(
                      'shrink-0 rounded-full px-2 py-1',
                      labelMd,
                      approved ? 'bg-green-bg text-green-ink' : 'bg-gold-bg text-gold-ink',
                    )}
                  >
                    {approved ? c.stage2.card.approved : c.stage2.card.needed}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="flex flex-col gap-1 rounded-lg border border-line bg-low p-2">
                    <span className={cn(labelSm, 'text-ink-soft')}>{c.stage2.card.sharedLabel}</span>
                    <span className={cn(bodySm, 'text-ink')}>{c.stage2.card.sharedValue}</span>
                  </div>
                  <div className="flex flex-col gap-1 rounded-lg border border-line bg-low p-2">
                    <span className={cn(labelSm, 'text-ink-soft')}>{c.stage2.card.neverLabel}</span>
                    <span className={cn(bodySm, 'text-ink')}>{c.stage2.card.neverValue}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span data-testid="hiw-consent-status" className={cn(monoSm, 'text-ink-soft')}>
                    {approved ? c.stage2.card.visibleSpecialist : c.stage2.card.visibleYou}
                  </span>
                  <button
                    type="button"
                    data-testid="hiw-consent-btn"
                    aria-pressed={approved}
                    onClick={() => setApproved((v) => !v)}
                    className={cn(
                      'inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg bg-night px-4 py-1 text-white transition-colors hover:bg-night-2',
                      labelMd,
                    )}
                  >
                    <CheckCircle2 size={16} aria-hidden />
                    {approved ? c.stage2.card.revoke : c.stage2.card.approve}
                  </button>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>

      <section className={section}>
        <div className={cn(inner, 'flex flex-col gap-12')}>
          <div id="stage-3" className="grid scroll-mt-24 grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <img
                src="/landing/low-data.jpg"
                alt={c.stage3.alt}
                className="h-72 w-full rounded-xl border border-line object-cover"
              />
            </div>
            <div className="flex flex-col gap-4 lg:col-span-6">
              {stageHeader(c.stage3.kicker, <ShieldCheck size={20} aria-hidden />, 'mid')}
              <h2 className={cn(headlineMd, 'text-balance text-ink')}>{c.stage3.title}</h2>
              <p className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>{c.stage3.body}</p>
              <div className="flex items-center gap-2 rounded-xl border border-line bg-low p-4">
                <img
                  src="/avatars/amara.jpg"
                  alt={c.stage3.specialist}
                  className="h-10 w-10 shrink-0 rounded-full border border-line object-cover"
                />
                <div className="flex flex-col">
                  <span className={titleMd}>{c.stage3.specialist}</span>
                  <span className={cn(bodySm, 'text-ink-soft')}>{c.stage3.specialistMeta}</span>
                </div>
              </div>
            </div>
          </div>

          <div id="stage-4" className="grid scroll-mt-24 grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex flex-col gap-4 lg:col-span-6">
              {stageHeader(c.stage4.kicker, <UsersRound size={20} aria-hidden />, 'mid')}
              <h2 className={cn(headlineMd, 'text-balance text-ink')}>{c.stage4.title}</h2>
              <p className={cn(bodyMd, 'max-w-prose text-pretty text-ink-soft')}>{c.stage4.body}</p>
            </div>
            <div className="lg:col-span-6">
              <img
                src="/landing/circles.jpg"
                alt={c.stage4.alt}
                className="h-72 w-full rounded-xl border border-line object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className={sectionBand}>
        <div className={cn(inner, 'flex flex-col gap-8')}>
          <div className="flex max-w-[720px] flex-col gap-1">
            <h2 className={cn(headlineMd, 'text-ink')}>{c.roles.title}</h2>
            <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{c.roles.sub}</p>
          </div>
          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {c.roles.items.map((item) => (
              <article key={item.label} className="flex h-full flex-col gap-2 rounded-xl border border-line bg-card p-6">
                <span className={cn(labelMd, 'text-gold')}>{item.label}</span>
                <h3 className={cn(titleLg, 'text-ink')}>{item.title}</h3>
                <p className={cn(bodyMd, 'text-pretty text-ink-soft')}>{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className={section}>
        <div className={cn(inner, 'flex flex-col gap-6')}>
          <h2 className={cn(headlineMd, 'text-ink')}>{c.faq.title}</h2>
          <div className="flex max-w-3xl flex-col gap-2">
            {c.faq.items.map((item, i) => (
              <details key={item.q} open={i === 0} className="rounded-xl border border-line bg-card p-6">
                <summary className={cn(titleMd, 'cursor-pointer text-ink')}>{item.q}</summary>
                <p className={cn(bodyMd, 'pt-2 text-pretty text-ink-soft')}>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <CtaBanner title={c.cta.title} body={c.cta.body}>
        <Link href="/signin" className={cn('inline-flex min-h-[40px] px-6', btnGold)}>
          {c.cta.start}
        </Link>
        <Link href="/" className={cn('inline-flex min-h-[40px] px-6', btnNightOutline)}>
          {c.cta.back}
        </Link>
      </CtaBanner>
    </MarketingShell>
  );
}
