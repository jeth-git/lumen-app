'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarCheck,
  Check,
  CheckCircle2,
  CreditCard,
  Info,
  Lock,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { slotToIso } from '@/lib/format';
import type { Category, Lang, PublicCounselor, Summary } from '@/lib/types';
import { api, errorMessage } from './api-client';
import { Alert, Avatar, Modal, SectionHeader, Spinner, cn, slotLabel } from './ui';
import { useWorkspace } from './workspace-provider';

type BookingLite = {
  id: string;
  code: string;
  slot: string;
  channel: 'video' | 'chat';
  price: number;
  counselor: { id: string; name: string; avatar?: string; categories: string[] };
};

function genderText(g: string): string {
  return g === 'female' ? 'female' : g === 'male' ? 'male' : 'counselor';
}

export function SpecialistsView() {
  const router = useRouter();
  const { t, lang, lowData, catNameOf } = useWorkspace();

  const [cats, setCats] = useState<Category[]>([]);
  const [specialists, setSpecialists] = useState<PublicCounselor[]>([]);
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [category, setCategory] = useState('all');
  const [langFilter, setLangFilter] = useState<'' | Lang>('');
  const [query, setQuery] = useState('');
  const [under20, setUnder20] = useState(false);
  const [topRated, setTopRated] = useState(false);

  const [selectedId, setSelectedId] = useState('');
  const [slotIdx, setSlotIdx] = useState(0);
  const [channel, setChannel] = useState<'video' | 'chat'>('video');
  const [shareSummary, setShareSummary] = useState(false);

  const [payOpen, setPayOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');
  const [confirmed, setConfirmed] = useState<BookingLite | null>(null);
  const [confirmError, setConfirmError] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [specRes, sumRes] = await Promise.all([
        api<{ specialists: PublicCounselor[]; categories: Category[] }>('specialists'),
        api<{ summaries: Summary[] }>('summaries').catch(() => ({ summaries: [] as Summary[] })),
      ]);
      setSpecialists(specRes.specialists);
      setCats(specRes.categories);
      setSummaries(sumRes.summaries);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Apply deep link (?counselor=...&category=...) once data is in.
  const [deepLinkApplied, setDeepLinkApplied] = useState(false);
  useEffect(() => {
    if (deepLinkApplied || loading || !specialists.length) return;
    const params = new URLSearchParams(window.location.search);
    const cId = params.get('counselor');
    const cat = params.get('category');
    if (cId && specialists.some((s) => s.userId === cId)) {
      setSelectedId(cId);
      if (cat && cats.some((c) => c.id === cat)) setCategory(cat);
    }
    setDeepLinkApplied(true);
  }, [deepLinkApplied, loading, specialists, cats]);

  const approvedAny = useMemo(() => summaries.find((s) => s.consent), [summaries]);
  const pendingDraft = useMemo(() => summaries.find((s) => !s.consent), [summaries]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return specialists.filter((s) => {
      if (category !== 'all' && !s.categories.includes(category)) return false;
      if (langFilter && !s.languages.includes(langFilter)) return false;
      if (under20 && s.price > 20) return false;
      if (topRated && s.rating < 4.8) return false;
      if (q) {
        const hay = `${s.name} ${s.bio} ${s.categories.map((c) => catNameOf(cats.find((x) => x.id === c))).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [specialists, category, langFilter, under20, topRated, query, cats, catNameOf]);

  const selected = useMemo(() => specialists.find((s) => s.userId === selectedId) || null, [specialists, selectedId]);

  const approvedForSelected = useMemo(() => {
    if (!selected) return undefined;
    const forCat = summaries.find((s) => s.consent && selected.categories.includes(s.categoryId));
    return forCat || approvedAny;
  }, [selected, summaries, approvedAny]);

  const filtersActive = category !== 'all' || Boolean(langFilter) || Boolean(query.trim()) || under20 || topRated;

  const clearFilters = () => {
    setCategory('all');
    setLangFilter('');
    setQuery('');
    setUnder20(false);
    setTopRated(false);
  };

  // When the selected specialist changes, reset slot/channel/share choices.
  useEffect(() => {
    setSlotIdx(0);
    setPayError('');
    if (selected) {
      setChannel(lowData ? 'chat' : 'video');
      setShareSummary(Boolean(approvedForSelected));
    }
  }, [selectedId, selected, lowData, approvedForSelected]);

  const chosenSlot = selected?.slots[slotIdx] || selected?.slots[0];
  const slotIso = chosenSlot ? slotToIso(chosenSlot.day, chosenSlot.time) : '';

  const openPay = () => {
    if (!selected || !chosenSlot) return;
    setPayError('');
    setPayOpen(true);
  };

  const confirmBooking = async () => {
    if (!selected || !chosenSlot || paying) return;
    setPaying(true);
    setPayError('');
    setConfirmError('');
    try {
      const attach = shareSummary && approvedForSelected ? approvedForSelected : undefined;
      const res = await api<{ booking: BookingLite }>('bookings', {
        method: 'POST',
        body: {
          counselorId: selected.userId,
          day: chosenSlot.day,
          time: chosenSlot.time,
          channel: lowData ? 'chat' : channel,
          shareSummary: Boolean(attach),
          summaryId: attach?.id,
        },
      });
      setConfirmed(res.booking);
      setPayOpen(false);
      // refresh summaries so the attach state is in sync
      api<{ summaries: Summary[] }>('summaries')
        .then((r) => setSummaries(r.summaries))
        .catch(() => undefined);
    } catch (err) {
      setPayError(errorMessage(err));
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title={t('spec_title')}
        subtitle={t('spec_sub')}
        action={
          approvedAny ? (
            <span className="pill pill-green">
              <CheckCircle2 size={13} />
              {t('spec_ready_attach', { code: approvedAny.code })}
            </span>
          ) : (
            <span className="pill pill-outline">
              <Info size={13} />
              {t('spec_approve_to_attach')}
            </span>
          )
        }
      />

      {/* Search + filters */}
      <div className="card-soft p-3.5 sm:p-4">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
          <input
            className="input pl-10"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('spec_search_ph')}
            aria-label={t('spec_search_label')}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className={cn('chip', category === 'all' && 'chip-active')} onClick={() => setCategory('all')} aria-pressed={category === 'all'}>
            {t('spec_all')}
          </button>
          {cats.map((c) => (
            <button
              key={c.id}
              type="button"
              className={cn('chip', category === c.id && 'chip-active')}
              onClick={() => setCategory(category === c.id ? 'all' : c.id)}
              aria-pressed={category === c.id}
            >
              {catNameOf(c)}
            </button>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-line-soft sm:block" />
          <label className="sr-only" htmlFor="spec-lang">
            {t('spec_lang_chip')}
          </label>
          <select
            id="spec-lang"
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value as '' | Lang)}
            className={cn('chip h-[34px] pr-2 font-sans', langFilter && 'chip-active')}
          >
            <option value="">{t('spec_lang_chip')}</option>
            <option value="en">{t('lang_en')}</option>
            <option value="fr">{t('lang_fr')}</option>
            <option value="pidgin">{t('lang_pidgin')}</option>
          </select>
          <button type="button" className={cn('chip', under20 && 'chip-active')} onClick={() => setUnder20((v) => !v)} aria-pressed={under20}>
            {t('spec_under20')}
          </button>
          <button type="button" className={cn('chip', topRated && 'chip-active')} onClick={() => setTopRated((v) => !v)} aria-pressed={topRated}>
            <Star size={13} className={topRated ? 'fill-gold-soft text-gold-soft' : ''} />
            {t('spec_rating')}
          </button>
          {filtersActive ? (
            <button type="button" className="ml-auto inline-flex items-center gap-1 text-[12px] font-semibold text-ink-soft underline underline-offset-2 hover:text-ink" onClick={clearFilters}>
              <X size={13} />
              {t('spec_clear')}
            </button>
          ) : null}
        </div>
      </div>

      {loadError ? (
        <Alert tone="error" className="flex flex-wrap items-center justify-between gap-2">
          <span>{loadError}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void loadAll()}>
            Try again
          </button>
        </Alert>
      ) : null}

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* Directory */}
        <section aria-label={t('spec_title')} className="space-y-3">
          {loading ? (
            <div className="card flex items-center justify-center gap-2 px-5 py-16 text-[13px] text-mute">
              <Spinner />
              {t('loading')}
            </div>
          ) : visible.length === 0 ? (
            <div className="card px-6 py-12 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-mid text-ink-soft">
                <Search size={18} />
              </span>
              <p className="mt-3 text-[13.5px] text-ink-soft">{t('spec_no_results')}</p>
              {filtersActive ? (
                <button type="button" className="btn btn-outline btn-sm mt-4" onClick={clearFilters}>
                  {t('spec_clear')}
                </button>
              ) : null}
            </div>
          ) : (
            visible.map((s, i) => {
              const isSelected = s.userId === selectedId;
              const next = s.slots.length
                ? slotToIso([...s.slots].sort((a, b) => slotToIso(a.day, a.time).localeCompare(slotToIso(b.day, b.time)))[0].day, [...s.slots].sort((a, b) => slotToIso(a.day, a.time).localeCompare(slotToIso(b.day, b.time)))[0].time)
                : undefined;
              return (
                <article
                  key={s.userId}
                  className={cn(
                    'card p-4 transition-all sm:p-5',
                    isSelected ? 'border-night ring-1 ring-night' : 'hover:border-ink/25',
                  )}
                >
                  <div className="flex items-start gap-4">
                    <Avatar name={s.name} src={s.avatar} size={56} lowData={lowData} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <h3 className="font-display text-[17px] font-semibold leading-tight text-ink">{s.name}</h3>
                        <span className="pill pill-green !px-2 !py-0.5 !text-[11px]">
                          <ShieldCheck size={11} />
                          {t('verified')}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] leading-snug text-ink-soft">
                        {s.categories.map((c) => catNameOf(cats.find((x) => x.id === c))).join(' · ')}
                        <span className="text-mute"> — </span>
                        <span className="text-mute">
                          {t('practice_years', { n: s.years })} · {genderText(s.gender)} · {s.languages.map((l) => (l === 'en' ? 'EN' : l === 'fr' ? 'FR' : 'Pidgin')).join(' / ')}
                        </span>
                      </p>
                      <p className="mt-1.5 flex items-center gap-1 text-[12px] text-ink-soft">
                        <Star size={12} className="fill-gold-soft text-gold" />
                        <span className="font-semibold text-ink">{s.rating.toFixed(1)}</span>
                        <span className="text-mute">{t('spec_reviews', { n: s.reviews })}</span>
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">{s.bio}</p>

                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-line-soft pt-4">
                    <div>
                      <p className="font-display text-[20px] font-semibold leading-none text-ink">
                        ${s.price}
                        <span className="ml-1 font-sans text-[12px] font-medium text-mute">/ 45 min</span>
                      </p>
                      {next ? <p className="mt-1.5 text-[12px] text-ink-soft">{t('next_label', { slot: slotLabel(next, lang, t), price: s.price })}</p> : null}
                    </div>
                    {isSelected ? (
                      <span className="pill pill-dark">
                        <Check size={13} />
                        {t('spec_selected')}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setSelectedId(s.userId)}
                        data-testid={`select-${s.userId}`}
                      >
                        {t('spec_select')}
                        <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>

        {/* Booking summary */}
        <aside className="lg:sticky lg:top-24" aria-label={t('booking_title')}>
          <section className="card overflow-hidden">
            <header className="flex items-center gap-2.5 border-b border-line-soft px-5 py-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
                <CalendarCheck size={17} />
              </span>
              <h2 className="font-display text-[17px] font-semibold text-ink">{t('booking_title')}</h2>
            </header>

            {!selected ? (
              <div className="px-5 py-8 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-mid text-ink-soft">
                  <CalendarCheck size={18} />
                </span>
                <p className="mt-3 text-[13px] text-ink-soft">{t('booking_pick')}</p>
                <p className="mt-1 text-[12px] text-mute">{t('spec_sub')}</p>
              </div>
            ) : (
              <div className="space-y-4 px-5 py-4">
                {confirmError ? <Alert tone="error">{confirmError}</Alert> : null}

                {/* Specialist row */}
                <div className="flex items-center gap-3 rounded-xl bg-low px-3 py-2.5">
                  <Avatar name={selected.name} src={selected.avatar} size={38} lowData={lowData} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[14.5px] font-semibold text-ink">{t('spec_booking_with', { name: selected.name })}</p>
                    <p className="truncate text-[12px] text-mute">
                      {selected.categories.map((c) => catNameOf(cats.find((x) => x.id === c))).join(' · ')} · ${selected.price}
                    </p>
                  </div>
                  <button type="button" onClick={() => setSelectedId('')} className="text-mute hover:text-ink" aria-label={t('cancel')}>
                    <X size={16} />
                  </button>
                </div>

                {/* Slots */}
                <div>
                  <p className="field-label">{t('booking_slot')}</p>
                  <div className="flex flex-wrap gap-2">
                    {selected.slots.map((slot, idx) => (
                      <button
                        key={`${slot.day}-${slot.time}`}
                        type="button"
                        className={cn('chip', idx === slotIdx && 'chip-active')}
                        onClick={() => setSlotIdx(idx)}
                        aria-pressed={idx === slotIdx}
                      >
                        {slotLabel(slotToIso(slot.day, slot.time), lang, t)}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Channel */}
                <div>
                  <p className="field-label">{t('booking_channel')}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={lowData}
                      onClick={() => setChannel('video')}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[12.5px] font-semibold transition-colors',
                        channel === 'video' && !lowData ? 'border-night bg-night text-white' : 'border-line bg-white text-ink-soft hover:bg-low',
                        lowData && 'cursor-not-allowed opacity-45',
                      )}
                      aria-pressed={channel === 'video'}
                    >
                      {lowData ? <VideoOff size={15} /> : <Video size={15} />}
                      {t('channel_video')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setChannel('chat')}
                      className={cn(
                        'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-[12.5px] font-semibold transition-colors',
                        channel === 'chat' ? 'border-night bg-night text-white' : 'border-line bg-white text-ink-soft hover:bg-low',
                      )}
                      aria-pressed={channel === 'chat'}
                    >
                      <MessageSquare size={15} />
                      {t('channel_chat')}
                    </button>
                  </div>
                  {lowData ? <p className="mt-1.5 text-[11.5px] leading-snug text-gold-ink">{t('channel_locked_low')}</p> : null}
                </div>

                {/* Share summary */}
                <div className="rounded-xl bg-low px-3.5 py-3">
                  <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink">
                    <ShieldCheck size={14} className="text-gold" />
                    {t('summary_title')}
                  </p>
                  {approvedForSelected ? (
                    <label className="mt-2 flex cursor-pointer items-start gap-2.5 text-[12.5px] leading-relaxed text-ink-soft">
                      <input
                        type="checkbox"
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#091018]"
                        checked={shareSummary}
                        onChange={(e) => setShareSummary(e.target.checked)}
                        data-testid="share-summary"
                      />
                      <span>{t('share_prefix', { code: approvedForSelected.code, name: selected.name })}</span>
                    </label>
                  ) : pendingDraft ? (
                    <div className="mt-2 space-y-2">
                      <p className="text-[12.5px] leading-relaxed text-ink-soft">{t('share_needs_approval', { code: pendingDraft.code })}</p>
                      <Link href="/guidance" className="btn btn-outline btn-sm">
                        {t('share_go_approve')}
                      </Link>
                    </div>
                  ) : (
                    <p className="mt-2 text-[12.5px] leading-relaxed text-ink-soft">{t('share_no_summary')}</p>
                  )}
                </div>

                {/* Totals */}
                <div className="space-y-1.5 border-t border-line-soft pt-3 text-[13px]">
                  <div className="flex items-center justify-between text-ink-soft">
                    <span>{t('booking_line')}</span>
                    <span className="font-semibold text-ink">${selected.price}.00</span>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-semibold text-ink">{t('booking_total')}</span>
                    <span className="font-display text-[20px] font-semibold text-ink">${selected.price}.00</span>
                  </div>
                </div>

                <button type="button" className="btn btn-primary btn-lg w-full" onClick={openPay} disabled={!chosenSlot} data-testid="confirm-pay">
                  <Lock size={15} />
                  {t('booking_confirm', { amount: selected.price })}
                </button>
                <p className="text-center text-[11.5px] text-mute">{t('pay_demo_note')}</p>
              </div>
            )}
          </section>
        </aside>
      </div>

      {/* Mock payment modal */}
      <Modal open={payOpen && Boolean(selected)} onClose={() => setPayOpen(false)} title={t('pay_title')} dismissable={!paying}>
        {selected ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-low px-3.5 py-3">
              <Avatar name={selected.name} src={selected.avatar} size={40} lowData={lowData} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-[14.5px] font-semibold text-ink">{selected.name}</p>
                <p className="text-[12px] text-mute">
                  {slotLabel(slotIso, lang, t)} · {lowData || channel === 'chat' ? t('channel_chat') : t('channel_video')}
                </p>
              </div>
              <span className="font-display text-[18px] font-semibold text-ink">${selected.price}.00</span>
            </div>

            {shareSummary && approvedForSelected ? (
              <p className="flex items-start gap-2 rounded-lg border border-[#a9dcc2] bg-green-bg px-3.5 py-2.5 text-[12.5px] leading-relaxed text-green-ink">
                <ShieldCheck size={15} className="mt-0.5 shrink-0" />
                {t('share_prefix', { code: approvedForSelected.code, name: selected.name })}
              </p>
            ) : null}

            <div className="rounded-xl border border-line px-3.5 py-3">
              <div className="flex items-center justify-between text-[13px]">
                <span className="flex items-center gap-2 text-ink-soft">
                  <CreditCard size={15} />
                  {t('booking_line')}
                </span>
                <span className="font-display text-[17px] font-semibold text-ink">${selected.price}.00</span>
              </div>
              <p className="mt-2 border-t border-line-soft pt-2 text-[11.5px] text-mute">{t('pay_demo_note')}</p>
            </div>

            {payError ? <Alert tone="error">{payError}</Alert> : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn btn-outline" onClick={() => setPayOpen(false)} disabled={paying}>
                {t('cancel')}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => void confirmBooking()} disabled={paying} data-testid="pay-now">
                {paying ? <Spinner /> : <Lock size={15} />}
                {paying ? t('processing') : t('pay_now', { amount: selected.price })}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Confirmation modal */}
      <Modal open={Boolean(confirmed)} onClose={() => setConfirmed(null)} title={t('pay_success')}>
        {confirmed ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center py-2 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-green-bg text-green">
                <CheckCircle2 size={28} />
              </span>
              <p className="mt-3 text-[13.5px] leading-relaxed text-ink-soft">
                {t('pay_success_body', {
                  name: confirmed.counselor.name,
                  slot: slotLabel(confirmed.slot, lang, t),
                  channel: confirmed.channel === 'video' ? t('channel_video') : t('channel_chat'),
                })}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="pill pill-gray font-mono">#{confirmed.code}</span>
                <span className="pill pill-green">
                  <CheckCircle2 size={12} />
                  {t('progress_confirmed')}
                </span>
                {confirmed.channel === 'video' ? (
                  <span className="pill pill-outline">
                    <Video size={12} />
                    {t('kind_video')}
                  </span>
                ) : (
                  <span className="pill pill-outline">
                    <MessageSquare size={12} />
                    {t('kind_chat')}
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Link href={`/room/${confirmed.id}`} className="btn btn-primary btn-lg w-full">
                <Video size={16} />
                {t('pay_go_room')}
              </Link>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setConfirmed(null);
                    router.push('/progress');
                  }}
                >
                  {t('pay_go_progress')}
                </button>
                <button type="button" className="btn btn-outline" onClick={() => setConfirmed(null)}>
                  {t('pay_book_another')}
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
