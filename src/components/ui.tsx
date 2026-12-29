'use client';

import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { slotDayKind } from '@/lib/format';
import type { Lang } from '@/lib/types';
import { LOCALE, type TKey } from './i18n';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export type TFunc = (key: TKey, vars?: Record<string, string | number>) => string;

export function slotLabel(iso: string, lang: Lang, t: TFunc): string {
  const kind = slotDayKind(iso);
  if (kind === 'today') return `${t('today')} ${timeOfDay(iso)}`;
  if (kind === 'tomorrow') return `${t('tomorrow')} ${timeOfDay(iso)}`;
  const date = new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
  return `${date} · ${timeOfDay(iso)}`;
}

function timeOfDay(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/lumen-logo.png" alt="Lumen" width={size} height={size} className="rounded-[10px] shrink-0" style={{ width: size, height: size }} />
  );
}

export function Spinner({ className = '', size = 16 }: { className?: string; size?: number }) {
  return <Loader2 size={size} className={cn('spin', className)} aria-hidden />;
}

function initialsOf(name: string): string {
  const parts = name.replace(/^@/, '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'L';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Avatar({
  name,
  src,
  size = 40,
  lowData = false,
  className = '',
}: {
  name: string;
  src?: string;
  size?: number;
  lowData?: boolean;
  className?: string;
}) {
  const showImage = Boolean(src) && !lowData;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-line-soft bg-highest font-display font-semibold text-ink-soft select-none',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" width={size} height={size} className="avatar-img h-full w-full" />
      ) : (
        initialsOf(name)
      )}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-md',
  dismissable = true,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  dismissable?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissable) onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, dismissable]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div
        className="absolute inset-0 bg-night/45 backdrop-blur-[2px] fade-in"
        onClick={() => {
          if (dismissable) onClose();
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'relative z-10 w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl rise-in sm:rounded-2xl',
          maxWidth,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-soft px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold leading-tight text-ink">{title}</h2>
            {subtitle ? <p className="mt-1 text-[13px] leading-snug text-ink-soft">{subtitle}</p> : null}
          </div>
          {dismissable ? (
            <button type="button" onClick={onClose} className="btn btn-soft btn-icon -mr-1 shrink-0" aria-label="Close dialog">
              <X size={18} />
            </button>
          ) : null}
        </div>
        <div className="thin-scroll max-h-[72vh] overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
      </div>
    </div>
  );
}

export function Alert({
  tone = 'error',
  children,
  className = '',
}: {
  tone?: 'error' | 'success' | 'info' | 'warning';
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<string, string> = {
    error: 'border-[#efc4bf] bg-red-bg text-red-ink',
    success: 'border-[#a9dcc2] bg-green-bg text-green-ink',
    info: 'border-line-soft bg-low text-ink',
    warning: 'border-[#f0d3a8] bg-gold-bg text-gold-ink',
  };
  return <div className={cn('rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed', styles[tone], className)}>{children}</div>;
}

export function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1.5" aria-hidden>
      <span className="typing-dot" />
      <span className="typing-dot" />
      <span className="typing-dot" />
    </span>
  );
}

export function useToast(): { toast: { message: string; tone: 'success' | 'error' | 'info' } | null; showToast: (message: string, tone?: 'success' | 'error' | 'info') => void; clearToast: () => void } {
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(id);
  }, [toast]);
  return {
    toast,
    showToast: (message, tone = 'success') => setToast({ message, tone }),
    clearToast: () => setToast(null),
  };
}

export function Toast({ toast }: { toast: { message: string; tone: 'success' | 'error' | 'info' } | null }) {
  if (!toast) return null;
  const styles =
    toast.tone === 'error'
      ? 'bg-red-ink text-white'
      : toast.tone === 'info'
        ? 'bg-night text-white'
        : 'bg-green-ink text-white';
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex justify-center px-4 sm:bottom-8">
      <div className={cn('fade-in max-w-md rounded-xl px-4 py-3 text-[13px] font-medium shadow-xl', styles)} role="status">
        {toast.message}
      </div>
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-ink-soft">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
