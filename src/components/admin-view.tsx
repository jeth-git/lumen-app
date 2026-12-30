'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Flag,
  KeyRound,
  LayoutGrid,
  Plus,
  ShieldCheck,
  UsersRound,
  X,
  XCircle,
} from 'lucide-react';
import type { Category, Gender, Lang, Payment, PublicCounselor, Report, Role } from '@/lib/types';
import { ApiError, api, errorMessage } from './api-client';
import { tEn } from './i18n';
import { Alert, Avatar, Modal, SectionHeader, Spinner, Toast, cn, useToast } from './ui';

type AdminTab = 'verification' | 'categories' | 'payments';

type ReviewedCounselor = PublicCounselor & { email: string };

type AdminCategory = Category & { counselorCount: number; circleCount: number };

type AdminCircle = {
  id: string;
  categoryId: string;
  name: string;
  moderator: string;
  languages: string;
  activeBase: number;
  active: boolean;
  createdAt: string;
  categoryName: string;
  activeCount: number;
  messageCount: number;
};

type AdminPayment = Payment & { userName: string; userEmail: string; role: Role };

type AdminReport = Report & { circleName: string; author: string; text: string; removed: boolean; reporter: string };

type Stats = {
  pendingCount: number;
  verifiedCount: number;
  rejectedCount: number;
  monthlyRevenue: number;
  sessionRevenue: number;
  aiVideoRevenue: number;
  totalSessions: number;
  openReports: number;
};

type Overview = {
  stats: Stats;
  queue: ReviewedCounselor[];
  recentReviewed: ReviewedCounselor[];
  categories: AdminCategory[];
  circles: AdminCircle[];
  payments: AdminPayment[];
  reports: AdminReport[];
};

type ToastFn = (message: string, tone?: 'success' | 'error' | 'info') => void;

const t = tEn;

const money = (n: number) => `$${Number.isInteger(n) ? n.toFixed(0) : n.toFixed(2)}`;

const fmtDate = (iso: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(iso));

const fmtDateTime = (iso: string) => {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' }).format(d);
  return `${date}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

const langText = (langs: Lang[]) => langs.map((l) => (l === 'en' ? 'English' : l === 'fr' ? 'French' : 'Pidgin')).join(' · ');

const genderText = (g: Gender) => (g === 'female' ? 'Female' : g === 'male' ? 'Male' : 'Prefer not to say');

const roleText: Record<Role, string> = { client: 'Client', counselor: 'Counselor', admin: 'Admin' };

function ProfileStatusPill({ status }: { status: PublicCounselor['status'] }) {
  if (status === 'verified')
    return (
      <span className="pill pill-green">
        <Check size={12} />
        {t('ap_status_verified')}
      </span>
    );
  if (status === 'rejected')
    return (
      <span className="pill pill-red">
        <X size={12} />
        {t('ap_status_rejected')}
      </span>
    );
  return (
    <span className="pill pill-gold">
      <Clock size={12} />
      {t('ap_status_pending')}
    </span>
  );
}

function StatCard({ icon, label, value, sub, tone = 'gray' }: { icon: React.ReactNode; label: string; value: string; sub?: React.ReactNode; tone?: 'gray' | 'gold' | 'green' }) {
  const iconTone = tone === 'gold' ? 'bg-gold-bg text-gold-ink' : tone === 'green' ? 'bg-green-bg text-green-ink' : 'bg-mid text-ink-soft';
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-mute">{label}</p>
          <p className="mt-2 font-display text-[34px] font-semibold leading-none tracking-tight text-ink">{value}</p>
        </div>
        <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', iconTone)}>{icon}</span>
      </div>
      {sub ? <div className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">{sub}</div> : null}
    </div>
  );
}

export function AdminView({ tab }: { tab: AdminTab }) {
  const router = useRouter();
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toast, showToast } = useToast();

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setError('');
      try {
        const res = await api<Overview>('admin/overview');
        setData(res);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          router.push('/signin');
          return;
        }
        setError(errorMessage(err));
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="card flex items-center justify-center gap-2 px-5 py-16 text-[13px] text-mute">
        <Spinner />
        {t('ap_loading')}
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

  return (
    <>
      {tab === 'verification' ? <VerificationTab data={data} reload={() => load(true)} showToast={showToast} /> : null}
      {tab === 'categories' ? <CategoriesTab data={data} reload={() => load(true)} showToast={showToast} /> : null}
      {tab === 'payments' ? <PaymentsTab data={data} reload={() => load(true)} showToast={showToast} /> : null}
      <Toast toast={toast} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Verification tab
// ---------------------------------------------------------------------------

function VerificationTab({ data, reload, showToast }: { data: Overview; reload: () => Promise<void>; showToast: ToastFn }) {
  const { stats, queue, recentReviewed, categories } = data;
  const [busyId, setBusyId] = useState('');
  const [fileApp, setFileApp] = useState<ReviewedCounselor | null>(null);
  const [declineApp, setDeclineApp] = useState<ReviewedCounselor | null>(null);
  const [declineReason, setDeclineReason] = useState('');

  const catLabel = (id: string) => categories.find((c) => c.id === id)?.name || id;

  const decide = async (app: ReviewedCounselor, decision: 'approve' | 'decline', reason?: string) => {
    if (busyId) return;
    setBusyId(app.userId);
    try {
      await api(`admin/counselors/${app.userId}/decision`, { method: 'POST', body: { decision, reason: reason || '' } });
      showToast(
        decision === 'approve' ? t('ap_approved_toast', { name: app.name }) : t('ap_declined_toast', { name: app.name }),
        decision === 'approve' ? 'success' : 'info',
      );
      setDeclineApp(null);
      setDeclineReason('');
      setFileApp(null);
      await reload();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader title={t('ap_nav_verification')} subtitle={t('ap_queue_sub')} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={<Clock size={18} />}
          tone="gold"
          label={t('ap_stat_pending')}
          value={String(stats.pendingCount)}
          sub={
            <span className="flex items-center gap-1.5">
              <FileText size={13} className="text-gold-ink" />
              {t('ap_stat_pending_sub')}
            </span>
          }
        />
        <StatCard
          icon={<BadgeCheck size={18} />}
          tone="green"
          label={t('ap_stat_verified')}
          value={String(stats.verifiedCount)}
          sub={t('ap_stat_verified_sub', { n: categories.length })}
        />
        <StatCard
          icon={<CreditCard size={18} />}
          label={t('ap_stat_revenue')}
          value={money(stats.monthlyRevenue)}
          sub={
            <>
              {t('ap_stat_revenue_sub')}
              <span className="mt-1 block text-[12px] text-mute">
                {t('ap_rev_sessions')}: <span className="font-semibold text-ink-soft">{money(stats.sessionRevenue)}</span> · {t('ap_rev_ai')}:{' '}
                <span className="font-semibold text-ink-soft">{money(stats.aiVideoRevenue)}</span>
              </span>
            </>
          }
        />
      </div>

      {/* Queue */}
      <section className="card overflow-hidden" aria-label={t('ap_queue_title')}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-5 py-4">
          <div>
            <h2 className="font-display text-[17px] font-semibold text-ink">{t('ap_queue_title')}</h2>
            <p className="mt-0.5 text-[12.5px] text-mute">{t('ap_queue_sub')}</p>
          </div>
          <span className={cn('pill', queue.length ? 'pill-gold' : 'pill-gray')}>{queue.length}</span>
        </header>

        {queue.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-bg text-green">
              <CheckCircle2 size={22} />
            </span>
            <p className="mt-3 font-display text-[16px] font-semibold text-ink">{t('ap_queue_empty')}</p>
            <p className="mt-1 text-[13px] text-ink-soft">{t('ap_queue_empty_sub')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b border-line-soft bg-low/70">
                  <th className="table-head px-5 py-3">{t('ap_col_applicant')}</th>
                  <th className="table-head px-4 py-3">{t('ap_col_category')}</th>
                  <th className="table-head px-4 py-3">{t('ap_col_proof')}</th>
                  <th className="table-head px-4 py-3">{t('ap_col_status')}</th>
                  <th className="table-head px-5 py-3 text-right">{t('ap_col_decision')}</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((app) => (
                  <tr key={app.userId} className="border-b border-line-soft align-top last:border-b-0 hover:bg-low/40" data-testid={`queue-row-${app.userId}`}>
                    <td className="px-5 py-4">
                      <div className="flex items-start gap-2.5">
                        <Avatar name={app.name} src={app.avatar} size={38} />
                        <div className="min-w-0">
                          <p className="font-display text-[14.5px] font-semibold text-ink">{app.name}</p>
                          <p className="text-[12px] text-mute">{app.email}</p>
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-green-bg px-2 py-0.5 text-[11px] font-semibold text-green-ink">
                            <KeyRound size={11} />
                            2FA · {t('ap_file_enabled')}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {app.categories.map((c) => (
                          <span key={c} className="pill pill-gold">
                            {catLabel(c)}
                          </span>
                        ))}
                      </div>
                      <p className="mt-2 text-[12.5px] text-ink-soft">
                        {app.years} yrs · {money(app.price)} / 45 min
                      </p>
                      <p className="text-[12px] text-mute">{langText(app.languages)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <ul className="space-y-1">
                        {app.documents.slice(0, 2).map((d) => (
                          <li key={d.id} className="flex items-center gap-1.5 text-[12.5px] text-ink-soft">
                            <FileText size={13} className="shrink-0 text-gold" />
                            <span className="max-w-[170px] truncate">{d.name}</span>
                          </li>
                        ))}
                        {app.documents.length > 2 ? <li className="text-[12px] text-mute">+{app.documents.length - 2} more</li> : null}
                        {app.documents.length === 0 ? <li className="text-[12.5px] font-medium text-red-ink">No proof uploaded</li> : null}
                      </ul>
                      <button type="button" className="link mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-semibold" onClick={() => setFileApp(app)}>
                        {t('ap_view')}
                      </button>
                      <p className="mt-1 text-[11.5px] text-mute">Submitted {fmtDate(app.submittedAt)}</p>
                    </td>
                    <td className="px-4 py-4">
                      <ProfileStatusPill status={app.status} />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          className="btn btn-green btn-sm"
                          onClick={() => void decide(app, 'approve')}
                          disabled={busyId === app.userId}
                          data-testid={`approve-${app.userId}`}
                        >
                          {busyId === app.userId ? <Spinner size={14} /> : <Check size={14} />}
                          {t('ap_approve')}
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setDeclineReason('');
                            setDeclineApp(app);
                          }}
                          disabled={busyId === app.userId}
                          data-testid={`decline-${app.userId}`}
                        >
                          <X size={14} />
                          {t('ap_decline')}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent decisions */}
      {recentReviewed.length > 0 ? (
        <section className="card overflow-hidden" aria-label={t('ap_recent_title')}>
          <header className="border-b border-line-soft px-5 py-4">
            <h2 className="font-display text-[17px] font-semibold text-ink">{t('ap_recent_title')}</h2>
          </header>
          <ul className="divide-y divide-line-soft">
            {recentReviewed.map((app) => (
              <li key={app.userId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={app.name} src={app.avatar} size={34} />
                  <div className="min-w-0">
                    <p className="truncate font-display text-[14px] font-semibold text-ink">{app.name}</p>
                    <p className="truncate text-[12px] text-mute">
                      {app.categories.map(catLabel).join(' · ')}
                      {app.reviewedAt ? ` · ${fmtDate(app.reviewedAt)}` : ''}
                    </p>
                    {app.status === 'rejected' && app.rejectionReason ? (
                      <p className="mt-0.5 truncate text-[12px] text-red-ink">“{app.rejectionReason}”</p>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <ProfileStatusPill status={app.status} />
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFileApp(app)}>
                    {t('ap_view')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Application file modal */}
      <Modal open={Boolean(fileApp)} onClose={() => setFileApp(null)} title={fileApp ? fileApp.name : t('ap_file_title')} subtitle={t('ap_file_title')} maxWidth="max-w-lg">
        {fileApp ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-line-soft bg-low/70 p-4">
              <Avatar name={fileApp.name} src={fileApp.avatar} size={48} />
              <div className="min-w-0">
                <p className="font-display text-[16px] font-semibold text-ink">{fileApp.name}</p>
                <p className="text-[12.5px] text-mute">{fileApp.email}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {fileApp.categories.map((c) => (
                    <span key={c} className="pill pill-gold">
                      {catLabel(c)}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-line-soft px-3.5 py-2.5">
                <dt className="eyebrow">{t('ap_file_2fa').toUpperCase()}</dt>
                <dd className="mt-1 flex items-center gap-1.5 text-[13.5px] font-semibold text-green-ink">
                  <ShieldCheck size={15} />
                  {t('ap_file_enabled')}
                </dd>
              </div>
              <div className="rounded-lg border border-line-soft px-3.5 py-2.5">
                <dt className="eyebrow">{t('ap_file_years').toUpperCase()}</dt>
                <dd className="mt-1 text-[13.5px] font-semibold text-ink">{fileApp.years} years</dd>
              </div>
              <div className="rounded-lg border border-line-soft px-3.5 py-2.5">
                <dt className="eyebrow">{t('ap_file_price').toUpperCase()}</dt>
                <dd className="mt-1 text-[13.5px] font-semibold text-ink">{money(fileApp.price)} / 45 min</dd>
              </div>
              <div className="rounded-lg border border-line-soft px-3.5 py-2.5">
                <dt className="eyebrow">{t('ap_file_langs').toUpperCase()}</dt>
                <dd className="mt-1 text-[13.5px] font-semibold text-ink">{langText(fileApp.languages)}</dd>
              </div>
            </dl>

            <div>
              <p className="eyebrow">{t('ap_file_bio').toUpperCase()}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{fileApp.bio || 'No bio provided.'}</p>
              <p className="mt-1 text-[12px] text-mute">
                Gender: {genderText(fileApp.gender)} · Submitted {fmtDate(fileApp.submittedAt)}
              </p>
            </div>

            <div>
              <p className="eyebrow">{t('ap_file_docs').toUpperCase()}</p>
              {fileApp.documents.length === 0 ? (
                <p className="mt-1.5 rounded-lg border border-dashed border-line bg-low/60 px-3.5 py-3 text-[12.5px] text-ink-soft">No documents were attached.</p>
              ) : (
                <ul className="mt-1.5 space-y-2">
                  {fileApp.documents.map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-2 rounded-lg border border-line-soft bg-low/60 px-3 py-2.5">
                      <span className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-ink">
                        <FileText size={15} className="shrink-0 text-gold" />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="text-[11.5px] text-mute">{(d.size / 1024).toFixed(0)} KB</span>
                        <span className={cn('pill !py-0.5 !text-[10.5px]', d.type === 'cv' ? 'pill-gray' : 'pill-gold')}>{d.type === 'cv' ? 'CV' : 'Licence'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {fileApp.rejectionReason ? (
              <Alert tone="warning">
                <span className="font-semibold">Decline reason:</span> {fileApp.rejectionReason}
              </Alert>
            ) : null}

            {fileApp.status === 'pending' ? (
              <div className="flex flex-col-reverse gap-2 border-t border-line-soft pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    setDeclineReason('');
                    setDeclineApp(fileApp);
                    setFileApp(null);
                  }}
                  disabled={busyId === fileApp.userId}
                >
                  <X size={15} />
                  {t('ap_decline')}
                </button>
                <button type="button" className="btn btn-green" onClick={() => void decide(fileApp, 'approve')} disabled={busyId === fileApp.userId}>
                  {busyId === fileApp.userId ? <Spinner /> : <Check size={15} />}
                  {t('ap_approve')}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Decline modal */}
      <Modal
        open={Boolean(declineApp)}
        onClose={() => {
          if (!busyId) setDeclineApp(null);
        }}
        title={t('ap_decline_title')}
        subtitle={declineApp ? t('ap_decline_body', { name: declineApp.name }) : undefined}
        dismissable={!busyId}
      >
        {declineApp ? (
          <div className="space-y-4">
            <div>
              <label className="field-label" htmlFor="decline-reason">
                {t('ap_decline_reason')}
              </label>
              <textarea
                id="decline-reason"
                className="input min-h-[90px]"
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder={t('ap_decline_reason_ph')}
                maxLength={240}
                data-testid="decline-reason"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" className="btn btn-outline" onClick={() => setDeclineApp(null)} disabled={Boolean(busyId)}>
                {t('cancel')}
              </button>
              <button
                type="button"
                className="btn btn-danger-solid"
                onClick={() => void decide(declineApp, 'decline', declineReason)}
                disabled={Boolean(busyId)}
                data-testid="confirm-decline"
              >
                {busyId ? <Spinner /> : <X size={15} />}
                {t('ap_decline_confirm')}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Categories & circles tab
// ---------------------------------------------------------------------------

function CategoriesTab({ data, reload, showToast }: { data: Overview; reload: () => Promise<void>; showToast: ToastFn }) {
  const { categories, circles } = data;
  const [catName, setCatName] = useState('');
  const [catSubs, setCatSubs] = useState('');
  const [catBusy, setCatBusy] = useState(false);
  const [catMsg, setCatMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [cirName, setCirName] = useState('');
  const [cirCategory, setCirCategory] = useState(categories[0]?.id || '');
  const [cirMod, setCirMod] = useState('');
  const [cirLangs, setCirLangs] = useState('EN / FR');
  const [cirBusy, setCirBusy] = useState(false);
  const [cirMsg, setCirMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const [toggleBusy, setToggleBusy] = useState('');

  // Keep the circle category select valid if categories change.
  useEffect(() => {
    if (!categories.some((c) => c.id === cirCategory)) setCirCategory(categories[0]?.id || '');
  }, [categories, cirCategory]);

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (catBusy) return;
    const name = catName.trim();
    if (name.length < 2) {
      setCatMsg({ tone: 'error', text: 'Enter a category name.' });
      return;
    }
    setCatBusy(true);
    setCatMsg(null);
    try {
      const subareas = catSubs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await api('admin/categories', { method: 'POST', body: { name, subareas } });
      setCatName('');
      setCatSubs('');
      setCatMsg({ tone: 'success', text: t('ap_cat_added') });
      showToast(t('ap_cat_added'));
      await reload();
    } catch (err) {
      setCatMsg({ tone: 'error', text: errorMessage(err) });
    } finally {
      setCatBusy(false);
    }
  };

  const addCircle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cirBusy) return;
    if (cirName.trim().length < 4) {
      setCirMsg({ tone: 'error', text: 'Enter a circle name (at least 4 characters).' });
      return;
    }
    if (!cirCategory) {
      setCirMsg({ tone: 'error', text: 'Choose a category.' });
      return;
    }
    setCirBusy(true);
    setCirMsg(null);
    try {
      await api('admin/circles', {
        method: 'POST',
        body: { name: cirName.trim(), categoryId: cirCategory, moderator: cirMod.trim(), languages: cirLangs.trim() || 'EN / FR' },
      });
      setCirName('');
      setCirMod('');
      setCirMsg({ tone: 'success', text: t('ap_circle_added') });
      showToast(t('ap_circle_added'));
      await reload();
    } catch (err) {
      setCirMsg({ tone: 'error', text: errorMessage(err) });
    } finally {
      setCirBusy(false);
    }
  };

  const toggleCircle = async (c: AdminCircle) => {
    if (toggleBusy) return;
    setToggleBusy(c.id);
    try {
      await api(`admin/circles/${c.id}`, { method: 'PATCH', body: { active: !c.active } });
      showToast(c.active ? `“${c.name}” paused and hidden from clients.` : `“${c.name}” reopened for members.`, 'info');
      await reload();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setToggleBusy('');
    }
  };

  return (
    <div className="space-y-5">
      <SectionHeader title={t('ap_nav_categories')} subtitle={t('ap_cat_sub')} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          {/* Categories */}
          <section className="card overflow-hidden" aria-label={t('ap_cat_title')}>
            <header className="flex items-center justify-between gap-2 border-b border-line-soft px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-bg text-gold-ink">
                  <LayoutGrid size={16} />
                </span>
                <h2 className="font-display text-[17px] font-semibold text-ink">{t('ap_cat_title')}</h2>
              </div>
              <span className="pill pill-gray">{categories.length}</span>
            </header>
            <ul className="divide-y divide-line-soft">
              {categories.map((cat) => (
                <li key={cat.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5" data-testid={`admin-category-${cat.id}`}>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[14.5px] font-semibold text-ink">{cat.name}</p>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-mute">{cat.subareas.length ? cat.subareas.join(' · ') : 'No sub-areas listed yet.'}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <span className="pill pill-green">{t('ap_cat_specialists', { n: cat.counselorCount })}</span>
                    <span className="pill pill-outline">{t('ap_cat_circles', { n: cat.circleCount })}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Circles */}
          <section className="card overflow-hidden" aria-label={t('ap_circles_title')}>
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mid text-ink-soft">
                  <UsersRound size={16} />
                </span>
                <div>
                  <h2 className="font-display text-[17px] font-semibold text-ink">{t('ap_circles_title')}</h2>
                  <p className="mt-0.5 text-[12.5px] text-mute">{t('ap_circles_sub')}</p>
                </div>
              </div>
              <span className="pill pill-gray">{circles.length}</span>
            </header>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-line-soft bg-low/70">
                    <th className="table-head px-5 py-3">Circle</th>
                    <th className="table-head px-4 py-3">{t('ap_circle_category')}</th>
                    <th className="table-head px-4 py-3">Moderator</th>
                    <th className="table-head px-4 py-3">Members</th>
                    <th className="table-head px-4 py-3">Status</th>
                    <th className="table-head px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {circles.map((c) => (
                    <tr key={c.id} className="border-b border-line-soft align-middle last:border-b-0 hover:bg-low/40" data-testid={`admin-circle-${c.id}`}>
                      <td className="px-5 py-3.5">
                        <p className="font-display text-[14px] font-semibold text-ink">{c.name}</p>
                        <p className="text-[12px] text-mute">{c.languages}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="pill pill-gold">{c.categoryName}</span>
                      </td>
                      <td className="px-4 py-3.5 text-[13px] font-medium text-ink-soft">{c.moderator}</td>
                      <td className="px-4 py-3.5">
                        <p className="text-[13px] font-medium text-ink-soft">{t('ap_circle_active_members', { n: c.activeCount })}</p>
                        <p className="text-[12px] text-mute">{c.messageCount} messages</p>
                      </td>
                      <td className="px-4 py-3.5">
                        {c.active ? (
                          <span className="pill pill-green">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-green" />
                            {t('ap_circle_open')}
                          </span>
                        ) : (
                          <span className="pill pill-gray">{t('ap_circle_paused')}</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          className={cn('btn btn-sm', c.active ? 'btn-outline' : 'btn-green')}
                          onClick={() => void toggleCircle(c)}
                          disabled={toggleBusy === c.id}
                          data-testid={`toggle-circle-${c.id}`}
                        >
                          {toggleBusy === c.id ? <Spinner size={14} /> : c.active ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                          {c.active ? t('ap_circle_toggle_off') : t('ap_circle_toggle_on')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Forms */}
        <aside className="space-y-5">
          <form onSubmit={addCategory} className="card overflow-hidden" noValidate>
            <header className="border-b border-line-soft px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-[16px] font-semibold text-ink">
                <Plus size={16} className="text-gold-ink" />
                {t('ap_cat_add_title')}
              </h2>
            </header>
            <div className="space-y-3.5 px-5 py-4">
              {catMsg ? <Alert tone={catMsg.tone}>{catMsg.text}</Alert> : null}
              <div>
                <label className="field-label" htmlFor="new-cat-name">
                  {t('ap_cat_name')}
                </label>
                <input
                  id="new-cat-name"
                  className="input"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Career & Transitions"
                  maxLength={50}
                  data-testid="new-category-name"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="new-cat-subs">
                  {t('ap_cat_subareas')}
                </label>
                <input
                  id="new-cat-subs"
                  className="input"
                  value={catSubs}
                  onChange={(e) => setCatSubs(e.target.value)}
                  placeholder="Career change, Interview anxiety, Retirement"
                  data-testid="new-category-subareas"
                />
                <p className="field-hint">Separate sub-areas with commas.</p>
              </div>
              <button type="submit" className="btn btn-primary w-full" disabled={catBusy} data-testid="add-category">
                {catBusy ? <Spinner /> : <Plus size={15} />}
                {t('ap_cat_add')}
              </button>
            </div>
          </form>

          <form onSubmit={addCircle} className="card overflow-hidden" noValidate>
            <header className="border-b border-line-soft px-5 py-4">
              <h2 className="flex items-center gap-2 font-display text-[16px] font-semibold text-ink">
                <Plus size={16} className="text-gold-ink" />
                {t('ap_circles_add_title')}
              </h2>
            </header>
            <div className="space-y-3.5 px-5 py-4">
              {cirMsg ? <Alert tone={cirMsg.tone}>{cirMsg.text}</Alert> : null}
              <div>
                <label className="field-label" htmlFor="new-circle-name">
                  {t('ap_circle_name')}
                </label>
                <input
                  id="new-circle-name"
                  className="input"
                  value={cirName}
                  onChange={(e) => setCirName(e.target.value)}
                  placeholder="e.g. First-Gen Graduates"
                  maxLength={90}
                  data-testid="new-circle-name"
                />
              </div>
              <div>
                <label className="field-label" htmlFor="new-circle-cat">
                  {t('ap_circle_category')}
                </label>
                <select id="new-circle-cat" className="input" value={cirCategory} onChange={(e) => setCirCategory(e.target.value)} data-testid="new-circle-category">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label" htmlFor="new-circle-mod">
                    {t('ap_circle_moderator')}
                  </label>
                  <input
                    id="new-circle-mod"
                    className="input"
                    value={cirMod}
                    onChange={(e) => setCirMod(e.target.value)}
                    placeholder="@Moderator_Lumen"
                    maxLength={40}
                    data-testid="new-circle-moderator"
                  />
                </div>
                <div>
                  <label className="field-label" htmlFor="new-circle-langs">
                    {t('ap_circle_langs')}
                  </label>
                  <input id="new-circle-langs" className="input" value={cirLangs} onChange={(e) => setCirLangs(e.target.value)} maxLength={30} />
                </div>
              </div>
              <button type="submit" className="btn btn-primary w-full" disabled={cirBusy} data-testid="add-circle">
                {cirBusy ? <Spinner /> : <Plus size={15} />}
                {t('ap_circle_add')}
              </button>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Payments & safety tab
// ---------------------------------------------------------------------------

function PaymentsTab({ data, reload, showToast }: { data: Overview; reload: () => Promise<void>; showToast: ToastFn }) {
  const { stats, payments, reports } = data;
  const [busyId, setBusyId] = useState('');

  const resolveReport = async (r: AdminReport, action: 'remove' | 'dismiss') => {
    if (busyId) return;
    setBusyId(r.id);
    try {
      await api(`admin/reports/${r.id}`, { method: 'PATCH', body: { action } });
      showToast(action === 'remove' ? 'Message removed from the circle.' : 'Report dismissed — message stays visible.', 'info');
      await reload();
    } catch (err) {
      showToast(errorMessage(err), 'error');
    } finally {
      setBusyId('');
    }
  };

  const openReports = reports.filter((r) => r.status === 'open').length;

  return (
    <div className="space-y-5">
      <SectionHeader title={t('ap_pay_title')} subtitle={t('ap_pay_sub')} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<CreditCard size={18} />} tone="green" label={t('ap_rev_total')} value={money(stats.monthlyRevenue)} sub={t('ap_rev_sessions_count', { n: stats.totalSessions })} />
        <StatCard icon={<UsersRound size={18} />} label={t('ap_rev_sessions')} value={money(stats.sessionRevenue)} sub="45-minute specialist sessions" />
        <StatCard icon={<BadgeCheck size={18} />} tone="gold" label={t('ap_rev_ai')} value={money(stats.aiVideoRevenue)} sub="One-time AI video unlocks" />
      </div>

      {/* Payments table */}
      <section className="card overflow-hidden" aria-label={t('ap_pay_title')}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-line-soft bg-low/70">
                <th className="table-head px-5 py-3">{t('ap_col_date')}</th>
                <th className="table-head px-4 py-3">{t('ap_col_user')}</th>
                <th className="table-head px-4 py-3">{t('ap_col_desc')}</th>
                <th className="table-head px-4 py-3">{t('ap_col_type')}</th>
                <th className="table-head px-5 py-3 text-right">{t('ap_col_amount')}</th>
              </tr>
            </thead>
            {payments.length === 0 ? (
              <tbody>
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-[13px] text-ink-soft">
                    {t('ap_no_payments')}
                  </td>
                </tr>
              </tbody>
            ) : (
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-line-soft last:border-b-0 hover:bg-low/40" data-testid={`payment-row-${p.id}`}>
                    <td className="whitespace-nowrap px-5 py-3.5 text-[12.5px] text-mute">{fmtDateTime(p.createdAt)}</td>
                    <td className="px-4 py-3.5">
                      <p className="text-[13.5px] font-semibold text-ink">{p.userName}</p>
                      <p className="text-[12px] text-mute">
                        {p.userEmail} · {roleText[p.role] || p.role}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[13px] text-ink-soft">{p.description}</td>
                    <td className="px-4 py-3.5">
                      <span className={cn('pill', p.type === 'ai_video' ? 'pill-gold' : 'pill-green')}>
                        {p.type === 'ai_video' ? t('ap_type_ai') : t('ap_type_session')}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-display text-[15px] font-semibold text-ink">{money(p.amount)}</td>
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </section>

      {/* Safety & moderation */}
      <section className="card overflow-hidden" aria-label={t('ap_safety_title')}>
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line-soft px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className={cn('flex h-9 w-9 items-center justify-center rounded-full', openReports ? 'bg-red-bg text-red' : 'bg-mid text-ink-soft')}>
              <Flag size={16} />
            </span>
            <div>
              <h2 className="font-display text-[17px] font-semibold text-ink">{t('ap_safety_title')}</h2>
              <p className="mt-0.5 text-[12.5px] text-mute">{t('ap_safety_sub')}</p>
            </div>
          </div>
          {openReports > 0 ? <span className="pill pill-red">{openReports} open</span> : <span className="pill pill-green">All clear</span>}
        </header>

        {reports.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-ink-soft">{t('ap_reports_empty')}</div>
        ) : (
          <ul className="divide-y divide-line-soft">
            {reports.map((r) => (
              <li key={r.id} className="px-5 py-4" data-testid={`report-${r.id}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="pill pill-gold">{r.circleName}</span>
                      {r.removed ? (
                        <span className="pill pill-gray">
                          <X size={11} />
                          {t('ap_report_removed_tag')}
                        </span>
                      ) : null}
                      {r.status === 'open' ? (
                        <span className="pill pill-red">{t('ap_report_open')}</span>
                      ) : (
                        <span className="pill pill-green">
                          <Check size={11} />
                          {t('ap_report_resolved')}
                        </span>
                      )}
                      <span className="text-[12px] text-mute">{fmtDateTime(r.createdAt)}</span>
                    </div>
                    <blockquote
                      className={cn(
                        'mt-2.5 rounded-lg border-l-[3px] px-3.5 py-2.5 text-[13.5px] leading-relaxed',
                        r.removed ? 'border-line bg-low text-mute line-through' : 'border-red bg-low/70 text-ink',
                      )}
                    >
                      “{r.text}”
                    </blockquote>
                    <p className="mt-2 text-[12.5px] text-ink-soft">
                      <span className="font-semibold text-ink">{r.author}</span> · {t('ap_report_by', { who: r.reporter })}
                    </p>
                    <p className="mt-0.5 text-[12.5px] text-red-ink">
                      <span className="font-semibold">Reason:</span> {r.reason}
                    </p>
                  </div>

                  {r.status === 'open' ? (
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => void resolveReport(r, 'dismiss')} disabled={busyId === r.id} data-testid={`dismiss-report-${r.id}`}>
                        {t('ap_report_dismiss')}
                      </button>
                      <button type="button" className="btn btn-danger-solid btn-sm" onClick={() => void resolveReport(r, 'remove')} disabled={busyId === r.id} data-testid={`remove-report-${r.id}`}>
                        {busyId === r.id ? <Spinner size={14} /> : <AlertTriangle size={14} />}
                        {t('ap_report_remove')}
                      </button>
                    </div>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
