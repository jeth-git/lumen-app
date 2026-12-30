'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  MessageSquare,
  Plus,
  Save,
  ShieldCheck,
  Upload,
  Video,
  X,
} from 'lucide-react';
import type { Category, CounselorDocument, Gender, Lang, PublicCounselor, Summary } from '@/lib/types';
import { ApiError, api, errorMessage } from './api-client';
import { tEn } from './i18n';
import { Alert, Avatar, SectionHeader, Spinner, cn, slotLabel } from './ui';

type CounselorBooking = {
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
  client: { display: string; nickname?: string };
  isToday: boolean;
  notes: string;
  notesUpdatedAt?: string;
};

type Overview = {
  profile: PublicCounselor;
  bookings: CounselorBooking[];
  todayCount: number;
  categories: Category[];
  lowData: boolean;
};

type BookingDetail = { summary: Summary | null };

const t = tEn;

function statusPill(status: CounselorBooking['status']) {
  if (status === 'confirmed')
    return (
      <span className="pill pill-green">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-green" />
        Confirmed
      </span>
    );
  if (status === 'completed') return <span className="pill pill-gray">Completed</span>;
  return <span className="pill pill-red">Cancelled</span>;
}

export function CounselorView({ tab }: { tab: 'clients' | 'credentials' }) {
  const router = useRouter();
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<BookingDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');
  const [notesBusy, setNotesBusy] = useState(false);
  const [notesMsg, setNotesMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const lastLoadedRef = useRef('');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await api<Overview>('counselor/overview');
      setData(res);
      setSelectedId((prev) => {
        if (prev && res.bookings.some((b) => b.id === prev)) return prev;
        const todays = res.bookings.find((b) => b.status === 'confirmed' && b.isToday);
        const next = res.bookings.find((b) => b.status === 'confirmed');
        return todays?.id || next?.id || res.bookings[0]?.id || '';
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.push('/signin');
        return;
      }
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  // Load booked summary + reset draft whenever a different booking is selected.
  useEffect(() => {
    if (tab !== 'clients' || !selectedId) {
      setDetail(null);
      return;
    }
    if (lastLoadedRef.current === selectedId) return;
    lastLoadedRef.current = selectedId;
    setDetail(null);
    setDetailLoading(true);
    setNotesMsg(null);
    const booking = data?.bookings.find((b) => b.id === selectedId);
    setNotesDraft(booking?.notes || '');
    api<{ summary: Summary | null }>(`bookings/${selectedId}`)
      .then((res) => setDetail({ summary: res.summary }))
      .catch(() => setDetail({ summary: null }))
      .finally(() => setDetailLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, tab]);

  const saveNotes = async () => {
    const booking = data?.bookings.find((b) => b.id === selectedId);
    if (!booking || notesBusy) return;
    if (notesDraft.trim().length < 2) {
      setNotesMsg({ tone: 'error', text: 'Write a short note before saving.' });
      return;
    }
    setNotesBusy(true);
    setNotesMsg(null);
    try {
      const res = await api<{ booking: CounselorBooking }>('counselor/notes', {
        method: 'POST',
        body: { bookingId: booking.id, notes: notesDraft },
      });
      setData((prev) =>
        prev
          ? {
              ...prev,
              bookings: prev.bookings.map((b) =>
                b.id === booking.id ? { ...b, notes: res.booking.notes, notesUpdatedAt: res.booking.notesUpdatedAt } : b,
              ),
            }
          : prev,
      );
      setNotesDraft(res.booking.notes);
      setNotesMsg({ tone: 'success', text: t('cp_notes_saved', { client: booking.client.display }) });
    } catch (err) {
      setNotesMsg({ tone: 'error', text: errorMessage(err) });
    } finally {
      setNotesBusy(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="card flex items-center justify-center gap-2 px-5 py-16 text-[13px] text-mute">
        <Spinner />
        {t('loading')}
      </div>
    );
  }

  if (error && !data) {
    return (
      <Alert tone="error" className="flex flex-wrap items-center justify-between gap-2">
        <span>{error}</span>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => void load()}>
          Try again
        </button>
      </Alert>
    );
  }

  if (!data) return null;

  const profile = data.profile;
  const verified = profile.status === 'verified';
  const catLabel = (id: string) => data.categories.find((c) => c.id === id)?.name || id;
  const selected = data.bookings.find((b) => b.id === selectedId) || null;

  if (tab === 'credentials') {
    return <CredentialsTab data={data} setData={setData} onRefresh={() => void load(true)} />;
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title={t('cp_title')}
        subtitle={t('cp_sub')}
        action={
          verified ? (
            <span className="pill pill-gold">{t('cp_today_count', { n: data.todayCount })}</span>
          ) : (
            <span className={cn('pill', profile.status === 'rejected' ? 'pill-red' : 'pill-gold')}>
              {profile.status === 'rejected' ? t('cp_2fa_rejected') : t('cp_2fa_pending')}
            </span>
          )
        }
      />

      {!verified ? (
        <div className="space-y-5">
          <StatusPanel profile={profile} />
          <div className="card p-5">
            <h2 className="font-display text-[17px] font-semibold text-ink">{t('cp_checklist_title')}</h2>
            <div className="mt-3">
              <Checklist profile={profile} />
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line-soft pt-4">
              <Link href="/counselor/credentials" className="btn btn-primary">
                {t('cp_nav_credentials')}
                <ArrowRight size={15} />
              </Link>
              <p className="text-[12.5px] text-ink-soft">{t('cp_no_bookings_body')}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,370px)_minmax(0,1fr)]">
          {/* Session list */}
          <section className="space-y-2.5" aria-label={t('cp_nav_clients')}>
            {data.bookings.length === 0 ? (
              <div className="card px-5 py-8 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-mid text-ink-soft">
                  <Clock size={18} />
                </span>
                <p className="mt-3 font-display text-[15px] font-semibold text-ink">{t('cp_no_bookings')}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{t('cp_no_bookings_body')}</p>
              </div>
            ) : (
              data.bookings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={cn(
                    'card w-full p-4 text-left transition-all',
                    selectedId === b.id ? 'border-night bg-low/70 ring-1 ring-night' : 'hover:border-ink/25',
                  )}
                  aria-pressed={selectedId === b.id}
                  data-testid={`counselor-booking-${b.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar name={b.client.display} size={36} />
                      <div className="min-w-0">
                        <p className="truncate font-display text-[14.5px] font-semibold text-ink">{b.client.display}</p>
                        <p className="truncate text-[12px] text-mute">
                          {catLabel(b.categoryId)} · {slotLabel(b.slot, 'en', t)}
                        </p>
                      </div>
                    </div>
                    {statusPill(b.status)}
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <span className="pill pill-outline">
                      {b.channel === 'video' ? <Video size={12} /> : <MessageSquare size={12} />}
                      {b.channel === 'video' ? 'Video' : 'Chat'} · {b.durationMin} min
                    </span>
                    {b.summaryShared && b.summaryCode ? (
                      <span className="pill pill-green">
                        <ShieldCheck size={12} />
                        {t('cp_summary_shared', { code: b.summaryCode })}
                      </span>
                    ) : (
                      <span className="pill pill-gray">{t('cp_followup')}</span>
                    )}
                  </div>
                </button>
              ))
            )}
          </section>

          {/* Detail */}
          <section aria-label="Session detail">
            {!selected ? (
              <div className="card px-5 py-12 text-center text-[13px] text-ink-soft">{t('cp_pick_client')}</div>
            ) : (
              <div className="card overflow-hidden">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft px-5 py-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={selected.client.display} size={46} />
                    <div className="min-w-0">
                      <h2 className="font-display text-[18px] font-semibold leading-tight text-ink">{selected.client.display}</h2>
                      <p className="mt-0.5 text-[12.5px] text-mute">
                        {catLabel(selected.categoryId)} · {slotLabel(selected.slot, 'en', t)} · #{selected.code}
                      </p>
                    </div>
                  </div>
                  {statusPill(selected.status)}
                </header>

                <div className="space-y-5 px-5 py-5">
                  {/* Case summary */}
                  {selected.summaryShared && selected.summaryCode ? (
                    <div className="rounded-xl border border-[#a9dcc2] bg-green-bg/40 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="flex items-center gap-2 font-display text-[15px] font-semibold text-green-ink">
                          <ShieldCheck size={16} />
                          {t('cp_approved_summary', { code: selected.summaryCode })}
                        </p>
                        <span className="pill pill-green">Consent granted</span>
                      </div>
                      <p className="mt-1 text-[12px] text-ink-soft">{t('cp_meta', { client: selected.client.display })}</p>

                      {detailLoading ? (
                        <div className="mt-4 flex items-center gap-2 text-[13px] text-mute">
                          <Spinner />
                          {t('loading')}
                        </div>
                      ) : detail?.summary ? (
                        <div className="mt-4 space-y-4 rounded-lg border border-line-soft bg-white p-4">
                          <div>
                            <p className="eyebrow">{t('cp_concern').toUpperCase()}</p>
                            <p className="mt-1 font-display text-[15px] font-semibold leading-snug text-ink">{detail.summary.mainConcern}</p>
                          </div>
                          <div>
                            <p className="eyebrow">{t('cp_background').toUpperCase()}</p>
                            <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-ink-soft">{detail.summary.background}</p>
                          </div>
                          <div className="flex items-center justify-between gap-2 rounded-lg bg-low px-3 py-2.5">
                            <span className="text-[12.5px] font-semibold text-ink-soft">Urgency</span>
                            <span
                              className={cn(
                                'pill',
                                detail.summary.urgency === 'high' ? 'pill-red' : detail.summary.urgency === 'moderate' ? 'pill-gold' : 'pill-green',
                              )}
                            >
                              {detail.summary.urgency === 'high' ? 'High' : detail.summary.urgency === 'moderate' ? 'Moderate' : 'Low'}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-3 rounded-lg bg-white px-3.5 py-3 text-[13px] text-ink-soft">
                          The client approved a summary for this session, but its details are no longer shared. Ask them to describe what matters most.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-line bg-low/60 p-4">
                      <p className="flex items-center gap-2 font-display text-[15px] font-semibold text-ink">
                        <ShieldCheck size={16} className="text-mute" />
                        {t('cp_no_summary_title')}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{t('cp_no_summary_body', { client: selected.client.display })}</p>
                    </div>
                  )}

                  {/* Join session */}
                  {selected.status === 'confirmed' ? (
                    <Link href={`/room/${selected.id}`} className="btn btn-primary btn-lg w-full" data-testid="counselor-start-session">
                      {selected.channel === 'video' ? <Video size={16} /> : <MessageSquare size={16} />}
                      {selected.channel === 'video'
                        ? t('cp_start_video', { time: slotLabel(selected.slot, 'en', t) })
                        : t('cp_start_chat', { time: slotLabel(selected.slot, 'en', t) })}
                    </Link>
                  ) : (
                    <p className="rounded-lg bg-mid px-3.5 py-2.5 text-center text-[13px] font-medium text-ink-soft">
                      {selected.status === 'completed' ? t('room_ended') : t('room_cancelled')}
                    </p>
                  )}

                  {/* Continuity notes */}
                  <div className="border-t border-line-soft pt-5">
                    <label className="field-label" htmlFor="session-notes">
                      {t('cp_notes_title')}
                    </label>
                    <textarea
                      id="session-notes"
                      className="input min-h-[120px]"
                      value={notesDraft}
                      onChange={(e) => {
                        setNotesDraft(e.target.value);
                        if (notesMsg) setNotesMsg(null);
                      }}
                      placeholder={t('cp_notes_ph')}
                      maxLength={2500}
                      data-testid="session-notes"
                    />
                    <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-relaxed text-green-ink">
                      <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-green" />
                      {t('cp_notes_shared')}
                    </p>
                    {notesMsg ? (
                      <Alert tone={notesMsg.tone} className="mt-3">
                        {notesMsg.text}
                      </Alert>
                    ) : null}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12px] text-mute">
                        {selected.notesUpdatedAt ? t('cp_notes_last', { time: slotLabel(selected.notesUpdatedAt, 'en', t) }) : ''}
                      </span>
                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => void saveNotes()}
                        disabled={notesBusy || notesDraft.trim().length < 2}
                        data-testid="save-notes"
                      >
                        {notesBusy ? <Spinner /> : <Save size={15} />}
                        {t('cp_notes_save')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Status panel + checklist (shared by both tabs)
// ---------------------------------------------------------------------------

function StatusPanel({ profile }: { profile: PublicCounselor }) {
  if (profile.status === 'verified') {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-[#a9dcc2] bg-green-bg px-4 py-3.5 text-green-ink">
        <ShieldCheck size={20} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-display text-[15.5px] font-semibold">{t('cp_status_verified_title')}</p>
          <p className="mt-0.5 text-[13px] leading-relaxed">{t('cp_status_verified_body')}</p>
        </div>
      </div>
    );
  }
  if (profile.status === 'rejected') {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-[#efc4bf] bg-red-bg px-4 py-3.5 text-red-ink">
        <AlertTriangle size={20} className="mt-0.5 shrink-0" />
        <div>
          <p className="font-display text-[15.5px] font-semibold">{t('cp_status_rejected_title')}</p>
          <p className="mt-0.5 text-[13px] leading-relaxed">
            {t('cp_status_rejected_body', { reason: profile.rejectionReason || 'Credentials could not be verified.' })}
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#f0d3a8] bg-gold-bg px-4 py-3.5 text-gold-ink">
      <Clock size={20} className="mt-0.5 shrink-0" />
      <div>
        <p className="font-display text-[15.5px] font-semibold">{t('cp_status_pending_title')}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed">{t('cp_status_pending_body')}</p>
      </div>
    </div>
  );
}

function Checklist({ profile }: { profile: PublicCounselor }) {
  const items: Array<{ label: string; done: boolean }> = [
    { label: t('cp_check_login'), done: true },
    { label: t('cp_check_profile'), done: Boolean(profile.bio && profile.categories.length && profile.years >= 0) },
    { label: t('cp_check_proof'), done: profile.documents.length > 0 },
    { label: t('cp_check_approval'), done: profile.status === 'verified' },
  ];
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label} className="flex items-center gap-2.5 text-[13.5px]">
          {it.done ? (
            <CheckCircle2 size={18} className="shrink-0 text-green" />
          ) : (
            <Circle size={18} className="shrink-0 text-line" />
          )}
          <span className={it.done ? 'font-medium text-ink' : 'text-ink-soft'}>{it.label}</span>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Credentials tab
// ---------------------------------------------------------------------------

function CredentialsTab({
  data,
  setData,
  onRefresh,
}: {
  data: Overview;
  setData: React.Dispatch<React.SetStateAction<Overview | null>>;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const profile = data.profile;

  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [price, setPrice] = useState(String(profile.price));
  const [years, setYears] = useState(String(profile.years));
  const [gender, setGender] = useState<Gender>(profile.gender);
  const [categories, setCategories] = useState<string[]>(profile.categories);
  const [languages, setLanguages] = useState<Lang[]>(profile.languages);
  const [slots, setSlots] = useState<{ day: number; time: string }[]>(profile.slots);
  const [slotDay, setSlotDay] = useState('1');
  const [slotTime, setSlotTime] = useState('11:00');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [docName, setDocName] = useState('');
  const [docType, setDocType] = useState<'license' | 'cv'>('license');
  const [docBusy, setDocBusy] = useState(false);
  const [docMsg, setDocMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const profileKey = `${profile.userId}|${profile.status}`;
  const prevKeyRef = useRef('');
  useEffect(() => {
    if (prevKeyRef.current === profileKey) return;
    prevKeyRef.current = profileKey;
    setName(profile.name);
    setBio(profile.bio);
    setPrice(String(profile.price));
    setYears(String(profile.years));
    setGender(profile.gender);
    setCategories(profile.categories);
    setLanguages(profile.languages);
    setSlots(profile.slots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileKey]);

  const toggleCategory = (id: string) => {
    setCategories((prev) => {
      if (prev.includes(id)) return prev.filter((c) => c !== id);
      if (prev.length >= 2) return prev;
      return [...prev, id];
    });
  };

  const toggleLanguage = (l: Lang) => {
    setLanguages((prev) => (prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]));
  };

  const addSlot = () => {
    if (!/^\d{2}:\d{2}$/.test(slotTime)) return;
    const next = { day: Number(slotDay) === 0 ? 0 : 1, time: slotTime };
    if (slots.some((s) => s.day === next.day && s.time === next.time)) return;
    if (slots.length >= 6) {
      setProfileMsg({ tone: 'error', text: 'You can offer up to 6 bookable slots.' });
      return;
    }
    setSlots((prev) => [...prev, next]);
    setProfileMsg(null);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (profileBusy) return;
    if (!categories.length) {
      setProfileMsg({ tone: 'error', text: 'Select at least one counseling category.' });
      return;
    }
    if (!languages.length) {
      setProfileMsg({ tone: 'error', text: 'Select at least one language you counsel in.' });
      return;
    }
    if (!slots.length) {
      setProfileMsg({ tone: 'error', text: t('cp_slots_empty') });
      return;
    }
    setProfileBusy(true);
    setProfileMsg(null);
    try {
      const res = await api<{ profile: PublicCounselor }>('counselor/profile', {
        method: 'PATCH',
        body: {
          name,
          bio,
          price: Number(price),
          years: Number(years),
          gender,
          categories,
          languages,
          slots,
        },
      });
      const wasRejected = profile.status === 'rejected';
      setData((prev) => (prev ? { ...prev, profile: res.profile } : prev));
      setProfileMsg({
        tone: 'success',
        text: res.profile.status === 'pending' && wasRejected ? t('cp_reapply_note') : t('cp_profile_saved'),
      });
      router.refresh();
      onRefresh();
    } catch (err) {
      setProfileMsg({ tone: 'error', text: errorMessage(err) });
    } finally {
      setProfileBusy(false);
    }
  };

  const addDocument = async (fileName?: string, fileSize?: number) => {
    const rawName = (fileName ?? docName).trim();
    if (rawName.length < 3 || docBusy) {
      if (rawName.length < 3) setDocMsg({ tone: 'error', text: 'Choose a document or type its name first.' });
      return;
    }
    setDocBusy(true);
    setDocMsg(null);
    try {
      const finalName = /\.(pdf|png|jpe?g|docx?)$/i.test(rawName) ? rawName : `${rawName}.pdf`;
      const res = await api<{ documents: CounselorDocument[]; status: PublicCounselor['status'] }>('counselor/documents', {
        method: 'POST',
        body: { name: finalName, type: docType, size: fileSize ?? 180_000 },
      });
      setData((prev) => (prev ? { ...prev, profile: { ...prev.profile, documents: res.documents, status: res.status } } : prev));
      setDocName('');
      setDocMsg({ tone: 'success', text: docType === 'cv' ? 'CV / résumé added to your verification file.' : 'Licence / certificate added to your verification file.' });
      router.refresh();
      onRefresh();
    } catch (err) {
      setDocMsg({ tone: 'error', text: errorMessage(err) });
    } finally {
      setDocBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader title={t('cp_credentials_title')} subtitle={t('cp_credentials_sub')} />

      <StatusPanel profile={profile} />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        {/* Public profile form */}
        <form onSubmit={saveProfile} className="card overflow-hidden" noValidate>
          <header className="flex items-center gap-2.5 border-b border-line-soft px-5 py-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
              <BadgeCheck size={17} />
            </span>
            <h2 className="font-display text-[17px] font-semibold text-ink">{t('cp_profile_title')}</h2>
          </header>

          <div className="space-y-4 px-5 py-5">
            {profileMsg ? <Alert tone={profileMsg.tone}>{profileMsg.text}</Alert> : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="cp-name">
                  {t('cp_profile_name')}
                </label>
                <input id="cp-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="field-label" htmlFor="cp-gender">
                  {t('cp_profile_gender')}
                </label>
                <select id="cp-gender" className="input" value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
                  <option value="female">{t('gender_female')}</option>
                  <option value="male">{t('gender_male')}</option>
                  <option value="other">{t('gender_other')}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="field-label" htmlFor="cp-bio">
                {t('cp_profile_bio')}
              </label>
              <textarea id="cp-bio" className="input min-h-[100px]" value={bio} onChange={(e) => setBio(e.target.value)} minLength={20} required />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label" htmlFor="cp-price">
                  {t('cp_profile_price')}
                </label>
                <input id="cp-price" type="number" min={5} max={200} className="input" value={price} onChange={(e) => setPrice(e.target.value)} required />
              </div>
              <div>
                <label className="field-label" htmlFor="cp-years">
                  {t('cp_profile_years')}
                </label>
                <input id="cp-years" type="number" min={0} max={60} className="input" value={years} onChange={(e) => setYears(e.target.value)} required />
              </div>
            </div>

            <div>
              <span className="field-label">{t('cp_profile_categories')}</span>
              <div className="flex flex-wrap gap-2">
                {data.categories.map((c) => {
                  const active = categories.includes(c.id);
                  const disabled = !active && categories.length >= 2;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCategory(c.id)}
                      disabled={disabled}
                      className={cn('chip', active && 'chip-active', disabled && 'cursor-not-allowed opacity-40')}
                      aria-pressed={active}
                    >
                      {active ? <CheckCircle2 size={14} /> : null}
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="field-label">{t('cp_profile_languages')}</span>
              <div className="flex flex-wrap gap-2">
                {(['en', 'fr', 'pidgin'] as Lang[]).map((l) => (
                  <button key={l} type="button" onClick={() => toggleLanguage(l)} className={cn('chip', languages.includes(l) && 'chip-active')} aria-pressed={languages.includes(l)}>
                    {languages.includes(l) ? <CheckCircle2 size={14} /> : null}
                    {l === 'en' ? t('lang_en') : l === 'fr' ? t('lang_fr') : t('lang_pidgin')}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-line-soft bg-low/70 p-4">
              <p className="font-display text-[14.5px] font-semibold text-ink">{t('cp_slots_note')}</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-mute">{t('cp_slots_hint')}</p>

              {slots.length === 0 ? (
                <p className="mt-3 text-[12.5px] font-medium text-red-ink">{t('cp_slots_empty')}</p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {slots.map((s, idx) => (
                    <li key={`${s.day}-${s.time}-${idx}`} className="pill pill-outline">
                      <Clock size={12} />
                      {slotLabel(
                        (() => {
                          const d = new Date();
                          d.setDate(d.getDate() + s.day);
                          d.setHours(Number(s.time.split(':')[0]), Number(s.time.split(':')[1]), 0, 0);
                          return d.toISOString();
                        })(),
                        'en',
                        t,
                      )}
                      <button
                        type="button"
                        className="ml-0.5 text-mute hover:text-red-ink"
                        onClick={() => setSlots((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={t('cp_slot_remove')}
                      >
                        <X size={12} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-3 flex flex-wrap items-end gap-2">
                <div>
                  <label className="field-label" htmlFor="cp-slot-day">
                    Day
                  </label>
                  <select id="cp-slot-day" className="input !min-h-[38px] !w-auto !py-1.5 text-[13px]" value={slotDay} onChange={(e) => setSlotDay(e.target.value)}>
                    <option value="0">{t('cp_days_0')}</option>
                    <option value="1">{t('cp_days_1')}</option>
                  </select>
                </div>
                <div>
                  <label className="field-label" htmlFor="cp-slot-time">
                    Time
                  </label>
                  <input id="cp-slot-time" type="time" className="input !min-h-[38px] !w-auto !py-1.5 text-[13px]" value={slotTime} onChange={(e) => setSlotTime(e.target.value)} />
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={addSlot}>
                  <Plus size={14} />
                  {t('cp_slot_add')}
                </button>
              </div>
            </div>

            <div className="flex flex-col-reverse items-start gap-3 border-t border-line-soft pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] leading-relaxed text-mute">{profile.status === 'rejected' ? t('cp_reapply_note') : t('cp_credentials_sub')}</p>
              <button type="submit" className="btn btn-primary shrink-0" disabled={profileBusy} data-testid="save-profile">
                {profileBusy ? <Spinner /> : <Save size={15} />}
                {t('cp_profile_save')}
              </button>
            </div>
          </div>
        </form>

        {/* Documents */}
        <aside className="space-y-5">
          <section className="card overflow-hidden" aria-label={t('cp_docs_title')}>
            <header className="flex items-center justify-between gap-2 border-b border-line-soft px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mid text-ink-soft">
                  <FileText size={16} />
                </span>
                <h2 className="font-display text-[17px] font-semibold text-ink">{t('cp_docs_title')}</h2>
              </div>
              <span className="pill pill-gray">{profile.documents.length}/10</span>
            </header>
            <div className="space-y-3 px-5 py-4">
              {profile.documents.length === 0 ? (
                <p className="rounded-lg border border-dashed border-line bg-low/60 px-3.5 py-4 text-center text-[12.5px] text-ink-soft">{t('cp_docs_empty')}</p>
              ) : (
                <ul className="space-y-2">
                  {profile.documents.map((d) => (
                    <li key={d.id} className="flex items-start justify-between gap-2 rounded-lg border border-line-soft bg-low/60 px-3 py-2.5">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <FileText size={16} className="mt-0.5 shrink-0 text-gold" />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-ink">{d.name}</p>
                          <p className="text-[11.5px] text-mute">
                            {(d.size / 1024).toFixed(0)} KB · {new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d.uploadedAt))}
                          </p>
                        </div>
                      </div>
                      <span className={cn('pill !py-0.5 !text-[10.5px]', d.type === 'cv' ? 'pill-gray' : 'pill-gold')}>{d.type === 'cv' ? 'CV' : 'Licence'}</span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="border-t border-line-soft pt-3">
                <p className="font-display text-[14px] font-semibold text-ink">{t('cp_docs_add')}</p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-mute">{t('cp_docs_hint')}</p>
                {docMsg ? (
                  <Alert tone={docMsg.tone} className="mt-2.5">
                    {docMsg.text}
                  </Alert>
                ) : null}
                <div className="mt-3 space-y-2.5">
                  <label className="btn btn-outline btn-sm w-full cursor-pointer">
                    <Upload size={14} />
                    Choose a file (PDF or image)
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      className="sr-only"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void addDocument(f.name, f.size);
                        e.target.value = '';
                      }}
                    />
                  </label>
                  <div className="grid grid-cols-[1fr_auto] gap-2">
                    <input
                      className="input !min-h-[38px] !py-1.5 text-[13px]"
                      value={docName}
                      onChange={(e) => setDocName(e.target.value)}
                      placeholder={t('cp_docs_name_ph')}
                      aria-label={t('cp_docs_name_ph')}
                      maxLength={120}
                    />
                    <select
                      className="input !min-h-[38px] !w-auto !py-1.5 text-[13px]"
                      value={docType}
                      onChange={(e) => setDocType(e.target.value === 'cv' ? 'cv' : 'license')}
                      aria-label="Document type"
                    >
                      <option value="license">{t('cp_docs_type_license')}</option>
                      <option value="cv">{t('cp_docs_type_cv')}</option>
                    </select>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm w-full" onClick={() => void addDocument()} disabled={docBusy || docName.trim().length < 3}>
                    {docBusy ? <Spinner size={14} /> : <Plus size={14} />}
                    {t('cp_docs_add_btn')}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="card px-5 py-4" aria-label={t('cp_checklist_title')}>
            <h2 className="font-display text-[15.5px] font-semibold text-ink">{t('cp_checklist_title')}</h2>
            <div className="mt-3">
              <Checklist profile={profile} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
