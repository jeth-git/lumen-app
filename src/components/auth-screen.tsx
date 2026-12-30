'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  HeartHandshake,
  KeyRound,
  Lock,
  MessageSquareHeart,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type { Category, Lang, PublicUser, Role } from '@/lib/types';
import { ApiError, api, errorMessage } from './api-client';
import { translate, type TKey } from './i18n';
import { Alert, Avatar, LogoMark, Modal, Spinner, cn } from './ui';

const DEMO_PASSWORD = 'Lumen123!';

const DEMO_ACCOUNTS: Array<{ role: Role; email: string; labelKey: TKey }> = [
  { role: 'client', email: 'client@lumen.app', labelKey: 'auth_demo_client' },
  { role: 'counselor', email: 'amara@lumen.app', labelKey: 'auth_demo_counselor' },
  { role: 'counselor', email: 'chidi@lumen.app', labelKey: 'auth_demo_pending' },
  { role: 'admin', email: 'admin@lumen.app', labelKey: 'auth_demo_admin' },
];

const ROLE_TABS: Array<{ role: Role; labelKey: TKey; infoKey: TKey; submitKey: TKey; icon: typeof UserRound }> = [
  { role: 'client', labelKey: 'auth_tab_client', infoKey: 'auth_info_client', submitKey: 'auth_signin_client', icon: UserRound },
  { role: 'counselor', labelKey: 'auth_tab_counselor', infoKey: 'auth_info_counselor', submitKey: 'auth_signin_counselor', icon: ShieldCheck },
  { role: 'admin', labelKey: 'auth_tab_admin', infoKey: 'auth_info_admin', submitKey: 'auth_signin_admin', icon: Lock },
];

function destFor(role: Role): string {
  return role === 'counselor' ? '/counselor' : role === 'admin' ? '/admin' : '/guidance';
}

export function AuthScreen({
  initialRole = 'client',
  initialApply = false,
}: {
  initialRole?: Role;
  initialApply?: boolean;
}) {
  const router = useRouter();
  const t = (key: TKey, vars?: Record<string, string | number>) => translate('en', key, vars);

  const [role, setRole] = useState<Role>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<'login' | '2fa'>('login');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState<string | undefined>(undefined);
  const [modal, setModal] = useState<null | 'signup' | 'apply' | 'forgot'>(initialApply ? 'apply' : null);
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api<{ categories: Category[] }>('categories')
      .then((res) => setCategories(res.categories))
      .catch(() => undefined);
  }, []);

  const activeTab = ROLE_TABS.find((r) => r.role === role)!;

  const switchRole = (next: Role) => {
    setRole(next);
    setError('');
    setStep('login');
    setCode('');
    setDemoCode(undefined);
  };

  const finishLogin = (user: PublicUser) => {
    router.replace(destFor(user.role));
    router.refresh();
  };

  const submitLogin = async (loginEmail = email, loginPassword = password, loginRole = role, twoFactorCode = '') => {
    setError('');
    setBusy(true);
    try {
      const res = await api<{ user?: PublicUser; requires2fa?: boolean; demoCode?: string }>('auth/login', {
        method: 'POST',
        body: { email: loginEmail, password: loginPassword, role: loginRole, code: twoFactorCode || undefined },
      });
      if (res.requires2fa) {
        setStep('2fa');
        setDemoCode(res.demoCode);
        setCode('');
        return;
      }
      if (res.user) finishLogin(res.user);
    } catch (err) {
      if (err instanceof ApiError && err.data && err.data.requires2fa) {
        setStep('2fa');
        setDemoCode(typeof err.data.demoCode === 'string' ? err.data.demoCode : undefined);
        setError(err.message);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === '2fa') {
      void submitLogin(email, password, role, code);
    } else {
      void submitLogin();
    }
  };

  const useDemo = (account: { role: Role; email: string }) => {
    setRole(account.role);
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setStep('login');
    setCode('');
    void submitLogin(account.email, DEMO_PASSWORD, account.role, '');
  };

  return (
    <div className="flex min-h-screen flex-col bg-paper lg:flex-row">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-night text-white lg:flex lg:w-[44%] lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        <div
          className="pointer-events-none absolute -left-32 -top-32 h-[420px] w-[420px] rounded-full opacity-60 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(253,193,111,0.34) 0%, rgba(253,193,111,0) 70%)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-40 -right-24 h-[460px] w-[460px] rounded-full opacity-50 blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(211,242,225,0.22) 0%, rgba(211,242,225,0) 70%)' }}
        />
        <div className="relative flex items-center gap-3">
          <LogoMark size={40} />
          <span className="font-display text-2xl font-semibold tracking-[-0.02em]">Lumen</span>
        </div>

        <div className="relative max-w-md">
          <p className="eyebrow !text-gold-soft">AI-POWERED GUIDANCE & COUNSELING</p>
          <h1 className="mt-4 font-display text-[42px] font-semibold leading-[1.08] tracking-[-0.025em] xl:text-[48px]">
            First support that listens.
            <br />
            <span className="text-gold-soft">People who follow through.</span>
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-white/70">
            Lumen walks with you from the first honest conversation to real-world progress — privately, in your language, and on your data budget.
          </p>

          <ul className="mt-9 space-y-4">
            {[
              { icon: Sparkles, title: 'Lumen AI first support', body: 'Talk or type in English, French or Pidgin. Low-data mode keeps it text-only.' },
              { icon: ShieldCheck, title: 'Consent before every share', body: 'An AI-drafted case summary reaches a specialist only after you approve it.' },
              { icon: HeartHandshake, title: 'Verified people, real continuity', body: 'Credential-checked counselors, moderated anonymous circles, and a progress timeline.' },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <li key={f.title} className="flex gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold-soft">
                    <Icon size={17} />
                  </span>
                  <div>
                    <p className="font-display text-[15px] font-semibold text-white">{f.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-white/65">{f.body}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative flex items-center gap-2 text-[12px] text-white/50">
          <MessageSquareHeart size={14} />
          <span>Group 2 · Lumen · 2026</span>
        </div>
      </aside>

      {/* Form panel */}
      <section className="flex flex-1 flex-col items-center px-4 pb-12 pt-6 sm:px-8 lg:justify-center lg:py-12">
        <div className="mb-8 flex w-full max-w-[460px] items-center justify-between lg:hidden">
          <div className="flex items-center gap-2.5">
            <LogoMark size={34} />
            <span className="font-display text-[22px] font-semibold tracking-[-0.02em] text-ink">Lumen</span>
          </div>
          <span className="pill pill-gold">Group 2</span>
        </div>

        <div className="w-full max-w-[460px]">
          <Link
            href="/"
            className="mb-5 inline-flex items-center gap-1.5 rounded-lg text-[12px] font-semibold text-ink-soft transition-colors hover:text-ink"
          >
            <ArrowLeft size={14} />
            Back to home
          </Link>
          <div className="mb-6">
            <h2 className="font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-ink">
              {step === '2fa' ? t('auth_2fa_title') : 'One Lumen. Three doors.'}
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{t('auth_tagline')}</p>
          </div>

          {/* Role tabs */}
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-mid p-1" role="tablist" aria-label="Account type">
            {ROLE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = role === tab.role && step === 'login';
              return (
                <button
                  key={tab.role}
                  type="button"
                  role="tab"
                  aria-selected={role === tab.role}
                  onClick={() => switchRole(tab.role)}
                  className={cn(
                    'flex h-10 items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-all',
                    active ? 'bg-night text-white shadow-sm' : role === tab.role ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:bg-white/60 hover:text-ink',
                  )}
                >
                  <Icon size={15} />
                  {t(tab.labelKey)}
                </button>
              );
            })}
          </div>

          <div className="card mt-4 p-5 sm:p-6">
            {step === 'login' ? (
              <form onSubmit={onSubmit} className="space-y-4" noValidate>
                <div className="flex items-start gap-2.5 rounded-lg bg-low px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-soft">
                  <activeTab.icon size={16} className="mt-0.5 shrink-0 text-gold" />
                  <p>{t(activeTab.infoKey)}</p>
                </div>

                {error ? <Alert tone="error">{error}</Alert> : null}

                <div>
                  <label className="field-label" htmlFor="login-email">
                    {t('auth_email')}
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    className="input"
                    placeholder={t('auth_email_ph')}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="field-label" htmlFor="login-password">
                      {t('auth_password')}
                    </label>
                    <button type="button" className="link mb-1.5 text-[12px]" onClick={() => setModal('forgot')}>
                      {t('auth_forgot')}
                    </button>
                  </div>
                  <input
                    id="login-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    className="input"
                    placeholder={t('auth_password_ph')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-lg w-full" disabled={busy}>
                  {busy ? <Spinner /> : <ArrowRight size={16} />}
                  {busy ? t('auth_signing_in') : t(activeTab.submitKey)}
                </button>

                {role === 'client' ? (
                  <p className="text-center text-[13px] text-ink-soft">
                    New to Lumen?{' '}
                    <button type="button" className="link" onClick={() => setModal('signup')}>
                      {t('auth_create_client')}
                    </button>
                  </p>
                ) : null}
                {role === 'counselor' ? (
                  <p className="text-center text-[13px] text-ink-soft">
                    Want to join Lumen?{' '}
                    <button type="button" className="link" onClick={() => setModal('apply')}>
                      {t('auth_apply_counselor')}
                    </button>
                  </p>
                ) : null}
                {role === 'admin' ? (
                  <p className="text-center text-[12px] text-mute">Administrator accounts are provisioned by Lumen and protected by two-factor authentication.</p>
                ) : null}
              </form>
            ) : (
              <form onSubmit={onSubmit} className="space-y-4" noValidate>
                <div className="flex items-start gap-3 rounded-lg bg-low px-3.5 py-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-night text-gold-soft">
                    <KeyRound size={16} />
                  </span>
                  <p className="text-[12.5px] leading-relaxed text-ink-soft">{t('auth_2fa_body', { email })}</p>
                </div>

                {error ? <Alert tone="error">{error}</Alert> : null}

                <div>
                  <label className="field-label" htmlFor="login-code">
                    {t('auth_2fa_code')}
                  </label>
                  <input
                    id="login-code"
                    name="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    className="input text-center font-mono text-[22px] tracking-[0.45em]"
                    placeholder={t('auth_2fa_code_ph')}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    autoFocus
                    required
                  />
                </div>

                {demoCode ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f0d3a8] bg-gold-bg px-3.5 py-2.5 text-[12.5px] text-gold-ink">
                    <span>{t('auth_2fa_demo', { code: demoCode })}</span>
                    <button type="button" className="btn btn-gold btn-sm" onClick={() => setCode(demoCode)}>
                      {t('auth_2fa_use')}
                    </button>
                  </div>
                ) : null}

                <button type="submit" className="btn btn-primary btn-lg w-full" disabled={busy || code.length !== 6}>
                  {busy ? <Spinner /> : <ShieldCheck size={16} />}
                  {busy ? t('auth_signing_in') : t('auth_2fa_verify')}
                </button>

                <button
                  type="button"
                  className="btn btn-ghost mx-auto flex text-[12.5px] text-ink-soft"
                  onClick={() => {
                    setStep('login');
                    setCode('');
                    setError('');
                    setDemoCode(undefined);
                  }}
                >
                  <ArrowLeft size={14} />
                  {t('auth_2fa_back')}
                </button>
              </form>
            )}
          </div>

          {/* Demo accounts */}
          <div className="mt-6">
            <div className="flex items-center justify-between px-1">
              <p className="eyebrow">{t('auth_demo_title')}</p>
              <p className="text-[11.5px] text-mute">{t('auth_demo_hint', { password: DEMO_PASSWORD })}</p>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={busy}
                  onClick={() => useDemo(acc)}
                  className="group flex flex-col items-start gap-0.5 rounded-xl border border-line-soft bg-white px-3.5 py-2.5 text-left transition-all hover:border-line hover:bg-low disabled:opacity-60"
                >
                  <span className="text-[12.5px] font-semibold text-ink group-hover:text-gold">{t(acc.labelKey)}</span>
                  <span className="font-mono text-[11px] text-mute">{acc.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {modal === 'signup' ? (
        <SignupModal
          onClose={() => setModal(null)}
          onDone={(user) => {
            setModal(null);
            finishLogin(user);
          }}
        />
      ) : null}
      {modal === 'apply' ? (
        <ApplyModal
          categories={categories}
          onClose={() => setModal(null)}
          onDone={(user) => {
            setModal(null);
            finishLogin(user);
          }}
        />
      ) : null}
      {modal === 'forgot' ? (
        <ForgotModal
          onClose={() => setModal(null)}
          onBackToSignIn={(resetEmail) => {
            setModal(null);
            setRole('client');
            setEmail(resetEmail);
            setPassword('');
            setStep('login');
            setError('');
          }}
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Create client account
// ---------------------------------------------------------------------------

function SignupModal({ onClose, onDone }: { onClose: () => void; onDone: (user: PublicUser) => void }) {
  const t = (key: TKey, vars?: Record<string, string | number>) => translate('en', key, vars);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [lang, setLang] = useState<Lang>('en');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ user: PublicUser }>('auth/signup', {
        method: 'POST',
        body: { name, email, password, nickname, lang },
      });
      onDone(res.user);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={t('signup_title')} subtitle={t('signup_sub')} maxWidth="max-w-lg">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error ? <Alert tone="error">{error}</Alert> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="signup-name">
              {t('signup_name')}
            </label>
            <input id="signup-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('signup_name_ph')} autoComplete="name" required />
          </div>
          <div>
            <label className="field-label" htmlFor="signup-nick">
              {t('signup_nickname')}
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] text-mute">@</span>
              <input
                id="signup-nick"
                className="input pl-7"
                value={nickname}
                onChange={(e) => setNickname(e.target.value.replace(/[^A-Za-z0-9_]/g, '').slice(0, 20))}
                placeholder={t('signup_nickname_ph')}
                autoComplete="off"
              />
            </div>
          </div>
        </div>
        <p className="field-hint -mt-1">{t('signup_nickname_hint')}</p>

        <div>
          <label className="field-label" htmlFor="signup-email">
            {t('auth_email')}
          </label>
          <input id="signup-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth_email_ph')} autoComplete="email" required />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="signup-password">
              {t('auth_password')}
            </label>
            <input
              id="signup-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <div>
            <label className="field-label" htmlFor="signup-lang">
              {t('signup_lang')}
            </label>
            <select id="signup-lang" className="input" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
              <option value="en">{t('lang_en')}</option>
              <option value="fr">{t('lang_fr')}</option>
              <option value="pidgin">{t('lang_pidgin')}</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg bg-low px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-soft">
          Your real name stays on your account for safety. Counselors, circles and moderators only ever see <span className="font-semibold text-ink">@{nickname || 'yournickname'}</span>.
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? <Spinner /> : <ArrowRight size={15} />}
            {t('signup_submit')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Apply as counselor
// ---------------------------------------------------------------------------

function ApplyModal({ categories, onClose, onDone }: { categories: Category[]; onClose: () => void; onDone: (user: PublicUser) => void }) {
  const t = (key: TKey, vars?: Record<string, string | number>) => translate('en', key, vars);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [secondCategoryId, setSecondCategoryId] = useState('');
  const [years, setYears] = useState('5');
  const [price, setPrice] = useState('20');
  const [gender, setGender] = useState<'female' | 'male' | 'other'>('female');
  const [languages, setLanguages] = useState<Lang[]>(['en']);
  const [bio, setBio] = useState('');
  const [docsText, setDocsText] = useState('CV.pdf');
  const [files, setFiles] = useState<Array<{ name: string; size: number }>>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!categoryId && categories.length) setCategoryId(categories[0].id);
  }, [categories, categoryId]);

  const toggleLang = (l: Lang) => {
    setLanguages((prev) => (prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]));
  };

  const onPickFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files || []).slice(0, 6 - files.length);
    if (!picked.length) return;
    setFiles((prev) => [...prev, ...picked.map((f) => ({ name: f.name, size: f.size }))]);
    e.target.value = '';
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const typed = docsText
        .split(',')
        .map((d) => d.trim())
        .filter(Boolean);
      const documents = [...files.map((f) => f.name), ...typed];
      const res = await api<{ user: PublicUser }>('auth/counselor-apply', {
        method: 'POST',
        body: {
          name,
          email,
          password,
          categoryId,
          secondCategoryId: secondCategoryId || undefined,
          years: Number(years),
          price: Number(price),
          gender,
          languages,
          bio,
          documents,
        },
      });
      onDone(res.user);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={t('apply_title')} subtitle={t('apply_sub')} maxWidth="max-w-2xl">
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error ? <Alert tone="error">{error}</Alert> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="apply-name">
              {t('signup_name')}
            </label>
            <input id="apply-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dr. Chidi Nwosu" required />
          </div>
          <div>
            <label className="field-label" htmlFor="apply-email">
              {t('auth_email')}
            </label>
            <input id="apply-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@lumen.app" autoComplete="email" required />
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="apply-password">
            {t('auth_password')}
          </label>
          <input id="apply-password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="field-label" htmlFor="apply-cat">
              {t('apply_category')}
            </label>
            <select id="apply-cat" className="input" value={categoryId} onChange={(e) => setCategoryId(e.target.value)} required>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label" htmlFor="apply-cat2">
              {t('apply_category2')}
            </label>
            <select id="apply-cat2" className="input" value={secondCategoryId} onChange={(e) => setSecondCategoryId(e.target.value)}>
              <option value="">{t('apply_none')}</option>
              {categories
                .filter((c) => c.id !== categoryId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label" htmlFor="apply-years">
              {t('apply_years')}
            </label>
            <input id="apply-years" type="number" min={0} max={60} className="input" value={years} onChange={(e) => setYears(e.target.value)} required />
          </div>
          <div>
            <label className="field-label" htmlFor="apply-price">
              {t('apply_price')}
            </label>
            <input id="apply-price" type="number" min={5} max={200} className="input" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </div>
          <div>
            <label className="field-label" htmlFor="apply-gender">
              {t('apply_gender')}
            </label>
            <select id="apply-gender" className="input" value={gender} onChange={(e) => setGender(e.target.value as 'female' | 'male' | 'other')}>
              <option value="female">{t('gender_female')}</option>
              <option value="male">{t('gender_male')}</option>
              <option value="other">{t('gender_other')}</option>
            </select>
          </div>
        </div>

        <div>
          <span className="field-label">{t('apply_languages')}</span>
          <div className="flex flex-wrap gap-2">
            {(['en', 'fr', 'pidgin'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => toggleLang(l)}
                className={cn('chip', languages.includes(l) && 'chip-active')}
                aria-pressed={languages.includes(l)}
              >
                {languages.includes(l) ? <CheckCircle2 size={14} /> : null}
                {l === 'en' ? t('lang_en') : l === 'fr' ? t('lang_fr') : t('lang_pidgin')}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="field-label" htmlFor="apply-bio">
            {t('apply_bio')}
          </label>
          <textarea id="apply-bio" className="input" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder={t('apply_bio_ph')} minLength={20} required />
        </div>

        <div className="rounded-xl border border-line-soft bg-low p-4">
          <p className="font-display text-[14px] font-semibold text-ink">{t('apply_docs')}</p>
          <p className="mt-0.5 text-[12px] leading-relaxed text-mute">{t('apply_docs_hint')}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
            <input className="input" value={docsText} onChange={(e) => setDocsText(e.target.value)} placeholder={t('apply_docs_ph')} aria-label={t('apply_docs')} />
            <label className="btn btn-outline cursor-pointer">
              <BriefcaseBusiness size={15} />
              Attach files
              <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.doc,.docx" className="sr-only" onChange={onPickFiles} />
            </label>
          </div>
          {files.length ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="pill pill-outline">
                  {f.name}
                  <button type="button" className="text-mute hover:text-ink" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))} aria-label={`Remove ${f.name}`}>
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex items-start gap-2.5 rounded-lg bg-low px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink-soft">
          <KeyRound size={15} className="mt-0.5 shrink-0 text-gold" />
          <p>{t('apply_note')}</p>
        </div>

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            {t('cancel')}
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? <Spinner /> : <ArrowRight size={15} />}
            {t('apply_submit')}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Forgot password
// ---------------------------------------------------------------------------

function ForgotModal({ onClose, onBackToSignIn }: { onClose: () => void; onBackToSignIn: (email: string) => void }) {
  const t = (key: TKey, vars?: Record<string, string | number>) => translate('en', key, vars);
  const [step, setStep] = useState<'email' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [demoCode, setDemoCode] = useState<string | undefined>();
  const [info, setInfo] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api<{ message: string; demoCode?: string }>('auth/forgot', { method: 'POST', body: { email } });
      setInfo(res.message);
      setDemoCode(res.demoCode);
      if (res.demoCode) setCode(res.demoCode);
      setStep('reset');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api('auth/reset', { method: 'POST', body: { email, code, password } });
      setStep('done');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const demoHint = useMemo(() => (demoCode ? t('forgot_demo', { code: demoCode }) : ''), [demoCode]);

  return (
    <Modal open onClose={onClose} title={t('forgot_title')} subtitle={step === 'email' ? t('forgot_sub') : undefined}>
      {step === 'email' ? (
        <form onSubmit={requestCode} className="space-y-4" noValidate>
          {error ? <Alert tone="error">{error}</Alert> : null}
          <div>
            <label className="field-label" htmlFor="forgot-email">
              {t('auth_email')}
            </label>
            <input id="forgot-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth_email_ph')} autoComplete="email" required />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? <Spinner /> : null}
              {t('forgot_send')}
            </button>
          </div>
        </form>
      ) : null}

      {step === 'reset' ? (
        <form onSubmit={resetPassword} className="space-y-4" noValidate>
          {info ? <Alert tone="info">{info}</Alert> : null}
          {demoCode ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f0d3a8] bg-gold-bg px-3.5 py-2.5 text-[12.5px] text-gold-ink">
              <span>{demoHint}</span>
              <button type="button" className="btn btn-gold btn-sm" onClick={() => setCode(demoCode)}>
                Use this code
              </button>
            </div>
          ) : null}
          {error ? <Alert tone="error">{error}</Alert> : null}
          <div>
            <label className="field-label" htmlFor="forgot-code">
              {t('forgot_code')}
            </label>
            <input id="forgot-code" inputMode="numeric" maxLength={6} className="input font-mono tracking-[0.3em]" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder={t('forgot_code_ph')} required />
          </div>
          <div>
            <label className="field-label" htmlFor="forgot-password">
              {t('forgot_new')}
            </label>
            <input id="forgot-password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete="new-password" minLength={8} required />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-outline" onClick={() => setStep('email')}>
              <ArrowLeft size={15} />
              {t('cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? <Spinner /> : null}
              {t('forgot_submit')}
            </button>
          </div>
        </form>
      ) : null}

      {step === 'done' ? (
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <Avatar name="OK" size={40} />
            <Alert tone="success" className="flex-1">
              {t('forgot_done')}
            </Alert>
          </div>
          <button type="button" className="btn btn-primary w-full" onClick={() => onBackToSignIn(email)}>
            {t('forgot_back')}
          </button>
        </div>
      ) : null}
    </Modal>
  );
}
