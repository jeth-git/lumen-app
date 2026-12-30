'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { HeartHandshake, LineChart, LogOut, MessagesSquare, Sparkles, WifiOff } from 'lucide-react';
import type { Lang } from '@/lib/types';
import { api } from './api-client';
import type { TKey } from './i18n';
import { Avatar, cn, LogoMark } from './ui';
import { useWorkspace } from './workspace-provider';

const NAV: Array<{ href: string; key: TKey; icon: typeof Sparkles }> = [
  { href: '/guidance', key: 'nav_guidance', icon: Sparkles },
  { href: '/specialists', key: 'nav_specialists', icon: HeartHandshake },
  { href: '/circles', key: 'nav_circles', icon: MessagesSquare },
  { href: '/progress', key: 'nav_progress', icon: LineChart },
];

const LANGS: Array<{ id: Lang; short: string }> = [
  { id: 'en', short: 'EN' },
  { id: 'fr', short: 'FR' },
  { id: 'pidgin', short: 'Pidgin' },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, t, lang, lowData, updateMe } = useWorkspace();
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState<string>('');

  const nickname = user.nickname ? `@${user.nickname}` : user.name.split(' ')[0];

  const changeLang = async (next: Lang) => {
    if (next === lang || busy) return;
    setBusy('lang');
    try {
      await updateMe({ lang: next });
    } catch {
      router.push('/signin');
    } finally {
      setBusy('');
    }
  };

  const toggleLowData = async () => {
    if (busy) return;
    setBusy('low');
    try {
      await updateMe({ lowData: !lowData });
    } catch {
      router.push('/signin');
    } finally {
      setBusy('');
    }
  };

  const signOut = async () => {
    try {
      await api('auth/logout', { method: 'POST', body: {} });
    } catch {
      /* ignore */
    }
    router.push('/');
    router.refresh();
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line-soft bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center gap-3 px-4 sm:px-6">
          <Link href="/guidance" className="flex shrink-0 items-center gap-2.5" aria-label="Lumen home">
            <LogoMark size={34} />
            <span className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">Lumen</span>
          </Link>

          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Primary">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex h-9 items-center gap-2 rounded-full px-3.5 text-[13px] font-semibold transition-colors',
                    active ? 'bg-night text-white' : 'text-ink-soft hover:bg-mid hover:text-ink',
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  <Icon size={15} strokeWidth={2.2} />
                  {t(item.key)}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <div className="flex items-center rounded-full bg-mid p-0.5" role="group" aria-label="Language">
              {LANGS.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => changeLang(l.id)}
                  disabled={busy === 'lang'}
                  className={cn(
                    'h-7 rounded-full px-2.5 text-[11.5px] font-semibold transition-colors',
                    lang === l.id ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:text-ink',
                  )}
                  aria-pressed={lang === l.id}
                >
                  {l.short}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleLowData}
              disabled={busy === 'low'}
              title={t('low_data_title')}
              className={cn(
                'hidden h-8 items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-semibold transition-colors sm:inline-flex',
                lowData ? 'border-transparent bg-gold-soft text-ink' : 'border-line bg-white text-ink-soft hover:bg-low',
              )}
              aria-pressed={lowData}
            >
              <WifiOff size={13} />
              {lowData ? t('low_data_on') : t('low_data_off')}
            </button>

            <span className="hidden items-center gap-2 rounded-full border border-line-soft bg-white py-1 pl-1 pr-3 md:inline-flex">
              <Avatar name={user.name} src={user.avatar} size={28} lowData={lowData} />
              <span className="max-w-[120px] truncate text-[12px] font-semibold text-ink">{nickname}</span>
            </span>

            <button type="button" onClick={signOut} className="btn btn-soft btn-icon" title={t('sign_out')} aria-label={t('sign_out')}>
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {lowData ? (
          <div className="border-t border-[#f0d3a8] bg-gold-bg px-4 py-1.5 text-center text-[11.5px] font-medium text-gold-ink sm:hidden">
            {t('low_data_title')}
          </div>
        ) : null}
      </header>

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 pb-28 pt-6 sm:px-6 lg:pb-12">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Primary mobile"
      >
        <div className="mx-auto flex max-w-lg items-stretch justify-around px-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-1 flex-col items-center gap-1 px-1 py-2.5 text-[10.5px] font-semibold leading-none transition-colors',
                  active ? 'text-ink' : 'text-mute hover:text-ink',
                )}
                aria-current={active ? 'page' : undefined}
              >
                <span className={cn('flex h-7 w-12 items-center justify-center rounded-full', active && 'bg-night text-white')}>
                  <Icon size={16} strokeWidth={2.2} />
                </span>
                <span className="max-w-full truncate">{t(item.key)}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
