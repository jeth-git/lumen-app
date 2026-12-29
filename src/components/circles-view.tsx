'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EyeOff, Flag, MessageCircle, SendHorizontal, ShieldCheck, UsersRound } from 'lucide-react';
import type { CircleMessage } from '@/lib/types';
import { api, errorMessage } from './api-client';
import { LOCALE } from './i18n';
import { Alert, Modal, SectionHeader, Spinner, Toast, cn, useToast } from './ui';
import { useWorkspace } from './workspace-provider';

type CircleItem = {
  id: string;
  categoryId: string;
  name: string;
  moderator: string;
  languages: string;
  activeBase: number;
  active: boolean;
  activeCount: number;
  messageCount?: number;
  categoryName: string;
  categoryNameFr: string;
  categoryNamePidgin: string;
};

export function CirclesView() {
  const { user, t, lang, lowData } = useWorkspace();
  const { toast, showToast } = useToast();

  const [circles, setCircles] = useState<CircleItem[]>([]);
  const [activeId, setActiveId] = useState('');
  const [messages, setMessages] = useState<CircleMessage[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  const [input, setInput] = useState('');
  const [posting, setPosting] = useState(false);
  const [postError, setPostError] = useState('');
  const [reported, setReported] = useState<Set<string>>(new Set());

  const [reportTarget, setReportTarget] = useState<CircleMessage | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState('');

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef('');
  activeRef.current = activeId;

  const nick = user.nickname ? `@${user.nickname}` : user.name.split(' ')[0];
  const myHandle = `@${(user.nickname || user.name.split(' ')[0]).toLowerCase()}`;

  const loadCircles = useCallback(async () => {
    setLoadError('');
    try {
      const res = await api<{ circles: CircleItem[] }>('circles');
      setCircles(res.circles);
      setActiveId((prev) => {
        if (prev && res.circles.some((c) => c.id === prev)) return prev;
        return res.circles[0]?.id || '';
      });
    } catch (err) {
      setLoadError(errorMessage(err));
    }
  }, []);

  const loadMessages = useCallback(async (circleId: string, silent = false) => {
    if (!circleId) return;
    if (!silent) setDetailLoading(true);
    try {
      const res = await api<{ circle: CircleItem; messages: CircleMessage[] }>(`circles/${circleId}`);
      if (activeRef.current !== circleId) return;
      setMessages(res.messages);
      setCircles((prev) => prev.map((c) => (c.id === circleId ? { ...c, ...res.circle } : c)));
    } catch (err) {
      if (!silent) setLoadError(errorMessage(err));
    } finally {
      if (!silent) setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCircles();
  }, [loadCircles]);

  useEffect(() => {
    if (!activeId) return;
    setPostError('');
    void loadMessages(activeId);
    const id = window.setInterval(() => void loadMessages(activeId, true), 8000);
    return () => window.clearInterval(id);
  }, [activeId, loadMessages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, activeId]);

  const activeCircle = useMemo(() => circles.find((c) => c.id === activeId), [circles, activeId]);

  const catLabel = (c: CircleItem) => (lang === 'fr' ? c.categoryNameFr : lang === 'pidgin' ? c.categoryNamePidgin : c.categoryName);

  const timeLabel = (iso: string) => new Intl.DateTimeFormat(LOCALE[lang], { hour: '2-digit', minute: '2-digit' }).format(new Date(iso));

  const postMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || posting || !activeId) return;
    setPosting(true);
    setPostError('');
    try {
      const res = await api<{ messages: CircleMessage[]; all: CircleMessage[] }>(`circles/${activeId}/messages`, {
        method: 'POST',
        body: { text },
      });
      setMessages(res.all);
      setCircles((prev) => prev.map((c) => (c.id === activeId ? { ...c, activeCount: c.activeCount + 1 } : c)));
      setInput('');
      showToast(t('circles_posted', { nick }));
    } catch (err) {
      setPostError(errorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const openReport = (m: CircleMessage) => {
    setReportTarget(m);
    setReportReason('');
    setReportError('');
  };

  const submitReport = async () => {
    if (!reportTarget || !activeId || reportBusy) return;
    setReportBusy(true);
    setReportError('');
    try {
      await api(`circles/${activeId}/report`, {
        method: 'POST',
        body: { messageId: reportTarget.id, reason: reportReason.trim() || undefined },
      });
      setReported((prev) => new Set(prev).add(reportTarget.id));
      setReportTarget(null);
      showToast(t('circles_reported'));
    } catch (err) {
      setReportError(errorMessage(err));
    } finally {
      setReportBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t('circles_title')}
        subtitle={t('circles_sub', { nick })}
        action={
          <span className="pill pill-outline">
            <EyeOff size={13} />
            {t('circles_hidden')}
          </span>
        }
      />

      {loadError && !circles.length ? (
        <Alert tone="error" className="flex flex-wrap items-center justify-between gap-2">
          <span>{loadError}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void loadCircles()}>
            Try again
          </button>
        </Alert>
      ) : null}

      {!circles.length && !loadError ? (
        <div className="card flex items-center justify-center gap-2 px-5 py-14 text-[13px] text-mute">
          <Spinner />
          {t('loading')}
        </div>
      ) : null}

      {circles.length ? (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[330px_minmax(0,1fr)]">
          {/* Circle list */}
          <aside className="space-y-2.5" aria-label={t('circles_title')}>
            <div className="flex items-center justify-between px-1">
              <p className="eyebrow">{t('nav_circles').toUpperCase()}</p>
              <span className="text-[11.5px] text-mute">{circles.length}</span>
            </div>
            <div className="thin-scroll -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1 no-scrollbar lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
              {circles.map((c) => {
                const isActive = c.id === activeId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveId(c.id)}
                    className={cn(
                      'card w-[250px] shrink-0 p-3.5 text-left transition-all lg:w-auto',
                      isActive ? 'border-night bg-low ring-1 ring-night' : 'hover:border-ink/25',
                    )}
                    aria-pressed={isActive}
                    data-testid={`circle-${c.id}`}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                          isActive ? 'bg-night text-gold-soft' : 'bg-mid text-ink-soft',
                        )}
                      >
                        <UsersRound size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[14px] font-semibold leading-snug text-ink">{c.name}</p>
                        <p className="mt-0.5 text-[11.5px] text-mute">{catLabel(c)}</p>
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 pl-[42px] text-[11.5px]">
                      <span className="inline-flex items-center gap-1 font-medium text-green">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-green" />
                        {t('circles_active', { n: c.activeCount })}
                      </span>
                      <span className="truncate text-mute">· {c.moderator}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Thread */}
          {activeCircle ? (
            <section className="card flex flex-col overflow-hidden" aria-label={activeCircle.name}>
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-night text-gold-soft">
                    <UsersRound size={18} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-[17px] font-semibold leading-tight text-ink">{activeCircle.name}</h2>
                    <p className="mt-0.5 truncate text-[12px] text-mute">
                      {t('circles_moderated', { mod: activeCircle.moderator })} · {activeCircle.languages}
                    </p>
                  </div>
                </div>
                <span className="pill pill-green">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-green" />
                  {t('circles_online')}
                </span>
              </header>

              <div ref={scrollRef} className="thin-scroll h-[400px] space-y-4 overflow-y-auto bg-[#fcfbf9] px-4 py-5 sm:h-[470px] sm:px-5">
                {detailLoading && !messages.length ? (
                  <div className="flex h-full items-center justify-center gap-2 text-[13px] text-mute">
                    <Spinner />
                    {t('circles_loading')}
                  </div>
                ) : null}

                {!detailLoading && !messages.length ? (
                  <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-mid text-ink-soft">
                      <MessageCircle size={18} />
                    </span>
                    <p className="mt-3 text-[13px] text-ink-soft">{t('circles_empty')}</p>
                  </div>
                ) : null}

                {messages.map((m) => {
                  const own = m.role === 'member' && m.author.toLowerCase() === myHandle;
                  if (m.role === 'moderator' && m.isGuide) {
                    return (
                      <div key={m.id} className="fade-in rounded-xl border border-[#f0d3a8] bg-gold-bg/70 px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold-soft text-ink">
                            <ShieldCheck size={14} />
                          </span>
                          <span className="font-display text-[13px] font-semibold text-gold-ink">{m.author}</span>
                          <span className="pill pill-gold !py-0.5 !text-[10.5px]">{t('circles_guide')}</span>
                        </div>
                        <p className="mt-2 text-[13px] leading-relaxed text-ink">{m.text}</p>
                      </div>
                    );
                  }
                  if (m.role === 'moderator') {
                    return (
                      <div key={m.id} className="fade-in flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
                          <ShieldCheck size={15} />
                        </span>
                        <div className="max-w-[86%]">
                          <p className="mb-1 flex flex-wrap items-center gap-2 text-[12px] font-semibold text-gold-ink">
                            {m.author}
                            <span className="pill pill-gold !py-0 !text-[10.5px]">{t('circles_online')}</span>
                            <span className="font-normal text-mute">{timeLabel(m.createdAt)}</span>
                          </p>
                          <div className="rounded-2xl rounded-tl-md border border-[#f0d3a8] bg-gold-bg/60 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink whitespace-pre-line">
                            {m.text}
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div key={m.id} className={cn('fade-in flex items-start gap-2.5', own && 'flex-row-reverse')}>
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-highest font-display text-[12px] font-semibold text-ink-soft">
                        {m.author.replace(/^@/, '').slice(0, 2).toUpperCase()}
                      </span>
                      <div className={cn('max-w-[82%]', own && 'text-right')}>
                        <p className="mb-1 flex flex-wrap items-center gap-2 text-[12px] text-mute">
                          {own ? <span className="order-2">{timeLabel(m.createdAt)}</span> : null}
                          <span className="font-semibold text-ink-soft">
                            {m.author}
                            {own ? <span className="ml-1 font-normal text-gold">({t('you').toLowerCase()})</span> : null}
                          </span>
                          {!own ? <span>{timeLabel(m.createdAt)}</span> : null}
                        </p>
                        <div
                          className={cn(
                            'rounded-2xl px-3.5 py-2.5 text-left text-[13.5px] leading-relaxed whitespace-pre-line',
                            own ? 'rounded-tr-md bg-night text-white' : 'rounded-tl-md border border-line-soft bg-white text-ink',
                          )}
                        >
                          {m.text}
                        </div>
                        {!own ? (
                          reported.has(m.id) ? (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-green">
                              <Flag size={11} />
                              {t('circles_reported')}
                            </p>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openReport(m)}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-mute transition-colors hover:text-red-ink"
                            >
                              <Flag size={11} />
                              {t('circles_report')}
                            </button>
                          )
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="border-t border-line-soft bg-white px-3 pb-3 pt-3 sm:px-4">
                {postError ? (
                  <Alert tone="error" className="mb-2">
                    {postError}
                  </Alert>
                ) : null}
                <form onSubmit={postMessage} className="flex items-end gap-2">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        e.currentTarget.form?.requestSubmit();
                      }
                    }}
                    rows={1}
                    maxLength={600}
                    className="input max-h-28 min-h-[44px] flex-1 resize-none py-2.5"
                    placeholder={t('circles_ph', { nick })}
                    aria-label={t('circles_ph', { nick })}
                    data-testid="circle-input"
                  />
                  <button type="submit" className="btn btn-primary shrink-0" disabled={posting || !input.trim()} data-testid="circle-post">
                    {posting ? <Spinner /> : <SendHorizontal size={15} />}
                    <span className="hidden sm:inline">{t('circles_post')}</span>
                    <span className="sm:hidden">{t('send')}</span>
                  </button>
                </form>
                <p className="mt-2 flex items-start gap-1.5 text-[11.5px] leading-relaxed text-mute">
                  <EyeOff size={13} className="mt-0.5 shrink-0" />
                  {t('circles_note')}
                </p>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* Report modal */}
      <Modal open={Boolean(reportTarget)} onClose={() => setReportTarget(null)} title={t('circles_report_title')} subtitle={t('circles_report_body')} dismissable={!reportBusy}>
        {reportTarget ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line-soft bg-low px-3.5 py-3">
              <p className="text-[12px] font-semibold text-ink-soft">{reportTarget.author}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink">{reportTarget.text}</p>
            </div>
            {reportError ? <Alert tone="error">{reportError}</Alert> : null}
            <div>
              <label className="field-label" htmlFor="report-reason">
                {t('circles_report_title')} — {t('optional')}
              </label>
              <textarea
                id="report-reason"
                className="input min-h-[80px]"
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder={t('circles_report_reason_ph')}
                maxLength={160}
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn btn-outline" onClick={() => setReportTarget(null)} disabled={reportBusy}>
                {t('cancel')}
              </button>
              <button type="button" className="btn btn-danger-solid" onClick={() => void submitReport()} disabled={reportBusy}>
                {reportBusy ? <Spinner /> : <Flag size={15} />}
                {t('circles_report_submit')}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Toast toast={toast} />
    </div>
  );
}
