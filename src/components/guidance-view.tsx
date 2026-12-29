'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  Briefcase,
  Check,
  CheckCircle2,
  Clock,
  Feather,
  GraduationCap,
  HeartPulse,
  Lock,
  MessageCircle,
  Mic,
  MicOff,
  Pencil,
  Scale,
  SendHorizontal,
  ShieldCheck,
  Sparkles,
  Star,
  UsersRound,
  Video,
  VideoOff,
  Wallet,
  X,
} from 'lucide-react';
import { slotToIso } from '@/lib/format';
import type { Category, Message, PublicCounselor, Summary, Urgency } from '@/lib/types';
import { api, errorMessage } from './api-client';
import { Alert, Avatar, Modal, SectionHeader, Spinner, Toast, TypingDots, cn, slotLabel, useToast } from './ui';
import { useWorkspace } from './workspace-provider';

type AiPayload = {
  conversation: { id: string; categoryId: string; lang: string; videoPaid: boolean };
  category: Category;
  messages: Message[];
  summary: Summary | null;
  specialists: PublicCounselor[];
  videoRoomUrl?: string;
  lowData: boolean;
};

type CrisisResource = { label: string; detail: string };

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechCtor = new () => SpeechRecognitionLike;

const CATEGORY_ICONS: Record<string, typeof Sparkles> = {
  academic: GraduationCap,
  financial: Wallet,
  emotional: HeartPulse,
  family: UsersRound,
  business: Briefcase,
  health: Activity,
  legal: Scale,
  spiritual: Feather,
};

function nextSlotIso(s: PublicCounselor): string | undefined {
  if (!s.slots.length) return undefined;
  const sorted = [...s.slots].sort((a, b) => slotToIso(a.day, a.time).localeCompare(slotToIso(b.day, b.time)));
  return slotToIso(sorted[0].day, sorted[0].time);
}

function urgencyPill(u: Urgency): string {
  return u === 'high' ? 'pill-red' : u === 'moderate' ? 'pill-gold' : 'pill-green';
}

export function GuidanceView() {
  const router = useRouter();
  const { user, t, lang, lowData } = useWorkspace();
  const { toast, showToast } = useToast();

  const [cats, setCats] = useState<Category[]>([]);
  const [categoryId, setCategoryId] = useState('academic');
  const [data, setData] = useState<AiPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [messages, setMessages] = useState<Message[]>([]);
  const [specialists, setSpecialists] = useState<PublicCounselor[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);
  const [crisis, setCrisis] = useState(false);
  const [crisisResources, setCrisisResources] = useState<CrisisResource[]>([]);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState('');

  const [editing, setEditing] = useState(false);
  const [editConcern, setEditConcern] = useState('');
  const [editBackground, setEditBackground] = useState('');
  const [editUrgency, setEditUrgency] = useState<Urgency>('moderate');
  const [summaryBusy, setSummaryBusy] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const [videoModal, setVideoModal] = useState<null | 'pay' | 'ready'>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoError, setVideoError] = useState('');

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const requestSeq = useRef(0);

  const langName = lang === 'fr' ? t('lang_fr') : lang === 'pidgin' ? t('lang_pidgin') : t('lang_en');
  const category = useMemo(() => cats.find((c) => c.id === categoryId), [cats, categoryId]);
  const topicLine = `${t('topic_label', { topic: category ? (lang === 'fr' ? category.nameFr : lang === 'pidgin' ? category.namePidgin : category.name) : '', lang: langName })}${lowData ? ` · ${t('text_only')}` : ''}`;

  const loadConversation = useCallback(
    async (catId: string) => {
      const seq = ++requestSeq.current;
      setLoading(true);
      setLoadError('');
      setChatError('');
      setCrisis(false);
      setCrisisResources([]);
      setEditing(false);
      setSummaryError('');
      try {
        const res = await api<AiPayload>(`ai/conversation?category=${encodeURIComponent(catId)}`);
        if (seq !== requestSeq.current) return;
        setData(res);
        setMessages(res.messages);
        setSummary(res.summary);
        setSpecialists(res.specialists);
        setVideoUrl(res.videoRoomUrl);
      } catch (err) {
        if (seq !== requestSeq.current) return;
        setLoadError(errorMessage(err));
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    api<{ categories: Category[] }>('categories')
      .then((res) => setCats(res.categories))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    void loadConversation(categoryId);
  }, [categoryId, loadConversation]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, sending, crisis, loading]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        /* noop */
      }
    };
  }, []);

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* noop */
    }
    setListening(false);
  };

  const toggleMic = () => {
    if (listening) {
      stopListening();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SR) {
      setMicError(t('mic_unsupported'));
      return;
    }
    try {
      const rec = new SR();
      rec.lang = lang === 'fr' ? 'fr-FR' : lang === 'pidgin' ? 'en-NG' : 'en-US';
      rec.interimResults = false;
      rec.continuous = false;
      rec.maxAlternatives = 1;
      rec.onresult = (event) => {
        const said = Array.from(event.results)
          .map((r) => r[0]?.transcript || '')
          .join(' ')
          .trim();
        if (said) {
          setInput((prev) => (prev ? `${prev} ${said}` : said));
          setMicError('');
        }
      };
      rec.onerror = (event) => {
        if (event.error !== 'aborted' && event.error !== 'no-speech') setMicError(t('mic_unsupported'));
        setListening(false);
      };
      rec.onend = () => setListening(false);
      recognitionRef.current = rec;
      setMicError('');
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
      setMicError(t('mic_unsupported'));
    }
  };

  const resizeTextarea = () => {
    const ta = taRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 128)}px`;
  };

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || sending || !data) return;
    if (listening) stopListening();
    setInput('');
    setChatError('');
    setSending(true);
    const tempId = `tmp_${Date.now()}`;
    const optimistic: Message = {
      id: tempId,
      conversationId: data.conversation.id,
      role: 'user',
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    if (taRef.current) taRef.current.style.height = 'auto';
    try {
      const res = await api<{
        messages: Message[];
        summary: Summary | null;
        specialists: PublicCounselor[];
        crisis?: boolean;
        crisisResources?: CrisisResource[];
      }>('ai/messages', { method: 'POST', body: { conversationId: data.conversation.id, text } });
      setMessages((prev) => [...prev.filter((m) => m.id !== tempId), ...res.messages]);
      setSummary(res.summary);
      setSpecialists(res.specialists);
      if (res.crisis) {
        setCrisis(true);
        setCrisisResources(res.crisisResources || []);
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(text);
      setChatError(errorMessage(err));
    } finally {
      setSending(false);
    }
  };

  const onSendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const startEdit = () => {
    if (!summary) return;
    setEditConcern(summary.mainConcern);
    setEditBackground(summary.background);
    setEditUrgency(summary.urgency);
    setSummaryError('');
    setEditing(true);
  };

  const saveEdit = async () => {
    if (!summary || summaryBusy) return;
    setSummaryBusy(true);
    setSummaryError('');
    try {
      const res = await api<{ summary: Summary }>(`summaries/${summary.id}`, {
        method: 'PATCH',
        body: { mainConcern: editConcern, background: editBackground, urgency: editUrgency },
      });
      setSummary(res.summary);
      setEditing(false);
      showToast(t('summary_saved_toast'));
    } catch (err) {
      setSummaryError(errorMessage(err));
    } finally {
      setSummaryBusy(false);
    }
  };

  const approveSummary = async () => {
    if (!summary || summaryBusy) return;
    setSummaryBusy(true);
    setSummaryError('');
    try {
      const res = await api<{ summary: Summary }>(`summaries/${summary.id}/approve`, { method: 'POST', body: {} });
      setSummary(res.summary);
      showToast(t('summary_approved_toast'));
    } catch (err) {
      setSummaryError(errorMessage(err));
    } finally {
      setSummaryBusy(false);
    }
  };

  const payForVideo = async () => {
    if (!data || videoBusy) return;
    setVideoBusy(true);
    setVideoError('');
    try {
      const res = await api<{ videoPaid: boolean; roomUrl: string }>('ai/video', {
        method: 'POST',
        body: { conversationId: data.conversation.id },
      });
      setVideoUrl(res.roomUrl);
      setVideoModal('ready');
    } catch (err) {
      setVideoError(errorMessage(err));
    } finally {
      setVideoBusy(false);
    }
  };

  const bookWith = (s: PublicCounselor) => {
    router.push(`/specialists?counselor=${encodeURIComponent(s.userId)}&category=${encodeURIComponent(categoryId)}`);
  };

  const nickname = user.nickname ? `@${user.nickname}` : user.name.split(' ')[0];

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t('guidance_title')}
        subtitle={t('guidance_hint')}
        action={
          <span className="pill pill-outline">
            <Lock size={12} />
            {t('private_session')}
          </span>
        }
      />

      {/* Category chips */}
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar" role="tablist" aria-label="Counseling categories">
        {(cats.length ? cats : ([] as Category[])).map((c) => {
          const Icon = CATEGORY_ICONS[c.id] || MessageCircle;
          const active = c.id === categoryId;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                if (!loading && c.id !== categoryId) setCategoryId(c.id);
              }}
              className={cn('chip h-9 shrink-0 px-3.5', active && 'chip-active')}
            >
              <Icon size={14} />
              {lang === 'fr' ? c.nameFr : lang === 'pidgin' ? c.namePidgin : c.name}
            </button>
          );
        })}
      </div>

      {loadError ? (
        <Alert tone="error" className="flex flex-wrap items-center justify-between gap-2">
          <span>{loadError}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void loadConversation(categoryId)}>
            Try again
          </button>
        </Alert>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* Chat card */}
        <section className="card flex flex-col overflow-hidden" aria-label={t('ai_title')}>
          <header className="flex items-center gap-3 border-b border-line-soft px-4 py-3.5 sm:px-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-night text-gold-soft">
              <Sparkles size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-[16px] font-semibold leading-tight text-ink">{t('ai_title')}</h2>
              <p className="truncate text-[12px] text-mute">{loading && !data ? t('loading') : topicLine}</p>
            </div>
            {videoUrl ? (
              <a href={videoUrl} target="_blank" rel="noreferrer" className="btn btn-gold btn-sm shrink-0">
                <Video size={14} />
                <span className="hidden sm:inline">{t('ai_video_open')}</span>
                <span className="sm:hidden">AI Video</span>
              </a>
            ) : (
              <button
                type="button"
                className="btn btn-gold btn-sm shrink-0"
                disabled={lowData || loading || !data}
                title={lowData ? t('channel_locked_low') : t('video_pay_body')}
                onClick={() => {
                  setVideoError('');
                  setVideoModal('pay');
                }}
              >
                {lowData ? <VideoOff size={14} /> : <Video size={14} />}
                <span className="hidden sm:inline">{lowData ? t('ai_video_off') : t('ai_video_btn')}</span>
                <span className="sm:hidden">{lowData ? 'Video off' : 'AI Video'}</span>
              </button>
            )}
          </header>

          <div ref={scrollRef} className="thin-scroll h-[420px] space-y-4 overflow-y-auto bg-[#fcfbf9] px-4 py-5 sm:h-[470px] sm:px-5 lg:h-[540px]">
            {crisis ? (
              <div className="fade-in rounded-xl border border-[#efc4bf] bg-red-bg px-4 py-3.5 text-red-ink">
                <p className="flex items-center gap-2 font-display text-[14px] font-semibold">
                  <HeartPulse size={16} />
                  {t('crisis_title')}
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed">{t('crisis_body')}</p>
                {crisisResources.length ? (
                  <ul className="mt-2.5 space-y-1.5">
                    {crisisResources.map((r) => (
                      <li key={r.label} className="text-[12px] leading-snug">
                        <span className="font-semibold">{r.label}:</span> {r.detail}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {loading && !data ? (
              <div className="flex h-full items-center justify-center gap-2 text-[13px] text-mute">
                <Spinner />
                {t('loading')}
              </div>
            ) : null}

            {messages.map((m) =>
              m.role === 'ai' ? (
                <div key={m.id} className="fade-in flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-night text-gold-soft">
                    <Sparkles size={13} />
                  </span>
                  <div className="max-w-[88%]">
                    <div className="bubble-ai">{m.text}</div>
                  </div>
                </div>
              ) : (
                <div key={m.id} className="fade-in flex justify-end">
                  <div className="max-w-[86%]">
                    <div className="bubble-user">{m.text}</div>
                    <p className="mt-1 text-right text-[11px] font-medium text-mute">{nickname}</p>
                  </div>
                </div>
              ),
            )}

            {sending ? (
              <div className="fade-in flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-night text-gold-soft">
                  <Sparkles size={13} />
                </span>
                <div className="bubble-ai flex items-center gap-2.5 py-3">
                  <TypingDots />
                  <span className="text-[12px] text-mute">{t('ai_thinking')}</span>
                </div>
              </div>
            ) : null}
          </div>

          <div className="border-t border-line-soft bg-white px-3 pb-3 pt-3 sm:px-4">
            {micError ? (
              <p className="mb-2 flex items-start justify-between gap-2 text-[12px] text-red-ink">
                <span>{micError}</span>
                <button type="button" className="text-mute hover:text-ink" onClick={() => setMicError('')} aria-label={t('close')}>
                  <X size={13} />
                </button>
              </p>
            ) : null}
            {chatError ? (
              <p className="mb-2 text-[12px] text-red-ink" role="alert">
                {chatError}
              </p>
            ) : null}
            <form onSubmit={onSendSubmit} className="flex items-end gap-2">
              <button
                type="button"
                onClick={toggleMic}
                className={cn('btn btn-icon shrink-0', listening ? 'btn-gold' : 'btn-outline')}
                title={listening ? t('mic_listening') : t('mic_listen')}
                aria-label={listening ? t('mic_listening') : t('mic_listen')}
                aria-pressed={listening}
              >
                {listening ? <MicOff size={17} /> : <Mic size={17} />}
              </button>
              <textarea
                ref={taRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  resizeTextarea();
                }}
                onKeyDown={onInputKeyDown}
                rows={1}
                maxLength={2000}
                disabled={loading || !data}
                className="input max-h-32 min-h-[44px] flex-1 resize-none py-2.5"
                placeholder={lowData ? t('chat_ph_low') : t('chat_ph')}
                aria-label={t('chat_ph')}
              />
              <button
                type="submit"
                className="btn btn-primary btn-icon shrink-0"
                disabled={sending || !input.trim() || !data}
                aria-label={t('send')}
                title={t('send')}
              >
                {sending ? <Spinner /> : <SendHorizontal size={17} />}
              </button>
            </form>
            {listening ? (
              <p className="mt-2 flex items-center gap-2 text-[12px] font-medium text-gold-ink">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-gold" />
                {t('mic_listening')}
              </p>
            ) : null}
            <p className="mt-2 text-center text-[11px] leading-relaxed text-mute">{t('ai_disclaimer')}</p>
          </div>
        </section>

        {/* Case summary */}
        <aside className="lg:sticky lg:top-24" aria-label={t('summary_title')}>
          <section className="card overflow-hidden">
            <header className="flex items-start justify-between gap-3 border-b border-line-soft px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
                  <ShieldCheck size={17} />
                </span>
                <div>
                  <h2 className="font-display text-[17px] font-semibold leading-tight text-ink">{t('summary_title')}</h2>
                  <p className="mt-0.5 text-[12px] leading-snug text-mute">
                    {summary?.consent ? t('summary_subtitle_approved') : t('summary_subtitle_draft')}
                  </p>
                </div>
              </div>
            </header>

            <div className="px-5 py-4">
              {!summary ? (
                <div className="rounded-xl border border-dashed border-line bg-low/60 px-4 py-6 text-center">
                  <span className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-mid text-ink-soft">
                    <ShieldCheck size={18} />
                  </span>
                  <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">{t('summary_empty')}</p>
                </div>
              ) : editing ? (
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2">
                    <span className="pill pill-gold">
                      <Pencil size={12} />
                      {t('editing')}
                    </span>
                  </div>
                  {summaryError ? <Alert tone="error">{summaryError}</Alert> : null}
                  <div>
                    <label className="field-label" htmlFor="sum-concern">
                      {t('concern_label')}
                    </label>
                    <textarea id="sum-concern" className="input min-h-[76px]" value={editConcern} onChange={(e) => setEditConcern(e.target.value)} maxLength={260} />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="sum-background">
                      {t('background_label')}
                    </label>
                    <textarea id="sum-background" className="input min-h-[110px]" value={editBackground} onChange={(e) => setEditBackground(e.target.value)} maxLength={420} />
                  </div>
                  <div>
                    <label className="field-label" htmlFor="sum-urgency">
                      {t('urgency_label')}
                    </label>
                    <select id="sum-urgency" className="input" value={editUrgency} onChange={(e) => setEditUrgency(e.target.value as Urgency)}>
                      <option value="low">{t('urgency_low')}</option>
                      <option value="moderate">{t('urgency_moderate')}</option>
                      <option value="high">{t('urgency_high')}</option>
                    </select>
                  </div>
                  <p className="text-[12px] leading-relaxed text-mute">{t('summary_edit_hint')}</p>
                  <div className="flex gap-2">
                    <button type="button" className="btn btn-primary flex-1" onClick={() => void saveEdit()} disabled={summaryBusy}>
                      {summaryBusy ? <Spinner /> : <Check size={15} />}
                      {t('save_summary')}
                    </button>
                    <button type="button" className="btn btn-outline" onClick={() => setEditing(false)} disabled={summaryBusy}>
                      {t('cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="pill pill-gray font-mono">#{summary.code}</span>
                    {summary.consent ? (
                      <span className="pill pill-green">
                        <CheckCircle2 size={12} />
                        {t('summary_badge_approved')}
                      </span>
                    ) : (
                      <span className="pill pill-gold">
                        <Clock size={12} />
                        {t('summary_badge_not_shared')}
                      </span>
                    )}
                  </div>

                  {summaryError ? <Alert tone="error">{summaryError}</Alert> : null}

                  <div>
                    <p className="eyebrow">{t('concern_label').toUpperCase()}</p>
                    <p className="mt-1 font-display text-[15px] font-semibold leading-snug text-ink">{summary.mainConcern}</p>
                  </div>

                  <div>
                    <p className="eyebrow">{t('background_label').toUpperCase()}</p>
                    <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-soft">{summary.background}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-lg bg-low px-3 py-2.5">
                    <span className="text-[12.5px] font-semibold text-ink-soft">{t('urgency_label')}</span>
                    <span className={cn('pill', urgencyPill(summary.urgency))}>
                      {summary.urgency === 'high' ? t('urgency_high') : summary.urgency === 'moderate' ? t('urgency_moderate') : t('urgency_low')}
                    </span>
                  </div>

                  {summary.consent ? (
                    <>
                      <div className="flex items-center justify-center gap-2 rounded-lg border border-[#a9dcc2] bg-green-bg px-3.5 py-2.5 text-[13px] font-semibold text-green-ink">
                        <CheckCircle2 size={15} />
                        {t('approved_btn')}
                      </div>
                      <p className="text-center text-[12px] leading-relaxed text-mute">{t('summary_shared_note')}</p>
                    </>
                  ) : (
                    <>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <button type="button" className="btn btn-primary flex-1" onClick={() => void approveSummary()} disabled={summaryBusy}>
                          {summaryBusy ? <Spinner /> : <ShieldCheck size={15} />}
                          {t('approve_share')}
                        </button>
                        <button type="button" className="btn btn-outline" onClick={startEdit} disabled={summaryBusy}>
                          <Pencil size={14} />
                          {t('edit')}
                        </button>
                      </div>
                      <p className="text-center text-[12px] leading-relaxed text-mute">{t('summary_edit_hint')}</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>

      {/* Matched specialists */}
      <section aria-label={t('matched_title')}>
        <div className="flex items-end justify-between gap-3">
          <h2 className="section-title">{t('matched_title')}</h2>
          <span className="text-[12px] text-mute">{category ? (lang === 'fr' ? category.nameFr : lang === 'pidgin' ? category.namePidgin : category.name) : ''}</span>
        </div>

        {specialists.length === 0 ? (
          <div className="card-soft mt-3 px-5 py-6 text-center text-[13px] text-ink-soft">{t('matched_empty')}</div>
        ) : (
          <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {specialists.map((s) => {
              const next = nextSlotIso(s);
              return (
                <article key={s.userId} className="card flex flex-col p-4 transition-colors hover:border-ink/30">
                  <div className="flex items-start gap-3">
                    <Avatar name={s.name} src={s.avatar} size={46} lowData={lowData} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="font-display text-[15.5px] font-semibold leading-tight text-ink">{s.name}</h3>
                        <span className="pill pill-green !px-2 !py-0.5 !text-[11px]">
                          <ShieldCheck size={11} />
                          {t('verified')}
                        </span>
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-[12px] text-ink-soft">
                        <Star size={12} className="fill-gold-soft text-gold" />
                        <span className="font-semibold text-ink">{s.rating.toFixed(1)}</span>
                        <span className="text-mute">{t('spec_reviews', { n: s.reviews })}</span>
                        <span className="text-mute">·</span>
                        <span className="text-mute">{t('yrs_short', { n: s.years })}</span>
                      </p>
                    </div>
                  </div>

                  <p className="lines-clamp-2 mt-3 text-[13px] leading-relaxed text-ink-soft">{s.bio}</p>

                  <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                    <div className="min-w-0">
                      <p className="font-display text-[18px] font-semibold leading-none text-ink">
                        ${s.price}
                        <span className="ml-1 font-sans text-[11.5px] font-medium text-mute">/ 45 min</span>
                      </p>
                      {next ? <p className="mt-1.5 truncate text-[12px] text-ink-soft">{t('next_label', { slot: slotLabel(next, lang, t), price: s.price })}</p> : null}
                    </div>
                    <button type="button" className="btn btn-primary btn-sm shrink-0" onClick={() => bookWith(s)}>
                      {t('book_session')}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* AI video payment modal */}
      <Modal
        open={videoModal !== null}
        onClose={() => {
          if (!videoBusy) setVideoModal(null);
        }}
        title={videoModal === 'ready' ? t('video_ready_title') : t('video_pay_title')}
        dismissable={!videoBusy}
      >
        {videoModal === 'pay' ? (
          <div className="space-y-4">
            <p className="text-[13.5px] leading-relaxed text-ink-soft">{t('video_pay_body')}</p>
            <div className="rounded-xl border border-line-soft bg-low px-4 py-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 font-medium text-ink">
                  <Video size={15} className="text-gold" />
                  AI Video · 1 session
                </span>
                <span className="font-display text-[17px] font-semibold text-ink">$4.00</span>
              </div>
              <p className="mt-2 border-t border-line-soft pt-2 text-[11.5px] text-mute">{t('pay_demo_note')}</p>
            </div>
            {videoError ? <Alert tone="error">{videoError}</Alert> : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn btn-outline" onClick={() => setVideoModal(null)} disabled={videoBusy}>
                {t('cancel')}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => void payForVideo()} disabled={videoBusy}>
                {videoBusy ? <Spinner /> : <Lock size={15} />}
                {videoBusy ? t('processing') : t('video_pay_btn')}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-[#a9dcc2] bg-green-bg px-4 py-3 text-green-ink">
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              <p className="text-[13px] leading-relaxed">{t('video_ready_body')}</p>
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn btn-outline" onClick={() => setVideoModal(null)}>
                {t('close')}
              </button>
              {videoUrl ? (
                <a href={videoUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
                  <Video size={15} />
                  {t('video_open_room')}
                </a>
              ) : null}
            </div>
          </div>
        )}
      </Modal>

      <Toast toast={toast} />
    </div>
  );
}
