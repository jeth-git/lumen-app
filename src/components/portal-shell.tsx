'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BadgeCheck, CreditCard, LayoutGrid, LogOut, ShieldCheck, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { api } from './api-client';
import { tEn } from './i18n';
import { Avatar, cn, LogoMark } from './ui';

type NavItem = { href: string; label: string; icon: typeof UsersRound };

const NAV: Record<'counselor' | 'admin', NavItem[]> = {
  counselor: [
    { href: '/counselor', label: tEn('cp_nav_clients'), icon: UsersRound },
    { href: '/counselor/credentials', label: tEn('cp_nav_credentials'), icon: BadgeCheck },
  ],
  admin: [
    { href: '/admin', label: tEn('ap_nav_verification'), icon: ShieldCheck },
    { href: '/admin/categories', label: tEn('ap_nav_categories'), icon: LayoutGrid },
    { href: '/admin/payments', label: tEn('ap_nav_payments'), icon: CreditCard },
  ],
};

export function PortalShell({
  portal,
  user,
  badge,
  children,
}: {
  portal: 'counselor' | 'admin';
  user: { name: string; email: string; avatar?: string };
  badge?: { label: string; tone: 'green' | 'gold' | 'red' };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const nav = NAV[portal];

  const isActive = (href: string) => {
    if (href === '/counselor' || href === '/admin') return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const signOut = async () => {
    setBusy(true);
    try {
      await api('auth/logout', { method: 'POST', body: {} });
    } catch {
      /* ignore */
    }
    router.push('/');
    router.refresh();
  };

  const badgeClass = badge
    ? badge.tone === 'green'
      ? 'pill-green'
      : badge.tone === 'red'
        ? 'pill-red'
        : 'pill-gold'
    : '';

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line-soft bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
        <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center gap-3 px-4 sm:px-6">
          <Link href={portal === 'admin' ? '/admin' : '/counselor'} className="flex shrink-0 items-center gap-2.5" aria-label="Lumen home">
            <LogoMark size={34} />
            <span className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">Lumen</span>
          </Link>
          <span className="hidden h-6 w-px bg-line sm:block" />
          <span className="pill pill-gold hidden sm:inline-flex">{portal === 'admin' ? tEn('ap_portal') : tEn('cp_portal')}</span>

          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Portal">
            {nav.map((item) => {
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
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            {portal === 'admin' ? (
              <span className="pill pill-green hidden md:inline-flex">
                <ShieldCheck size={13} />
                {tEn('ap_2fa')}
              </span>
            ) : badge ? (
              <span className={cn('pill hidden md:inline-flex', badgeClass)}>
                {badge.tone === 'green' ? <ShieldCheck size={13} /> : null}
                {badge.label}
              </span>
            ) : null}

            <span className="hidden items-center gap-2 rounded-full border border-line-soft bg-white py-1 pl-1 pr-3 xl:inline-flex">
              <Avatar name={user.name} src={user.avatar} size={28} />
              <span className="max-w-[150px] truncate text-[12px] font-semibold text-ink">{user.name}</span>
            </span>

            <button type="button" onClick={signOut} disabled={busy} className="btn btn-soft btn-icon" title={tEn('sign_out')} aria-label={tEn('sign_out')}>
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Mobile tabs */}
        <nav className="flex gap-1 overflow-x-auto border-t border-line-soft px-3 py-2 no-scrollbar lg:hidden" aria-label="Portal mobile">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[12.5px] font-semibold transition-colors',
                  active ? 'bg-night text-white' : 'text-ink-soft hover:bg-mid',
                )}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={14} />
                {item.label}
              </Link>
            );
          })}
          {portal === 'counselor' && badge ? (
            <span className={cn('pill ml-auto hidden shrink-0 sm:inline-flex md:hidden', badgeClass)}>{badge.label}</span>
          ) : null}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 pb-14 pt-6 sm:px-6">{children}</main>
    </div>
  );
}
