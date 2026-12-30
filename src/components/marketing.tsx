'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { cn } from './ui';

export type MarketingLang = 'en' | 'fr' | 'pidgin';

export const LANG_OPTIONS: Array<{ id: MarketingLang; label: string }> = [
  { id: 'en', label: 'EN' },
  { id: 'fr', label: 'FR' },
  { id: 'pidgin', label: 'Pidgin' },
];

export type MarketingNavKey = 'how' | 'areas' | 'specialists' | 'circles';

export const MARKETING_NAV: Array<{ key: MarketingNavKey; href: string }> = [
  { key: 'how', href: '/how-it-works' },
  { key: 'areas', href: '/support-areas' },
  { key: 'specialists', href: '/counselors' },
  { key: 'circles', href: '/anonymous-circles' },
];

type ShellCopy = {
  nav: Record<MarketingNavKey, string>;
  signIn: string;
  start: string;
  become: string;
  tagline: string;
  consent: string;
  langs: string;
};

const SHELL_COPY: Record<MarketingLang, ShellCopy> = {
  en: {
    nav: { how: 'How it works', areas: 'Support areas', specialists: 'Specialists', circles: 'Anonymous Circles' },
    signIn: 'Sign in',
    start: 'Start AI guidance',
    become: 'Become a counselor',
    tagline: '· Private AI guidance & verified counseling',
    consent: 'Consent-controlled summaries',
    langs: 'EN · FR · Pidgin',
  },
  fr: {
    nav: { how: 'Comment ça marche', areas: 'Domaines d’accompagnement', specialists: 'Spécialistes', circles: 'Cercles anonymes' },
    signIn: 'Se connecter',
    start: 'Démarrer l’orientation IA',
    become: 'Devenir conseiller',
    tagline: '· Orientation IA privée & accompagnement vérifié',
    consent: 'Résumés contrôlés par vous',
    langs: 'FR · EN · Pidgin',
  },
  pidgin: {
    nav: { how: 'How e dey work', areas: 'Areas wey we support', specialists: 'Specialists', circles: 'Anonymous Circles' },
    signIn: 'Sign in',
    start: 'Start AI guidance',
    become: 'Become a counselor',
    tagline: '· Private AI guidance & verified counseling',
    consent: 'Consent-controlled summaries',
    langs: 'EN · FR · Pidgin',
  },
};

// Type scale from the Stitch export, mapped onto the project's Outfit / Commissioner / Spline Sans Mono.
export const labelLg = 'text-[14px] leading-[20px] font-semibold tracking-[0.1px]';
export const labelMd = 'text-[12px] leading-4 font-semibold tracking-[0.2px]';
export const labelSm = 'text-[12px] leading-[14px] font-medium tracking-[0.25px]';
export const monoSm = 'font-mono text-[12px] leading-4 font-medium tabular-nums';
export const bodySm = 'text-[13px] leading-[18px]';
export const bodyMd = 'text-[14px] leading-[21px]';
export const bodyLg = 'text-[16px] leading-6';
export const titleMd = 'font-display text-[16px] leading-[22px] font-semibold';
export const titleLg = 'font-display text-[18px] leading-6 font-semibold';
export const headlineSm = 'font-display text-[20px] leading-[26px] font-semibold';
export const headlineMd = 'font-display text-[24px] leading-[30px] font-semibold tracking-[-0.15px]';
export const headlineLg = 'font-display text-[32px] leading-[38px] font-semibold tracking-[-0.25px] text-balance';
export const displayLg =
  'font-display text-[28px] leading-[34px] font-semibold tracking-[-0.25px] text-balance sm:text-[40px] sm:leading-[48px] sm:tracking-[-0.5px]';

export const btnBase = 'items-center justify-center gap-2 rounded-lg py-2 ' + labelLg;
export const btnPrimary = btnBase + ' bg-night text-white transition-colors hover:bg-night-2';
export const btnSecondary = btnBase + ' border border-line bg-card text-ink transition-colors hover:bg-low';
export const btnGold = btnBase + ' bg-gold-soft text-gold-ink transition-opacity hover:opacity-90';
export const btnGoldOutline = btnBase + ' border border-gold bg-gold-soft text-gold-ink transition-opacity hover:opacity-90';
export const btnNightOutline = btnBase + ' border border-[#858c97] text-white transition-colors hover:bg-night-2';

export const section = 'px-6 py-12';
export const sectionBand = 'border-y border-line bg-low px-6 py-12';
export const inner = 'mx-auto w-full max-w-[1280px]';

export function useMarketingLang() {
  const [lang, setLang] = useState<MarketingLang>('en');

  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang === 'pidgin' ? 'en' : lang;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [lang]);

  return [lang, setLang] as const;
}

export function MarketingShell({
  testId,
  active,
  lang,
  onLangChange,
  headerAction,
  children,
}: {
  testId: string;
  active?: MarketingNavKey;
  lang: MarketingLang;
  onLangChange: (lang: MarketingLang) => void;
  headerAction?: { label: string; href: string };
  children: React.ReactNode;
}) {
  const c = SHELL_COPY[lang];
  const action = headerAction ?? { label: c.start, href: '/signin' };
  const navLink = 'rounded-lg px-4 py-2 transition-colors ' + labelLg;
  const actionClass = cn('hidden min-h-[40px] px-6 sm:inline-flex', btnPrimary);

  return (
    <div data-testid={testId} className="flex min-h-screen flex-col bg-paper">
      <header className="sticky top-0 z-20 border-b border-line bg-card">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 rounded-lg text-night">
              <img src="/lumen-logo.png" alt="Lumen logo" className="h-9 w-9 rounded-full border border-line object-cover" />
              <span className="font-display text-[20px] leading-[26px] font-semibold text-ink">Lumen</span>
            </Link>

            <nav aria-label="Primary" className="hidden items-center gap-2 md:flex">
              {MARKETING_NAV.map((item) => {
                const isActive = active === item.key;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={cn(navLink, isActive ? 'bg-mid text-night' : 'text-ink-soft hover:bg-low hover:text-ink')}
                  >
                    {c.nav[item.key]}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center gap-1 rounded-full border border-line bg-low p-1"
            >
              {LANG_OPTIONS.map((opt) => {
                const pressed = lang === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => onLangChange(opt.id)}
                    className={cn(
                      'rounded-full px-2 py-1 transition-colors',
                      labelMd,
                      pressed ? 'bg-night text-white' : 'text-ink-soft hover:text-ink',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <Link href="/signin" className={cn('inline-flex min-h-[40px] px-4 sm:px-6', btnSecondary)}>
              {c.signIn}
            </Link>

            {action.href.startsWith('#') ? (
              <a href={action.href} className={actionClass}>
                {action.label}
              </a>
            ) : (
              <Link href={action.href} className={actionClass}>
                {action.label}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {children}
      </main>

      <footer className="border-t border-line bg-card">
        <div className="mx-auto flex max-w-[1280px] flex-col items-center justify-between gap-4 px-6 py-6 sm:flex-row">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <img src="/lumen-logo.png" alt="Lumen logo" className="h-7 w-7 rounded-full border border-line object-cover" />
            <span className={titleMd}>Lumen</span>
            <span className={cn(bodySm, 'text-ink-soft')}>{c.tagline}</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
            <Link href="/become-a-counselor" className={cn(bodySm, 'font-semibold text-ink transition-colors hover:text-gold')}>
              {c.become}
            </Link>
            <span className={cn(bodySm, 'text-ink-soft')}>{c.consent}</span>
            <span className={cn(monoSm, 'text-ink-soft')}>{c.langs}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export type FilterOption = { id: string; label: string };

export function FilterChips({
  ariaLabel,
  testId,
  options,
  value,
  onChange,
}: {
  ariaLabel: string;
  testId: string;
  options: FilterOption[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div data-testid={testId} role="group" aria-label={ariaLabel} className="flex flex-wrap items-center gap-2">
      {options.map((opt) => {
        const active = opt.id === value;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={cn(
              'inline-flex min-h-[32px] items-center rounded-full border px-4 py-1 transition-colors',
              labelMd,
              active ? 'border-night bg-night text-white' : 'border-line bg-card text-ink hover:bg-mid',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function SectionBadge({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="inline-flex min-h-[32px] items-center gap-1 rounded-full bg-gold-soft px-4 py-1 text-gold-ink">
      <Icon size={16} aria-hidden />
      <span className={labelMd}>{children}</span>
    </div>
  );
}

export function SmallAction({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1 rounded-lg bg-night px-4 py-1 text-white transition-colors hover:bg-night-2',
        labelMd,
      )}
    >
      {children}
    </Link>
  );
}

export function InfoTile({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-low p-4">
      <span className={titleMd}>{title}</span>
      <span className={cn(bodySm, 'text-ink-soft')}>{children}</span>
    </div>
  );
}

export function CtaBanner({
  id,
  title,
  body,
  children,
}: {
  id?: string;
  title: string;
  body: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className={section}>
      <div className={inner}>
        <div className="flex flex-col justify-between gap-6 rounded-xl bg-night p-8 text-white md:flex-row md:items-center">
          <div className="flex max-w-prose flex-col gap-1">
            <h2 className={cn(headlineLg, 'text-white')}>{title}</h2>
            <p className={cn(bodyMd, 'text-pretty text-[#858c97]')}>{body}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">{children}</div>
        </div>
      </div>
    </section>
  );
}
