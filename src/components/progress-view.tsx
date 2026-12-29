'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  BellOff,
  CalendarClock,
  Check,
  Circle,
  Flag,
  MessageSquare,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  Video,
} from 'lucide-react';
import { slotToIso } from '@/lib/format';
import type { Category, Goal, PublicCounselor } from '@/lib/types';
import { api, errorMessage } from './api-client';
import { LOCALE } from './i18n';
import { Alert, Avatar, Modal, SectionHeader, Spinner, Toast, cn, slotLabel, useToast } from './ui';
import { useWorkspace } from './workspace-provider';

type BookingView = {
  id: string;
  code: string;
  slot: string;
  endSlot: string;
  durationMin: number;
  channel: 'video' | 'chat';
  status: 'confirmed' | 'completed' | 'cancelled';
  price: number;
  summaryCode?: string;
  summaryShared: boolean;
  categoryId: string;
  counselor: { id: string; name: string; avatar?: string; categories: string[] };
  isToday: boolean;
};

type NoteItem = {
  id: string;
  bookingId: string;
  counselorName: string;
  counselorAvatar?: string;
  categoryId: string;
  text: string;
  updatedAt: string;
};

type ProgressData = {
  goals: Goal[];
  bookings: BookingView[];
  notes: NoteItem[];
  remindersEnabled: boolean;
};

export function ProgressView() {
  const { t, lang, lowData, updateMe, catNameOf } = useWorkspace();
  const { toast, showToast } = useToast();

  const [data, setData] = useState<ProgressData | null>(null);
  const [cats, setCats] = useState<Category[]>([]);
  const [specialists, setSpecialists] = useState<PublicCounselor[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [goalModal, setGoalModal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalCategoryId, setGoalCategoryId] = useState('academic');
  const [goalSteps, setGoalSteps] = useState('');
  const [goalBusy, setGoalBusy] = useState(false);
  const [goalError, setGoalError] = useState('');

  const [newSteps, setNewSteps] = useState<Record<string, string>>({});
  const [stepBusy, setStepBusy] = useState('');
  const [goalActionError, setGoalActionError] = useState('');

  const [rescheduleTarget, setRescheduleTarget] = useState<BookingView | null>(null);
  const [rescheduleIdx, setRescheduleIdx] = useState(0);
  const [rescheduleBusy, setRescheduleBusy] = useState(false);
  const [rescheduleError, setRescheduleError] = useState('');

  const [remindersBusy, setRemindersBusy] = useState(false);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setLoadError('');
    try {
      const [prog, catRes, specRes] = await Promise.all([
        api<ProgressData>('progress'),
        api<{ categories: Category[] }>('categories').catch(() => ({ categories: [] as Category[] })),
        api<{ specialists: PublicCounselor[] }>('specialists').catch(() => ({ specialists: [] as PublicCounselor[] })),
      ]);
      setData(prog);
      setCats(catRes.categories);
      setSpecialists(specRes.specialists);
    } catch (err) {
      setLoadError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const catName = (id: string) => {
    const c = cats.find((x) => x.id === id);
    return c ? catNameOf(c) : '';
  };

  const dateLabel = (iso: string) =>
    new Intl.DateTimeFormat(LOCALE[lang], { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

  const openGoalModal = () => {
    setGoalTitle('');
    setGoalSteps('');
    setGoalCategoryId(cats[0]?.id || 'academic');
    setGoalError('');
    setGoalModal(true);
  };

  const createGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (goalBusy) return;
    setGoalBusy(true);
    setGoalError('');
    try {
      const steps = goalSteps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await api('goals', { method: 'POST', body: { title: goalTitle, categoryId: goalCategoryId, steps } });
      setGoalModal(false);
      showToast(t('goal_created_toast'));
      await load(true);
    } catch (err) {
      setGoalError(errorMessage(err));
    } finally {
      setGoalBusy(false);
    }
  };

  const patchGoal = async (goalId: string, body: Record<string, unknown>, key = goalId) => {
    setStepBusy(key);
    setGoalActionError('');
    try {
      await api(`goals/${goalId}`, { method: 'PATCH', body });
      await load(true);
      return true;
    } catch (err) {
      setGoalActionError(errorMessage(err));
      return false;
    } finally {
      setStepBusy('');
    }
  };

  const toggleStep = async (goal: Goal, stepId: string) => {
    setData((prev) =>
      prev
        ? {
            ...prev,
            goals: prev.goals.map((g) =>
              g.id === goal.id ? { ...g, steps: g.steps.map((s) => (s.id === stepId ? { ...s, done: !s.done } : s)) } : g,
            ),
          }
        : prev,
    );
    const ok = await patchGoal(goal.id, { action: 'toggle', stepId }, `step:${stepId}`);
    if (!ok) await load(true);
  };

  const addStep = async (goal: Goal) => {
    const text = (newSteps[goal.id] || '').trim();
    if (!text) return;
    const ok = await patchGoal(goal.id, { action: 'addStep', text }, `add:${goal.id}`);
    if (ok) setNewSteps((prev) => ({ ...prev, [goal.id]: '' }));
  };

  const deleteGoal = async (goal: Goal) => {
    if (!window.confirm(t('goal_delete_confirm'))) return;
    const ok = await patchGoal(goal.id, { action: 'delete' }, `del:${goal.id}`);
    if (ok) showToast(t('goal_deleted_toast'));
  };

  const toggleReminders = async () => {
    if (!data || remindersBusy) return;
    setRemindersBusy(true);
    const next = !data.remindersEnabled;
    try {
      await updateMe({ remindersEnabled: next });
      setData({ ...data, remindersEnabled: next });
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setRemindersBusy(false);
    }
  };

  const openReschedule = (b: BookingView) => {
    setRescheduleTarget(b);
    setRescheduleIdx(0);
    setRescheduleError('');
  };

  const targetProfile = useMemo(
    () => (rescheduleTarget ? specialists.find((s) => s.userId === rescheduleTarget.counselor.id) : undefined),
    [rescheduleTarget, specialists],
  );

  const confirmReschedule = async () => {
    if (!rescheduleTarget || !targetProfile || rescheduleBusy) return;
    const slot = targetProfile.slots[rescheduleIdx] || targetProfile.slots[0];
    if (!slot) return;
    setRescheduleBusy(true);
    setRescheduleError('');
    try {
      await api(`bookings/${rescheduleTarget.id}`, { method: 'PATCH', body: { action: 'reschedule', day: slot.day, time: slot.time } });
      const movedTo = slotLabel(slotToIso(slot.day, slot.time), lang, t);
      setRescheduleTarget(null);
      showToast(t('rescheduled_toast', { slot: movedTo }));
      await load(true);
    } catch (err) {
      setRescheduleError(errorMessage(err));
    } finally {
      setRescheduleBusy(false);
    }
  };

  const upcoming = data?.bookings || [];
  const nextSession = upcoming[0];

  return (
    <div className="space-y-6">
      <SectionHeader title={t('progress_title')} subtitle={t('progress_sub')} />

      {loadError ? (
        <Alert tone="error" className="flex flex-wrap items-center justify-between gap-2">
          <span>{loadError}</span>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => void load()}>
            Try again
          </button>
        </Alert>
      ) : null}

      {loading && !data ? (
        <div className="card flex items-center justify-center gap-2 px-5 py-16 text-[13px] text-mute">
          <Spinner />
          {t('loading')}
        </div>
      ) : null}

      {data ? (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* Left: goals + notes */}
          <div className="space-y-5">
            <section className="card overflow-hidden" aria-label={t('progress_add_goal')}>
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
                    <Target size={17} />
                  </span>
                  <h2 className="font-display text-[17px] font-semibold text-ink">{t('progress_add_goal')}</h2>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={openGoalModal} data-testid="add-goal">
                  <Plus size={15} />
                  {t('progress_add_goal')}
                </button>
              </header>

              <div className="space-y-4 px-5 py-4">
                {goalActionError ? <Alert tone="error">{goalActionError}</Alert> : null}

                {data.goals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-line bg-low/60 px-5 py-8 text-center">
                    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-mid text-ink-soft">
                      <Flag size={18} />
                    </span>
                    <p className="mt-3 font-display text-[15px] font-semibold text-ink">{t('progress_no_goals_title')}</p>
                    <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-ink-soft">{t('progress_no_goals_body')}</p>
                    <button type="button" className="btn btn-outline btn-sm mt-4" onClick={openGoalModal}>
                      <Plus size={14} />
                      {t('progress_create_first')}
                    </button>
                  </div>
                ) : (
                  data.goals.map((goal) => {
                    const done = goal.steps.filter((s) => s.done).length;
                    const total = goal.steps.length;
                    const pct = total ? Math.round((done / total) * 100) : 0;
                    const adding = stepBusy === `add:${goal.id}`;
                    return (
                      <article key={goal.id} className="rounded-xl border border-line-soft bg-low/70 p-4 sm:p-4.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="font-display text-[16px] font-semibold leading-snug text-ink">{goal.title}</h3>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <span className="pill pill-outline">{catName(goal.categoryId)}</span>
                              <span className="text-[12px] font-medium text-ink-soft">{t('progress_steps', { done, total })}</span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void deleteGoal(goal)}
                            className="btn btn-ghost btn-icon shrink-0 !min-h-[34px] !w-[34px] text-mute hover:text-red-ink"
                            title={t('goal_delete')}
                            aria-label={t('goal_delete')}
                            disabled={stepBusy === `del:${goal.id}`}
                          >
                            {stepBusy === `del:${goal.id}` ? <Spinner size={15} /> : <Trash2 size={16} />}
                          </button>
                        </div>

                        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-highest" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                          <div className="h-full rounded-full bg-night transition-all duration-300" style={{ width: `${pct}%` }} />
                        </div>

                        <ul className="mt-3.5 space-y-1.5">
                          {goal.steps.map((step) => {
                            const busy = stepBusy === `step:${step.id}`;
                            return (
                              <li key={step.id}>
                                <button
                                  type="button"
                                  onClick={() => void toggleStep(goal, step.id)}
                                  disabled={Boolean(stepBusy)}
                                  className="group flex w-full items-start gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white disabled:opacity-60"
                                  aria-pressed={step.done}
                                  data-testid={`step-${step.id}`}
                                >
                                  <span
                                    className={cn(
                                      'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors',
                                      step.done ? 'border-night bg-night text-white' : 'border-line bg-white text-transparent group-hover:border-ink',
                                    )}
                                  >
                                    {busy ? <Spinner size={11} /> : step.done ? <Check size={12} strokeWidth={3} /> : <Circle size={8} className="opacity-0" />}
                                  </span>
                                  <span className={cn('text-[13.5px] leading-snug', step.done ? 'text-mute line-through' : 'text-ink')}>{step.text}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="mt-3 flex items-center gap-2 border-t border-line-soft pt-3">
                          <input
                            className="input !min-h-[38px] flex-1 !py-1.5 text-[13px]"
                            value={newSteps[goal.id] || ''}
                            onChange={(e) => setNewSteps((prev) => ({ ...prev, [goal.id]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void addStep(goal);
                              }
                            }}
                            placeholder={t('goal_step_ph')}
                            aria-label={t('goal_add_step')}
                            maxLength={140}
                          />
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => void addStep(goal)} disabled={adding || !(newSteps[goal.id] || '').trim()}>
                            {adding ? <Spinner size={14} /> : <Plus size={14} />}
                            {t('goal_add_step')}
                          </button>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>

            {/* Recent session notes */}
            <section className="card overflow-hidden" aria-label={t('progress_notes_title')}>
              <header className="flex items-center gap-2.5 border-b border-line-soft px-5 py-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-bg text-green-ink">
                  <MessageSquare size={16} />
                </span>
                <h2 className="font-display text-[17px] font-semibold text-ink">{t('progress_notes_title')}</h2>
              </header>
              <div className="space-y-4 px-5 py-4">
                {data.notes.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line bg-low/60 px-4 py-6 text-center text-[13px] leading-relaxed text-ink-soft">
                    {t('progress_no_notes')}
                  </p>
                ) : (
                  data.notes.map((n) => (
                    <article key={n.id} className="rounded-xl border border-line-soft bg-low/70 p-4">
                      <div className="flex items-start gap-3">
                        <Avatar name={n.counselorName} src={n.counselorAvatar} size={36} lowData={lowData} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13.5px] font-semibold leading-snug text-ink">{t('progress_note_from', { name: n.counselorName })}</p>
                          <p className="mt-0.5 text-[11.5px] text-mute">
                            {catName(n.categoryId)} · {dateLabel(n.updatedAt)}
                          </p>
                        </div>
                      </div>
                      <p className="mt-3 border-l-2 border-gold-soft pl-3.5 text-[13.5px] leading-relaxed text-ink">{n.text}</p>
                    </article>
                  ))
                )}
              </div>
            </section>
          </div>

          {/* Right: upcoming + reminders */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <section className="card overflow-hidden" aria-label={t('progress_upcoming')}>
              <header className="flex items-center gap-2.5 border-b border-line-soft px-5 py-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
                  <CalendarClock size={17} />
                </span>
                <h2 className="font-display text-[17px] font-semibold text-ink">{t('progress_upcoming')}</h2>
              </header>

              <div className="px-5 py-4">
                {!nextSession ? (
                  <div className="py-3 text-center">
                    <p className="font-display text-[14.5px] font-semibold text-ink">{t('progress_no_upcoming')}</p>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">{t('progress_no_upcoming_body')}</p>
                    <Link href="/specialists" className="btn btn-primary btn-sm mt-3">
                      {t('nav_specialists')}
                    </Link>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-start gap-3">
                      <Avatar name={nextSession.counselor.name} src={nextSession.counselor.avatar} size={46} lowData={lowData} />
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[15.5px] font-semibold leading-tight text-ink">{nextSession.counselor.name}</p>
                        <p className="mt-0.5 text-[12px] text-mute">{catName(nextSession.categoryId)}</p>
                      </div>
                      <span className="pill pill-green">
                        <span className="inline-block h-1.5 w-1.5 rounded-full bg-green" />
                        {t('progress_confirmed')}
                      </span>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl bg-low px-3.5 py-3">
                      <div>
                        <p className="font-display text-[18px] font-semibold leading-tight text-ink">{slotLabel(nextSession.slot, lang, t)}</p>
                        <p className="mt-0.5 text-[12px] text-mute">
                          {nextSession.durationMin} min · #{nextSession.code}
                        </p>
                      </div>
                      <span className={cn('pill', nextSession.channel === 'video' && !lowData ? 'pill-gold' : 'pill-gray')}>
                        {nextSession.channel === 'video' && !lowData ? <Video size={12} /> : <MessageSquare size={12} />}
                        {nextSession.channel === 'video' && !lowData ? t('kind_video') : t('kind_chat')}
                      </span>
                    </div>

                    {nextSession.channel === 'video' && lowData ? (
                      <p className="mt-2 text-[12px] leading-relaxed text-gold-ink">{t('room_low_data')}</p>
                    ) : null}

                    {nextSession.summaryShared && nextSession.summaryCode ? (
                      <p className="mt-2.5 text-[12px] text-ink-soft">
                        Case summary <span className="font-mono font-semibold">#{nextSession.summaryCode}</span> shared
                      </p>
                    ) : null}

                    <div className="mt-4 flex flex-col gap-2">
                      <Link href={`/room/${nextSession.id}`} className="btn btn-primary w-full" data-testid="join-session">
                        {nextSession.channel === 'video' && !lowData ? <Video size={15} /> : <MessageSquare size={15} />}
                        {nextSession.channel === 'video' && !lowData ? t('progress_join_video') : t('progress_open_chat')}
                      </Link>
                      <button type="button" className="btn btn-outline w-full" onClick={() => openReschedule(nextSession)} data-testid="reschedule">
                        <RefreshCw size={14} />
                        {t('progress_reschedule')}
                      </button>
                    </div>
                  </div>
                )}

                {upcoming.length > 1 ? (
                  <ul className="mt-4 space-y-2 border-t border-line-soft pt-3">
                    {upcoming.slice(1).map((b) => (
                      <li key={b.id} className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="min-w-0 truncate text-ink-soft">
                          <span className="font-semibold text-ink">{b.counselor.name}</span> · {slotLabel(b.slot, lang, t)}
                        </span>
                        <Link href={`/room/${b.id}`} className="link shrink-0 text-[12px]">
                          {t('progress_join_video').split(' ')[0]}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </section>

            {/* Reminders */}
            <section className="card px-5 py-4" aria-label={t('progress_reminders_title')}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', data.remindersEnabled ? 'bg-gold-bg text-gold-ink' : 'bg-mid text-ink-soft')}>
                    {data.remindersEnabled ? <Bell size={16} /> : <BellOff size={16} />}
                  </span>
                  <div>
                    <h3 className="font-display text-[15px] font-semibold leading-tight text-ink">{t('progress_reminders_title')}</h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-soft">{t('progress_reminders_body')}</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={data.remindersEnabled}
                  aria-label={t('progress_reminders_title')}
                  onClick={() => void toggleReminders()}
                  disabled={remindersBusy}
                  className={cn(
                    'relative mt-1 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
                    data.remindersEnabled ? 'bg-night' : 'bg-highest',
                  )}
                >
                  <span className={cn('inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm transition-transform', data.remindersEnabled ? 'translate-x-[22px]' : 'translate-x-[2px]')}>
                    {remindersBusy ? <Spinner size={11} /> : null}
                  </span>
                </button>
              </div>
              <p className={cn('mt-3 text-[12px] font-semibold', data.remindersEnabled ? 'text-green' : 'text-mute')}>
                {data.remindersEnabled ? t('progress_reminders_on') : t('progress_reminders_off')}
              </p>
            </section>
          </aside>
        </div>
      ) : null}

      {/* Add goal modal */}
      <Modal open={goalModal} onClose={() => setGoalModal(false)} title={t('goal_modal_title')} dismissable={!goalBusy}>
        <form onSubmit={createGoal} className="space-y-4" noValidate>
          {goalError ? <Alert tone="error">{goalError}</Alert> : null}
          <div>
            <label className="field-label" htmlFor="goal-title">
              {t('goal_title_label')}
            </label>
            <input id="goal-title" className="input" value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder={t('goal_title_ph')} maxLength={120} required />
          </div>
          <div>
            <label className="field-label" htmlFor="goal-cat">
              {t('goal_category_label')}
            </label>
            <select id="goal-cat" className="input" value={goalCategoryId} onChange={(e) => setGoalCategoryId(e.target.value)}>
              {(cats.length ? cats : []).map((c) => (
                <option key={c.id} value={c.id}>
                  {lang === 'fr' ? c.nameFr : lang === 'pidgin' ? c.namePidgin : c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="goal-steps">
              {t('goal_steps_label')}
            </label>
            <textarea id="goal-steps" className="input min-h-[110px]" value={goalSteps} onChange={(e) => setGoalSteps(e.target.value)} placeholder={t('goal_steps_ph')} />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-outline" onClick={() => setGoalModal(false)} disabled={goalBusy}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={goalBusy} data-testid="create-goal">
              {goalBusy ? <Spinner /> : <Plus size={15} />}
              {t('goal_create')}
            </button>
          </div>
        </form>
      </Modal>

      {/* Reschedule modal */}
      <Modal
        open={Boolean(rescheduleTarget)}
        onClose={() => setRescheduleTarget(null)}
        title={t('progress_reschedule_title')}
        subtitle={rescheduleTarget ? t('progress_reschedule_body', { name: rescheduleTarget.counselor.name }) : undefined}
        dismissable={!rescheduleBusy}
      >
        {rescheduleTarget ? (
          <div className="space-y-4">
            {rescheduleError ? <Alert tone="error">{rescheduleError}</Alert> : null}
            {!targetProfile || !targetProfile.slots.length ? (
              <Alert tone="info">{t('reschedule_no_slots')}</Alert>
            ) : (
              <>
                <div className="rounded-xl bg-low px-3.5 py-2.5 text-[12.5px] text-ink-soft">
                  {t('booking_line')} · <span className="font-semibold text-ink">${rescheduleTarget.price}.00</span>
                </div>
                <div>
                  <p className="field-label">{t('booking_slot')}</p>
                  <div className="flex flex-wrap gap-2">
                    {targetProfile.slots.map((slot, idx) => (
                      <button
                        key={`${slot.day}-${slot.time}`}
                        type="button"
                        className={cn('chip', idx === rescheduleIdx && 'chip-active')}
                        onClick={() => setRescheduleIdx(idx)}
                        aria-pressed={idx === rescheduleIdx}
                      >
                        {slotLabel(slotToIso(slot.day, slot.time), lang, t)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button type="button" className="btn btn-outline" onClick={() => setRescheduleTarget(null)} disabled={rescheduleBusy}>
                    {t('cancel')}
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => void confirmReschedule()} disabled={rescheduleBusy} data-testid="confirm-reschedule">
                    {rescheduleBusy ? <Spinner /> : <RefreshCw size={15} />}
                    {t('reschedule_confirm')}
                  </button>
                </div>
              </>
            )}
          </div>
        ) : null}
      </Modal>

      <Toast toast={toast} />
    </div>
  );
}
