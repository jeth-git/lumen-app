'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  LogOut,
  MessageSquare,
  SendHorizontal,
  ShieldCheck,
  Video,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type { ChatMessage, Lang, Summary } from '@/lib/types';
import { ApiError, api, errorMessage } from './api-client';
import { translate } from './i18n';
import { Alert, Avatar, LogoMark, Spinner, Toast, cn, slotLabel, useToast, type TFunc } from './ui';

type RoomBooking = {
  id: string;
  code: string;
  slot: string;
  endSlot: string;
  durationMin: number;
  channel: 'video' | 'chat';
  status: 'confirmed' | 'completed' | 'cancelled';
  price: number;
  summaryId?: string;
  summaryCode?: string;
  summaryShared: boolean;
  categoryId: string;
  counselor: { id: string; name: string; avatar?: string; categories: string[] };
  client: { display: string; nickname?: string };
  isToday: boolean;
  createdAt: string;
};

type RoomData = {
  booking: RoomBooking;
  summary: Summary | null;
  messages: ChatMessage[];
  roomUrl: string;
  viewerRole: 'client' | 'counselor' | 'admin';
  lowData: boolean;
};

export function RoomView({
  bookingId,
  viewerRole,
  lang,
  userName,
}: {
  bookingId: string;
  viewerRole: 'client' | 'counselor' | 'admin';
  lang: Lang;
  userName: string;
}) {
  const router = useRouter();
  const t: TFunc = useCallback((key, vars) => translate(lang, key, vars), [lang]);

  const [data, setData] = useState<RoomData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState<'' | 'complete' | 'cancel'>('');
  const [actionError, setActionError] = useState('');
  const { toast, showToast } = useToast();
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const notFoundRef = useRef(false);

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await api<RoomData>(`bookings/${bookingId}`);
        if (silent && notFoundRef.current) return;
        setData(res);
        setNotFound(false);
        notFoundRef.current = false;
      } catch (err) {
        if (err instanceof ApiError && (err.status === 404 || err.status === 401)) {
          notFoundRef.current = true;
          setNotFound(true);
        } else if (!silent) {
          showToast(errorMessage(err), 'error');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [bookingId, showToast],
  );

  useEffect(() => {
    void load();
    const id = window.setInterval(() => {
      if (notFoundRef.current) return;
      void load(true);
    }, 4000);
    return () => window.clearInterval(id);
  }, [load]);

  const messageCount = data?.messages.length ?? 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messageCount]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const res = await api<{ messages: ChatMessage[] }>(`bookings/${bookingId}/messages`, { method: 'POST', body: { text } });
      setDraft('');
      setData((prev) => (prev ? { ...prev, messages: res.messages } : prev));
    } catch (err) {
      showToast(errorMessage(err), 'error');
      if (err instanceof ApiError && err.status === 409) void load(true);
    } finally {
      setSending(false);
    }
  };

  const updateStatus = async (action: 'complete' | 'cancel') => {
    if (busy) return;
    if (action === 'cancel' && !window.confirm(`${t('room_cancel')}?`)) return;
    setBusy(action);
    setActionError('');
    try {
      await api(`bookings/${bookingId}`, { method: 'PATCH', body: { action } });
      await load(true);
      showToast(action === 'complete' ? t('room_ended') : t('room_cancelled'), 'info');
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy('');
    }
  };

  const signOut = async () => {
    try {
      await api('auth/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    router.replace('/');
    router.refresh();
  };

  const backHref = viewerRole === 'counselor' ? '/counselor' : viewerRole === 'admin' ? '/admin' : '/progress';
  const backLabel = viewerRole === 'counselor' ? t('room_back_counselor') : viewerRole === 'admin' ? t('ap_portal') : t('room_back_progress');

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col bg-paper">
        <RoomHeader backHref={backHref} backLabel={backLabel} userName={userName} onSignOut={() => void signOut()} />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-mid text-ink-soft">
            <AlertTriangle size={24} />
          </span>
          <h1 className="mt-4 font-display text-[22px] font-semibold text-ink">{t('room_not_found')}</h1>
          <Link href={backHref} className="btn btn-primary mt-5">
            <ArrowLeft size={15} />
            {backLabel}
          </Link>
        </main>
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="flex min-h-screen flex-col bg-paper">
        <RoomHeader backHref={backHref} backLabel={backLabel} userName={userName} onSignOut={() => void signOut()} />
        <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center gap-2 px-4 py-16 text-[13px] text-mute">
          <Spinner />
          {t('room_loading')}
        </main>
      </div>
    );
  }

  if (!data) return null;

  const { booking, summary, messages, roomUrl, lowData } = data;
  const isClient = viewerRole === 'client';
  const otherName = isClient ? booking.counselor.name : booking.client.display;
  const otherAvatar = isClient ? booking.counselor.avatar : undefined;
  const confirmed = booking.status === 'confirmed';
  const showVideo = booking.channel === 'video' && confirmed && !lowData;
  const isCounselor = viewerRole === 'counselor';

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <RoomHeader backHref={backHref} backLabel={backLabel} userName={userName} onSignOut={() => void signOut()} />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 pb-14 pt-6 sm:px-6">
        {/* Session heading */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar name={otherName} src={otherAvatar} size={48} lowData={lowData} />
            <div className="min-w-0">
              <p className="eyebrow">{t('room_title').toUpperCase()} · #{booking.code}</p>
              <h1 className="mt-0.5 font-display text-[22px] font-semibold leading-tight text-ink sm:text-[26px]">{t('room_session_with', { name: otherName })}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-soft">
                <span className="font-medium text-ink">{slotLabel(booking.slot, lang, t)}</span>
                <span aria-hidden>·</span>
                <span>
                  {booking.durationMin} min · {booking.channel === 'video' ? 'Video' : 'Chat'}
                </span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {booking.status === 'confirmed' ? (
              <span className="pill pill-green">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-green" />
                {t('progress_confirmed')}
              </span>
            ) : booking.status === 'completed' ? (
              <span className="pill pill-gray">{t('room_ended')}</span>
            ) : (
              <span className="pill pill-red">{t('room_cancelled')}</span>
            )}
            <span className="pill pill-outline">
              <ShieldCheck size={12} />
              {t('room_link_note', { name: otherName })}
            </span>
          </div>
        </div>

        {!confirmed ? (
          <Alert tone={booking.status === 'completed' ? 'info' : 'warning'} className="mt-5 flex items-center gap-2">
            {booking.status === 'completed' ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
            <span>{booking.status === 'completed' ? t('room_ended') : t('room_cancelled')}</span>
          </Alert>
        ) : null}

        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_370px]">
          {/* Left: stage */}
          <div className="space-y-5">
            {showVideo ? (
              <section className="card overflow-hidden" aria-label="Video session">
                <div className="relative aspect-video w-full overflow-hidden bg-night">
                  <iframe
                    src={`${roomUrl}#config.prejoinPageEnabled=false`}
                    allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write"
                    className="absolute inset-0 h-full w-full border-0"
                    title={t('room_session_with', { name: otherName })}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <p className="flex items-center gap-2 text-[12.5px] text-ink-soft">
                    <Video size={14} className="shrink-0 text-ink-soft" />
                    {t('room_video_note')}
                  </p>
                  <a href={roomUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm shrink-0">
                    <ExternalLink size={14} />
                    {t('room_open_jitsi')}
                  </a>
                </div>
              </section>
            ) : booking.channel === 'video' && lowData ? (
              <section className="card flex items-start gap-3 border-[#f0d3a8] bg-gold-bg/60 p-5 text-gold-ink" aria-label="Low-data notice">
                <WifiOff size={20} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-display text-[15.5px] font-semibold">{t('room_low_data')}</p>
                  {confirmed ? (
                    <a href={roomUrl} target="_blank" rel="noreferrer" className="link mt-1 inline-flex items-center gap-1 text-[13px] font-semibold">
                      {t('room_open_jitsi')}
                      <ExternalLink size={13} />
                    </a>
                  ) : null}
                </div>
              </section>
            ) : (
              <section className="card flex items-start gap-3 p-5" aria-label={t('room_chat_title')}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
                  {booking.channel === 'chat' ? <MessageSquare size={18} /> : <Video size={18} />}
                </span>
                <div>
                  <p className="font-display text-[15.5px] font-semibold text-ink">
                    {booking.channel === 'chat' ? t('room_chat_title') : t('room_title')}
                  </p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">{t('room_chat_mode', { name: otherName })}</p>
                </div>
              </section>
            )}

            {/* Approved case summary */}
            {summary ? (
              <section className="card overflow-hidden" aria-label={t('room_summary_title')}>
                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft bg-green-bg/40 px-5 py-3.5">
                  <h2 className="flex items-center gap-2 font-display text-[15.5px] font-semibold text-green-ink">
                    <ShieldCheck size={16} />
                    {t('room_summary_title')} · #{summary.code}
                  </h2>
                  <span className="pill pill-green">Consent granted</span>
                </header>
                <div className="space-y-3.5 px-5 py-4">
                  <div>
                    <p className="eyebrow">{t('cp_concern').toUpperCase()}</p>
                    <p className="mt-1 font-display text-[15px] font-semibold leading-snug text-ink">{summary.mainConcern}</p>
                  </div>
                  <div>
                    <p className="eyebrow">{t('cp_background').toUpperCase()}</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-soft">{summary.background}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-low px-3 py-2.5">
                    <span className="text-[12.5px] font-semibold text-ink-soft">Urgency</span>
                    <span
                      className={cn(
                        'pill',
                        summary.urgency === 'high' ? 'pill-red' : summary.urgency === 'moderate' ? 'pill-gold' : 'pill-green',
                      )}
                    >
                      {summary.urgency === 'high' ? 'High' : summary.urgency === 'moderate' ? 'Moderate' : 'Low'}
                    </span>
                  </div>
                </div>
              </section>
            ) : null}

            {/* Counselor controls */}
            {isCounselor && confirmed ? (
              <section className="card p-5" aria-label="Session controls">
                {actionError ? (
                  <Alert tone="error" className="mb-3">
                    {actionError}
                  </Alert>
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button type="button" className="btn btn-green flex-1" onClick={() => void updateStatus('complete')} disabled={Boolean(busy)} data-testid="complete-session">
                    {busy === 'complete' ? <Spinner /> : <CheckCircle2 size={16} />}
                    {t('room_complete')}
                  </button>
                  <button type="button" className="btn btn-danger" onClick={() => void updateStatus('cancel')} disabled={Boolean(busy)} data-testid="cancel-session">
                    {busy === 'cancel' ? <Spinner /> : <XCircle size={16} />}
                    {t('room_cancel')}
                  </button>
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-mute">{t('cp_notes_shared')}</p>
              </section>
            ) : null}

            {isClient && confirmed ? (
              <div className="flex justify-end">
                <Link href="/progress" className="btn btn-outline btn-sm">
                  <ArrowLeft size={14} />
                  {t('room_back_progress')}
                </Link>
              </div>
            ) : null}
          </div>

          {/* Right: chat */}
          <section className="card flex flex-col overflow-hidden" aria-label={t('room_chat_title')}>
            <header className="flex items-center justify-between gap-2 border-b border-line-soft px-4 py-3.5">
              <h2 className="flex items-center gap-2 font-display text-[16px] font-semibold text-ink">
                <MessageSquare size={16} className="text-gold-ink" />
                {t('room_chat_title')}
              </h2>
              <span className="pill pill-gray">{messages.length}</span>
            </header>

            <div ref={scrollRef} className="thin-scroll flex h-[320px] flex-col gap-3 overflow-y-auto px-4 py-4 lg:h-[440px]" data-testid="room-chat-list">
              {messages.length === 0 ? (
                <p className="m-auto max-w-[230px] text-center text-[13px] leading-relaxed text-ink-soft">{t('room_chat_empty')}</p>
              ) : (
                messages.map((m) => {
                  const mine = m.sender === viewerRole;
                  const senderName = m.sender === 'client' ? booking.client.display : booking.counselor.name;
                  return (
                    <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')} data-testid={`room-msg-${m.sender}`}>
                      <span className="mb-1 px-1 text-[11px] font-medium text-mute">
                        {senderName} · {slotLabel(m.createdAt, lang, t)}
                      </span>
                      <div className={cn('max-w-[86%] whitespace-pre-line break-words px-3.5 py-2.5 text-[13.5px] leading-relaxed', mine ? 'bubble-user' : 'bubble-ai')}>
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {confirmed ? (
              <form onSubmit={sendMessage} className="flex items-center gap-2 border-t border-line-soft px-4 py-3">
                <input
                  className="input"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={t('room_chat_ph')}
                  aria-label={t('room_chat_ph')}
                  maxLength={1000}
                  data-testid="room-chat-input"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  className="btn btn-primary btn-icon shrink-0"
                  disabled={sending || draft.trim().length === 0}
                  aria-label={t('room_chat_send')}
                  data-testid="room-chat-send"
                >
                  {sending ? <Spinner size={15} /> : <SendHorizontal size={16} />}
                </button>
              </form>
            ) : (
              <p className="border-t border-line-soft px-4 py-3 text-center text-[12.5px] text-mute">
                {booking.status === 'completed' ? t('room_ended') : t('room_cancelled')}
              </p>
            )}
          </section>
        </div>
      </main>

      <Toast toast={toast} />
    </div>
  );
}

function RoomHeader({
  backHref,
  backLabel,
  userName,
  onSignOut,
}: {
  backHref: string;
  backLabel: string;
  userName: string;
  onSignOut: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-line-soft bg-paper/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={backHref} className="flex items-center gap-2" aria-label="Lumen">
            <LogoMark size={32} />
            <span className="hidden font-display text-[19px] font-semibold tracking-tight text-ink sm:inline">lumen</span>
          </Link>
          <span className="hidden h-5 w-px bg-line-soft sm:inline-block" aria-hidden />
          <Link href={backHref} className="btn btn-ghost btn-sm min-w-0">
            <ArrowLeft size={15} className="shrink-0" />
            <span className="truncate">{backLabel}</span>
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-2 rounded-full border border-line-soft bg-white px-3 py-1.5 text-[12.5px] font-medium text-ink sm:inline-flex">
            <Avatar name={userName} size={22} />
            <span className="max-w-[140px] truncate">{userName}</span>
          </span>
          <button type="button" className="btn btn-soft btn-sm" onClick={onSignOut}>
            <LogOut size={14} />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
