import { generateAiReply, isCrisisText, welcomeMessage, type AiHistoryMessage } from './ai';
import {
  clearSessionCookie,
  createSession,
  destroySession,
  getCurrentUser,
  getSessionToken,
  publicCounselor,
  requireUser,
  sanitizeUser,
  setSessionCookie,
} from './auth';
import { hashPassword, verifyPassword } from './password';
import { readDb, updateDb } from './store';
import { DEMO_TOTP_SECRET } from './seed';
import { totpCode, verifyTotp } from './totp';
import {
  addMinutesIso,
  categoryName,
  clientDisplayName,
  formatHm,
  langLabel,
  monthKey,
  nowIso,
  sameLocalDay,
  slugify,
  slotToIso,
  uid,
} from './format';
import type {
  Booking,
  Circle,
  CircleMessage,
  CounselorProfile,
  DB,
  Lang,
  PublicCounselor,
  Role,
  SessionChannel,
  Summary,
  Urgency,
  User,
} from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const LANGS: Lang[] = ['en', 'fr', 'pidgin'];
const DEMO_MODE = () => process.env.LUMEN_DEMO_MODE !== 'false';

function ok(data: unknown, status = 200): Response {
  return Response.json(data, { status });
}

function fail(status: number, error: string, extra: Record<string, unknown> = {}): Response {
  return Response.json({ error, ...extra }, { status });
}

async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const data = (await req.json()) as unknown;
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function str(value: unknown, max = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function num(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function bool(value: unknown): boolean {
  return value === true || value === 'true' || value === 1;
}

function stripDocs(c: PublicCounselor): PublicCounselor {
  return { ...c, documents: [] };
}

function displayNick(user: User): string {
  return user.nickname || user.name.trim().split(/\s+/)[0];
}

function bookingRoomUrl(b: Booking): string {
  return `https://meet.jit.si/lumen-${b.code.toLowerCase()}-${b.id.slice(-4)}`;
}

function counselorName(db: DB, userId: string): string {
  return db.users.find((u) => u.id === userId)?.name || 'Specialist';
}

function bookingView(db: DB, b: Booking) {
  const counselorUser = db.users.find((u) => u.id === b.counselorId);
  const profile = db.counselors.find((c) => c.userId === b.counselorId);
  const clientUser = db.users.find((u) => u.id === b.clientId);
  const summary = b.summaryId ? db.summaries.find((s) => s.id === b.summaryId) : undefined;
  const summaryShared = Boolean(summary && summary.consent && summary.sharedWith === b.counselorId);
  return {
    id: b.id,
    code: b.code,
    slot: b.slot,
    endSlot: addMinutesIso(b.slot, b.durationMin),
    durationMin: b.durationMin,
    channel: b.channel,
    status: b.status,
    price: b.price,
    summaryId: b.summaryId,
    summaryCode: summaryShared ? summary?.code : undefined,
    summaryShared,
    categoryId: summary?.categoryId || profile?.categories[0] || 'academic',
    counselor: {
      id: b.counselorId,
      name: counselorUser?.name || 'Specialist',
      avatar: counselorUser?.avatar,
      categories: profile?.categories || [],
    },
    client: {
      display: clientDisplayName(clientUser),
      nickname: clientUser?.nickname ? `@${clientUser.nickname}` : undefined,
    },
    isToday: sameLocalDay(b.slot),
    notesUpdatedAt: b.notesUpdatedAt,
    createdAt: b.createdAt,
  };
}

function sortBookings(a: Booking, b: Booking): number {
  const order: Record<Booking['status'], number> = { confirmed: 0, completed: 1, cancelled: 2 };
  if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
  if (a.status === 'confirmed') return new Date(a.slot).getTime() - new Date(b.slot).getTime();
  return new Date(b.slot).getTime() - new Date(a.slot).getTime();
}

function verifiedForCategory(db: DB, categoryId: string): PublicCounselor[] {
  return db.counselors
    .filter((c) => c.status === 'verified' && c.categories.includes(categoryId))
    .map((c) => stripDocs(publicCounselor(db, c)))
    .sort((x, y) => y.rating - x.rating || y.reviews - x.reviews);
}

function publicProfile(db: DB, profile: CounselorProfile, withDocs: boolean): PublicCounselor {
  const pub = publicCounselor(db, profile);
  return withDocs ? pub : { ...pub, documents: [] };
}

function circleActiveCount(db: DB, circle: Circle): number {
  const today = new Date();
  const memberMsgsToday = db.circleMessages.filter(
    (m) => m.circleId === circle.id && !m.hidden && m.role === 'member' && sameLocalDay(m.createdAt, today),
  ).length;
  return circle.activeBase + memberMsgsToday;
}

// ---------------------------------------------------------------------------
// Auth handlers
// ---------------------------------------------------------------------------

async function handleLogin(body: Record<string, unknown>): Promise<Response> {
  const email = str(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const role = str(body.role, 20) as Role;
  const code = str(body.code, 10);
  if (!email || !password) return fail(400, 'Enter your email address and password.');

  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return fail(401, 'Email or password is incorrect.');
  }
  if (role && ['client', 'counselor', 'admin'].includes(role) && user.role !== role) {
    return fail(401, `No ${role} account matches these credentials. Check the selected role tab.`);
  }

  if (user.role === 'counselor' || user.role === 'admin') {
    const secret = user.twoFactorSecret || DEMO_TOTP_SECRET;
    if (!code) {
      return ok({ requires2fa: true, demoCode: DEMO_MODE() ? totpCode(secret) : undefined });
    }
    if (!verifyTotp(secret, code)) {
      return fail(401, 'That verification code is incorrect or has expired. Enter the latest 6-digit code.', {
        requires2fa: true,
        demoCode: DEMO_MODE() ? totpCode(secret) : undefined,
      });
    }
  }

  const token = createSession(user.id);
  await setSessionCookie(token);
  return ok({ user: sanitizeUser(user) });
}

async function handleClientSignup(body: Record<string, unknown>): Promise<Response> {
  const name = str(body.name, 80);
  const email = str(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  let nickname = str(body.nickname, 24).replace(/^@+/, '');
  const lang = LANGS.includes(body.lang as Lang) ? (body.lang as Lang) : 'en';

  if (name.length < 2) return fail(400, 'Enter your full name.');
  if (!EMAIL_RE.test(email)) return fail(400, 'Enter a valid email address.');
  if (password.length < 8) return fail(400, 'Password must be at least 8 characters long.');
  if (nickname && !/^[A-Za-z0-9_]{3,20}$/.test(nickname)) {
    return fail(400, 'Nickname must be 3–20 characters using letters, numbers or underscores.');
  }
  if (!nickname) nickname = `Quiet${['River', 'Harbor', 'Pine', 'Lark', 'Meadow'][Math.floor(Math.random() * 5)]}${Math.floor(10 + Math.random() * 89)}`;

  const result = updateDb((db) => {
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return { error: 'An account already exists with this email address.' };
    }
    if (db.users.some((u) => u.nickname && u.nickname.toLowerCase() === nickname.toLowerCase())) {
      return { error: 'That nickname is already taken. Please choose another one.' };
    }
    const user: User = {
      id: uid('u'),
      role: 'client',
      name,
      email,
      passwordHash: hashPassword(password),
      nickname,
      lang,
      lowData: false,
      remindersEnabled: true,
      plan: 'Free plan',
      createdAt: nowIso(),
    };
    db.users.push(user);
    return { user };
  });
  if ('error' in result) return fail(409, result.error as string);

  const token = createSession(result.user.id);
  await setSessionCookie(token);
  return ok({ user: sanitizeUser(result.user) }, 201);
}

async function handleCounselorApply(body: Record<string, unknown>): Promise<Response> {
  const name = str(body.name, 80);
  const email = str(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const categoryId = str(body.categoryId, 40);
  const secondCategoryId = str(body.secondCategoryId, 40);
  const years = Math.round(num(body.years, -1));
  const price = Math.round(num(body.price, -1));
  const gender = str(body.gender, 10) as CounselorProfile['gender'];
  const languages = Array.isArray(body.languages)
    ? (body.languages.filter((l): l is Lang => LANGS.includes(l as Lang)) as Lang[])
    : [];
  const bio = str(body.bio, 400);
  const docNames = Array.isArray(body.documents)
    ? (body.documents as unknown[]).map((d) => str(d, 120)).filter((d) => d.length >= 3).slice(0, 8)
    : [];

  if (name.length < 2) return fail(400, 'Enter your full name.');
  if (!EMAIL_RE.test(email)) return fail(400, 'Enter a valid email address.');
  if (password.length < 8) return fail(400, 'Password must be at least 8 characters long.');
  if (years < 0 || years > 60) return fail(400, 'Years of practice must be between 0 and 60.');
  if (price < 5 || price > 200) return fail(400, 'Session price must be between $5 and $200.');
  if (!['female', 'male', 'other'].includes(gender)) return fail(400, 'Select your gender for client matching.');
  if (!languages.length) return fail(400, 'Select at least one language you counsel in.');
  if (bio.length < 20) return fail(400, 'Write a short professional bio (at least 20 characters).');

  const db = readDb();
  const categories = [categoryId, secondCategoryId].filter((c, i, arr) => c && arr.indexOf(c) === i);
  if (!categories.length || categories.some((c) => !db.categories.some((cat) => cat.id === c))) {
    return fail(400, 'Select a valid counseling category.');
  }

  const exists = db.users.some((u) => u.email.toLowerCase() === email);
  if (exists) return fail(409, 'An account already exists with this email address.');

  const now = nowIso();
  const user: User = {
    id: uid('u'),
    role: 'counselor',
    name,
    email,
    passwordHash: hashPassword(password),
    twoFactorSecret: DEMO_TOTP_SECRET,
    lang: 'en',
    createdAt: now,
  };
  const profile: CounselorProfile = {
    userId: user.id,
    categories,
    bio,
    gender,
    languages,
    years,
    price,
    rating: 0,
    reviews: 0,
    slots: [
      { day: 1, time: '10:00' },
      { day: 1, time: '14:00' },
    ],
    status: 'pending',
    documents: docNames.map((docName) => ({
      id: uid('doc'),
      name: docName.endsWith('.pdf') || docName.includes('.') ? docName : `${docName}.pdf`,
      type: /cv|resume/i.test(docName) ? 'cv' : 'license',
      size: 120_000 + Math.floor(Math.random() * 350_000),
      uploadedAt: now,
    })),
    submittedAt: now,
  };
  updateDb((d) => {
    d.users.push(user);
    d.counselors.push(profile);
  });

  const token = createSession(user.id);
  await setSessionCookie(token);
  return ok({ user: sanitizeUser(user), counselor: publicProfile(readDb(), profile, true) }, 201);
}

async function handleForgot(body: Record<string, unknown>): Promise<Response> {
  const email = str(body.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return fail(400, 'Enter a valid email address.');
  const db = readDb();
  const user = db.users.find((u) => u.email.toLowerCase() === email);
  if (!user) {
    return ok({ ok: true, message: 'If an account exists for that email, a reset code has been sent.' });
  }
  const code = String(Math.floor(100000 + Math.random() * 900000));
  updateDb((d) => {
    d.resetCodes = d.resetCodes.filter((r) => r.email !== email);
    d.resetCodes.push({ email, code, expiresAt: new Date(Date.now() + 15 * 60_000).toISOString() });
  });
  return ok({
    ok: true,
    message: 'If an account exists for that email, a reset code has been sent.',
    demoCode: DEMO_MODE() ? code : undefined,
  });
}

async function handleReset(body: Record<string, unknown>): Promise<Response> {
  const email = str(body.email, 120).toLowerCase();
  const code = str(body.code, 10);
  const password = typeof body.password === 'string' ? body.password : '';
  if (password.length < 8) return fail(400, 'New password must be at least 8 characters long.');
  const result = updateDb((db) => {
    const entry = db.resetCodes.find((r) => r.email === email && r.code === code);
    if (!entry || new Date(entry.expiresAt).getTime() < Date.now()) return { error: 'That reset code is invalid or has expired.' };
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) return { error: 'That reset code is invalid or has expired.' };
    user.passwordHash = hashPassword(password);
    db.resetCodes = db.resetCodes.filter((r) => r !== entry);
    db.sessions = db.sessions.filter((s) => s.userId !== user.id);
    return { ok: true };
  });
  if ('error' in result) return fail(400, result.error as string);
  return ok({ ok: true });
}

// ---------------------------------------------------------------------------
// Client: guidance / summaries / AI video
// ---------------------------------------------------------------------------

function clientAiPayload(db: DB, user: User, conversationId: string) {
  const conv = db.conversations.find((c) => c.id === conversationId);
  if (!conv) return null;
  const category = db.categories.find((c) => c.id === conv.categoryId)!;
  const messages = db.messages.filter((m) => m.conversationId === conv.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const summary = db.summaries.find((s) => s.conversationId === conv.id) || null;
  const specialists = verifiedForCategory(db, conv.categoryId);
  return {
    conversation: conv,
    category,
    messages,
    summary,
    specialists,
    videoRoomUrl: conv.videoPaid ? `https://meet.jit.si/lumen-ai-${conv.id}` : undefined,
    lowData: Boolean(user.lowData),
  };
}

async function handleAiMessage(body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const conversationId = str(body.conversationId, 60);
  const text = str(body.text, 2000);
  if (!text) return fail(400, 'Write a message for Lumen AI first.');

  const db = readDb();
  const conv = db.conversations.find((c) => c.id === conversationId && c.clientId === user.id);
  if (!conv) return fail(404, 'Conversation not found.');
  const category = db.categories.find((c) => c.id === conv.categoryId);
  if (!category) return fail(404, 'Category not found.');

  const existingMessages = db.messages
    .filter((m) => m.conversationId === conv.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const existingSummary = db.summaries.find((s) => s.conversationId === conv.id) || null;
  const specialists = verifiedForCategory(db, conv.categoryId);

  // Reserve the summary code up-front so the AI reply can reference it.
  let previewCode = existingSummary?.code;
  if (!previewCode) previewCode = `LM-${db.meta.summarySeq + 1}`;

  const history: AiHistoryMessage[] = [
    ...existingMessages.map((m) => ({ role: m.role, text: m.text })),
    { role: 'user' as const, text },
  ];

  const ai = await generateAiReply({
    category,
    lang: conv.lang,
    nickname: `@${displayNick(user)}`,
    lowData: Boolean(user.lowData),
    history,
    summary: existingSummary ? { ...existingSummary, code: previewCode } : null,
    specialistNames: specialists.map((s) => s.name),
  });

  const now = nowIso();
  const userMessage = { id: uid('msg'), conversationId: conv.id, role: 'user' as const, text, createdAt: now };
  const aiMessage = { id: uid('msg'), conversationId: conv.id, role: 'ai' as const, text: ai.reply, createdAt: new Date(Date.now() + 1).toISOString() };

  const updated = updateDb((d) => {
    const c = d.conversations.find((x) => x.id === conv.id);
    if (!c) return null;
    c.updatedAt = now;
    d.messages.push(userMessage, aiMessage);
    let summary = d.summaries.find((s) => s.conversationId === c.id) || null;
    if (ai.patch) {
      if (!summary) {
        d.meta.summarySeq += 1;
        summary = {
          id: uid('sum'),
          code: `LM-${d.meta.summarySeq}`,
          conversationId: c.id,
          clientId: user.id,
          categoryId: c.categoryId,
          mainConcern: ai.patch.mainConcern,
          background: ai.patch.background,
          urgency: ai.patch.urgency,
          consent: false,
          updatedAt: now,
        };
        d.summaries.push(summary);
      } else if (summary.consent) {
        const changed =
          summary.mainConcern !== ai.patch.mainConcern ||
          summary.background !== ai.patch.background ||
          summary.urgency !== ai.patch.urgency;
        if (changed) {
          summary.mainConcern = ai.patch.mainConcern;
          summary.background = ai.patch.background;
          summary.urgency = ai.patch.urgency;
          summary.consent = false;
          summary.sharedWith = undefined;
          summary.approvedAt = undefined;
          summary.updatedAt = now;
        }
      } else {
        summary.mainConcern = ai.patch.mainConcern;
        summary.background = ai.patch.background;
        summary.urgency = ai.patch.urgency;
        summary.updatedAt = now;
      }
    }
    return summary;
  });

  return ok({
    messages: [userMessage, aiMessage],
    reply: aiMessage.text,
    summary: updated,
    specialists,
    escalate: ai.escalate,
    crisis: ai.crisis,
    crisisResources: ai.crisis
      ? [
          { label: 'Local emergency services', detail: 'Call your national emergency number right now if you are in immediate danger.' },
          { label: 'Find a helpline', detail: 'findahelpline.com lists free, confidential crisis lines in many countries.' },
          { label: 'Befrienders Worldwide', detail: 'befrienders.org offers emotional support centres worldwide.' },
        ]
      : undefined,
  });
}

async function handleAiVideo(body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const conversationId = str(body.conversationId, 60);
  if (user.lowData) return fail(400, 'AI video is unavailable in low-data mode. Turn low-data mode off to use video.');
  const result = updateDb((db) => {
    const conv = db.conversations.find((c) => c.id === conversationId && c.clientId === user.id);
    if (!conv) return { error: 'Conversation not found.', status: 404 };
    if (!conv.videoPaid) {
      conv.videoPaid = true;
      db.payments.push({
        id: uid('pay'),
        userId: user.id,
        type: 'ai_video',
        amount: 4,
        status: 'paid',
        description: 'AI video session with Lumen AI',
        createdAt: nowIso(),
      });
    }
    return { videoPaid: true, roomUrl: `https://meet.jit.si/lumen-ai-${conv.id}` };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok(result);
}

async function handleSummaryEdit(summaryId: string, body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const mainConcern = str(body.mainConcern, 260);
  const background = str(body.background, 420);
  const urgency = str(body.urgency, 10) as Urgency;
  if (mainConcern.length < 3) return fail(400, 'Main concern is too short.');
  if (background.length < 3) return fail(400, 'Background is too short.');
  if (!['low', 'moderate', 'high'].includes(urgency)) return fail(400, 'Select a valid urgency level.');

  const result = updateDb((db) => {
    const s = db.summaries.find((x) => x.id === summaryId && x.clientId === user.id);
    if (!s) return { error: 'Case summary not found.', status: 404 };
    if (s.consent) return { error: 'This summary is already approved for sharing. Start a new conversation to draft and share an update.', status: 409 };
    s.mainConcern = mainConcern;
    s.background = background;
    s.urgency = urgency;
    s.updatedAt = nowIso();
    return { summary: s };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ summary: result.summary });
}

async function handleSummaryApprove(summaryId: string): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const result = updateDb((db) => {
    const s = db.summaries.find((x) => x.id === summaryId && x.clientId === user.id);
    if (!s) return { error: 'Case summary not found.', status: 404 };
    if (!s.consent) {
      s.consent = true;
      s.approvedAt = nowIso();
      s.updatedAt = nowIso();
    }
    return { summary: s };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ summary: result.summary });
}

// ---------------------------------------------------------------------------
// Bookings
// ---------------------------------------------------------------------------

async function handleCreateBooking(body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const counselorId = str(body.counselorId, 60);
  const day = Math.round(num(body.day, -1));
  const time = str(body.time, 8);
  const channel = str(body.channel, 10) as SessionChannel;
  const shareSummary = bool(body.shareSummary);
  const summaryId = str(body.summaryId, 60);

  if (!['video', 'chat'].includes(channel)) return fail(400, 'Choose a session channel.');
  if (user.lowData && channel === 'video') return fail(400, 'Video sessions are unavailable in low-data mode. Choose low-data chat instead.');

  const result = updateDb((db) => {
    const profile = db.counselors.find((c) => c.userId === counselorId && c.status === 'verified');
    if (!profile) return { error: 'This specialist is not available for booking.', status: 404 };
    const slot = profile.slots.find((s) => s.day === day && s.time === time);
    if (!slot) return { error: 'That time slot is no longer offered. Please pick another slot.', status: 400 };
    const slotIso = slotToIso(day, time);
    const conflict = db.bookings.some(
      (b) => b.counselorId === counselorId && b.status === 'confirmed' && new Date(b.slot).getTime() === new Date(slotIso).getTime(),
    );
    if (conflict) return { error: 'That time was just booked by another client. Please choose a different slot.', status: 409 };

    let shareSummaryId: string | undefined;
    if (shareSummary) {
      const summary = db.summaries.find((s) => s.id === summaryId && s.clientId === user.id);
      if (!summary) return { error: 'Approved case summary not found.', status: 404 };
      if (!summary.consent) return { error: 'Please approve your case summary before sharing it with a specialist.', status: 409 };
      summary.sharedWith = counselorId;
      summary.approvedAt = summary.approvedAt || nowIso();
      shareSummaryId = summary.id;
    }

    db.meta.bookingSeq += 1;
    const booking: Booking = {
      id: uid('bk'),
      code: `BK-${db.meta.bookingSeq}`,
      clientId: user.id,
      counselorId,
      slot: slotIso,
      durationMin: 45,
      channel,
      status: 'confirmed',
      summaryId: shareSummaryId,
      price: profile.price,
      createdAt: nowIso(),
    };
    db.bookings.push(booking);
    db.payments.push({
      id: uid('pay'),
      userId: user.id,
      bookingId: booking.id,
      type: 'session',
      amount: profile.price,
      status: 'paid',
      description: `${counselorName(db, counselorId)} · 45-minute ${channel === 'video' ? 'video' : 'low-data chat'} session`,
      createdAt: nowIso(),
    });
    return { booking: bookingView(db, booking) };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ booking: result.booking }, 201);
}

function canAccessBooking(user: User, b: Booking): boolean {
  return user.role === 'admin' || (user.role === 'client' && b.clientId === user.id) || (user.role === 'counselor' && b.counselorId === user.id);
}

async function handleBookingDetail(bookingId: string): Promise<Response> {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const user = auth.user!;
  const db = readDb();
  const b = db.bookings.find((x) => x.id === bookingId);
  if (!b || !canAccessBooking(user, b)) return fail(404, 'Session not found.');
  const view = bookingView(db, b);
  const summary = b.summaryId ? db.summaries.find((s) => s.id === b.summaryId) : undefined;
  const isClientOwner = user.role === 'client' && b.clientId === user.id;
  const summaryVisible = Boolean(summary && (isClientOwner || (summary.consent && summary.sharedWith === b.counselorId)));
  const messages = db.bookingMessages.filter((m) => m.bookingId === b.id).sort((a, z) => a.createdAt.localeCompare(z.createdAt));
  const extras: Record<string, unknown> = {};
  if (user.role === 'counselor' && b.counselorId === user.id) extras.notes = b.notes || '';
  return ok({
    booking: { ...view, ...extras },
    summary: summaryVisible && summary ? summary : null,
    messages,
    roomUrl: bookingRoomUrl(b),
    viewerRole: user.role === 'client' ? 'client' : user.role === 'counselor' ? 'counselor' : 'admin',
    lowData: Boolean(user.lowData),
  });
}

async function handleBookingUpdate(bookingId: string, body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const user = auth.user!;
  const action = str(body.action, 20);
  const result = updateDb((db) => {
    const b = db.bookings.find((x) => x.id === bookingId);
    if (!b || !canAccessBooking(user, b)) return { error: 'Session not found.', status: 404 };
    if (b.status === 'cancelled') return { error: 'This session was already cancelled.', status: 409 };

    if (action === 'reschedule') {
      if (user.role !== 'client' || b.clientId !== user.id) return { error: 'Only the client can reschedule this session.', status: 403 };
      if (b.status !== 'confirmed') return { error: 'Completed sessions cannot be rescheduled.', status: 409 };
      const day = Math.round(num(body.day, -1));
      const time = str(body.time, 8);
      const profile = db.counselors.find((c) => c.userId === b.counselorId);
      const slot = profile?.slots.find((s) => s.day === day && s.time === time);
      if (!slot) return { error: 'That time slot is not offered by this specialist.', status: 400 };
      const slotIso = slotToIso(day, time);
      const conflict = db.bookings.some(
        (x) => x.id !== b.id && x.counselorId === b.counselorId && x.status === 'confirmed' && new Date(x.slot).getTime() === new Date(slotIso).getTime(),
      );
      if (conflict) return { error: 'That time is already booked. Please choose another slot.', status: 409 };
      b.slot = slotIso;
      return { booking: bookingView(db, b) };
    }

    if (action === 'cancel') {
      const allowed = (user.role === 'client' && b.clientId === user.id) || (user.role === 'counselor' && b.counselorId === user.id);
      if (!allowed) return { error: 'You cannot cancel this session.', status: 403 };
      if (b.status !== 'confirmed') return { error: 'Only confirmed sessions can be cancelled.', status: 409 };
      b.status = 'cancelled';
      return { booking: bookingView(db, b) };
    }

    if (action === 'complete') {
      if (!(user.role === 'counselor' && b.counselorId === user.id)) return { error: 'Only the assigned counselor can complete this session.', status: 403 };
      if (b.status !== 'confirmed') return { error: 'Only confirmed sessions can be completed.', status: 409 };
      b.status = 'completed';
      if (!b.notesUpdatedAt) b.notesUpdatedAt = nowIso();
      return { booking: bookingView(db, b) };
    }

    return { error: 'Unknown action.', status: 400 };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ booking: result.booking });
}

async function handleBookingMessage(bookingId: string, body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client', 'counselor']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const text = str(body.text, 1000);
  if (!text) return fail(400, 'Write a message first.');
  const result = updateDb((db) => {
    const b = db.bookings.find((x) => x.id === bookingId);
    if (!b || !canAccessBooking(user, b)) return { error: 'Session not found.', status: 404 };
    if (b.status !== 'confirmed') return { error: 'This session is no longer open.', status: 409 };
    const msg = {
      id: uid('bmsg'),
      bookingId: b.id,
      sender: (user.role === 'client' ? 'client' : 'counselor') as 'client' | 'counselor',
      text,
      createdAt: nowIso(),
    };
    db.bookingMessages.push(msg);
    return { message: msg, messages: db.bookingMessages.filter((m) => m.bookingId === b.id) };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok(result);
}

// ---------------------------------------------------------------------------
// Circles
// ---------------------------------------------------------------------------

function circleView(db: DB, c: Circle) {
  const category = db.categories.find((x) => x.id === c.categoryId);
  return {
    ...c,
    categoryName: category?.name || c.categoryId,
    categoryNameFr: category?.nameFr || c.categoryId,
    categoryNamePidgin: category?.namePidgin || c.categoryId,
    activeCount: circleActiveCount(db, c),
  };
}

function visibleMessages(db: DB, circleId: string): CircleMessage[] {
  return db.circleMessages
    .filter((m) => m.circleId === circleId && !m.hidden)
    .sort((a, z) => a.createdAt.localeCompare(z.createdAt));
}

const CIRCLE_SPAM_RE = /(whatsapp|telegram|t\.me\/|\+?\d[\d\s-]{8,}\d|dm me.*(loan|crypto|invest|money)|quick loan|bit\.ly|tinyurl)/i;
const CIRCLE_RUDE_RE = /\b(idiot|stupid|fool|moron|shut up|i hate you|useless)\b/i;

async function handleCirclePost(circleId: string, body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const text = str(body.text, 600);
  if (text.length < 2) return fail(400, 'Write a message before posting.');
  if (CIRCLE_SPAM_RE.test(text)) {
    return fail(422, 'For everyone’s safety, contact details, links and money offers cannot be posted in circles.');
  }
  if (CIRCLE_RUDE_RE.test(text)) {
    return fail(422, 'Let’s keep circles respectful — please rephrase your message.');
  }
  const result = updateDb((db) => {
    const circle = db.circles.find((c) => c.id === circleId);
    if (!circle) return { error: 'Circle not found.', status: 404 };
    if (!circle.active) return { error: 'This circle is paused by the moderator team.', status: 409 };
    const now = new Date();
    const author = `@${user.nickname || user.name.trim().split(/\s+/)[0]}`;
    const message: CircleMessage = {
      id: uid('cm'),
      circleId: circle.id,
      author,
      role: 'member',
      text,
      createdAt: now.toISOString(),
    };
    db.circleMessages.push(message);
    const created: CircleMessage[] = [message];
    if (isCrisisText(text)) {
      const modMsg: CircleMessage = {
        id: uid('cm'),
        circleId: circle.id,
        author: circle.moderator,
        role: 'moderator',
        text: `@${user.nickname || user.name.split(' ')[0]}, thank you for trusting the circle with something this heavy. I am here with you. Lumen AI guidance is open any time, and if you are in immediate danger please contact local emergency services or a crisis line right now.`,
        createdAt: new Date(now.getTime() + 1).toISOString(),
      };
      db.circleMessages.push(modMsg);
      created.push(modMsg);
    }
    return { messages: created, all: visibleMessages(db, circle.id) };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ messages: result.messages, all: result.all }, 201);
}

async function handleCircleReport(circleId: string, body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const messageId = str(body.messageId, 60);
  const reason = str(body.reason, 160) || 'Reported for moderator review';
  const result = updateDb((db) => {
    const circle = db.circles.find((c) => c.id === circleId);
    const message = db.circleMessages.find((m) => m.id === messageId && m.circleId === circleId);
    if (!circle || !message) return { error: 'Message not found.', status: 404 };
    if (!db.reports.some((r) => r.messageId === messageId && r.reporterId === user.id)) {
      db.reports.push({
        id: uid('rep'),
        circleId,
        messageId,
        reporterId: user.id,
        reason,
        status: 'open',
        createdAt: nowIso(),
      });
    }
    return { ok: true };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ ok: true, message: 'Thank you — a moderator will review this message.' });
}

// ---------------------------------------------------------------------------
// Goals / progress
// ---------------------------------------------------------------------------

function progressNotes(db: DB, clientId: string) {
  return db.bookings
    .filter((b) => b.clientId === clientId && b.notes && b.notes.trim())
    .map((b) => {
      const counselorUser = db.users.find((u) => u.id === b.counselorId);
      const profile = db.counselors.find((c) => c.userId === b.counselorId);
      return {
        id: b.id,
        bookingId: b.id,
        counselorName: counselorUser?.name || 'Specialist',
        counselorAvatar: counselorUser?.avatar,
        categoryId: profile?.categories[0] || 'academic',
        text: b.notes || '',
        updatedAt: b.notesUpdatedAt || b.slot,
      };
    })
    .sort((a, z) => z.updatedAt.localeCompare(a.updatedAt));
}

async function handleProgress(): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const db = readDb();
  const goals = db.goals.filter((g) => g.clientId === user.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const bookings = db.bookings
    .filter((b) => b.clientId === user.id && b.status === 'confirmed')
    .sort((a, b) => a.slot.localeCompare(b.slot))
    .map((b) => bookingView(db, b));
  return ok({ goals, bookings, notes: progressNotes(db, user.id), remindersEnabled: user.remindersEnabled !== false });
}

async function handleGoalCreate(body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const title = str(body.title, 120);
  const categoryId = str(body.categoryId, 40);
  const steps = Array.isArray(body.steps)
    ? (body.steps as unknown[]).map((s) => str(s, 140)).filter(Boolean).slice(0, 10)
    : [];
  if (title.length < 3) return fail(400, 'Give your goal a short title.');
  const db = readDb();
  if (!db.categories.some((c) => c.id === categoryId)) return fail(400, 'Choose a category for this goal.');
  const goal = {
    id: uid('goal'),
    clientId: user.id,
    categoryId,
    title,
    steps: steps.map((text) => ({ id: uid('step'), text, done: false })),
    createdAt: nowIso(),
  };
  updateDb((d) => {
    d.goals.push(goal);
  });
  return ok({ goal }, 201);
}

async function handleGoalUpdate(goalId: string, body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['client']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const action = str(body.action, 20);
  const result = updateDb((db) => {
    const goal = db.goals.find((g) => g.id === goalId && g.clientId === user.id);
    if (!goal) return { error: 'Goal not found.', status: 404 };
    if (action === 'delete') {
      db.goals = db.goals.filter((g) => g !== goal);
      return { deleted: true };
    }
    if (action === 'toggle') {
      const step = goal.steps.find((s) => s.id === str(body.stepId, 60));
      if (!step) return { error: 'Step not found.', status: 404 };
      step.done = !step.done;
      return { goal };
    }
    if (action === 'addStep') {
      const text = str(body.text, 140);
      if (text.length < 2) return { error: 'Write a step first.', status: 400 };
      if (goal.steps.length >= 12) return { error: 'A goal can have up to 12 steps.', status: 400 };
      goal.steps.push({ id: uid('step'), text, done: false });
      return { goal };
    }
    return { error: 'Unknown action.', status: 400 };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok(result);
}

// ---------------------------------------------------------------------------
// Counselor portal
// ---------------------------------------------------------------------------

function counselorOverview(db: DB, user: User) {
  const profile = db.counselors.find((c) => c.userId === user.id);
  if (!profile) return null;
  const bookings = db.bookings
    .filter((b) => b.counselorId === user.id)
    .sort(sortBookings)
    .map((b) => ({ ...bookingView(db, b), notes: b.notes || '' }));
  const todayCount = bookings.filter((b) => b.status === 'confirmed' && b.isToday).length;
  return {
    profile: publicProfile(db, profile, true),
    bookings,
    todayCount,
    categories: db.categories,
    lowData: Boolean(user.lowData),
  };
}

async function handleCounselorNotes(body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['counselor']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const bookingId = str(body.bookingId, 60);
  const notes = str(body.notes, 2500);
  if (notes.length < 2) return fail(400, 'Write a short note before saving.');
  const result = updateDb((db) => {
    const profile = db.counselors.find((c) => c.userId === user.id);
    if (!profile || profile.status !== 'verified') return { error: 'Your counselor account is not verified yet.', status: 403 };
    const b = db.bookings.find((x) => x.id === bookingId && x.counselorId === user.id);
    if (!b) return { error: 'Booking not found.', status: 404 };
    b.notes = notes;
    b.notesUpdatedAt = nowIso();
    return { booking: { ...bookingView(db, b), notes: b.notes } };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ booking: result.booking, message: 'Note saved. It is now visible on your client’s progress timeline.' });
}

async function handleCounselorProfile(body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['counselor']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const result = updateDb((db) => {
    const profile = db.counselors.find((c) => c.userId === user.id);
    const account = db.users.find((u) => u.id === user.id);
    if (!profile || !account) return { error: 'Counselor profile not found.', status: 404 };
    if (typeof body.bio === 'string') {
      const bio = str(body.bio, 400);
      if (bio.length < 20) return { error: 'Bio must be at least 20 characters.', status: 400 };
      profile.bio = bio;
    }
    if (body.price !== undefined) {
      const price = Math.round(num(body.price, profile.price));
      if (price < 5 || price > 200) return { error: 'Session price must be between $5 and $200.', status: 400 };
      profile.price = price;
    }
    if (body.years !== undefined) {
      const years = Math.round(num(body.years, profile.years));
      if (years < 0 || years > 60) return { error: 'Years of practice must be between 0 and 60.', status: 400 };
      profile.years = years;
    }
    if (Array.isArray(body.languages)) {
      const langs = body.languages.filter((l): l is Lang => LANGS.includes(l as Lang));
      if (langs.length) profile.languages = langs;
    }
    if (Array.isArray(body.categories)) {
      const cats = (body.categories as unknown[]).map((c) => str(c, 40)).filter((c) => db.categories.some((x) => x.id === c));
      if (cats.length) profile.categories = Array.from(new Set(cats)).slice(0, 3);
    }
    if (typeof body.gender === 'string' && ['female', 'male', 'other'].includes(body.gender)) {
      profile.gender = body.gender as CounselorProfile['gender'];
    }
    if (Array.isArray(body.slots)) {
      const slots = (body.slots as unknown[])
        .map((s) => {
          const obj = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
          const day = Math.round(num(obj.day, 1));
          const time = str(obj.time, 5);
          return { day: day === 0 ? 0 : 1, time };
        })
        .filter((s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s.time))
        .slice(0, 6);
      if (slots.length) profile.slots = slots;
    }
    if (typeof body.name === 'string') {
      const name = str(body.name, 80);
      if (name.length >= 2) account.name = name;
    }
    if (profile.status === 'rejected') {
      profile.status = 'pending';
      profile.submittedAt = nowIso();
      profile.rejectionReason = undefined;
      profile.reviewedAt = undefined;
    }
    return { profile: publicProfile(db, profile, true) };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok({ profile: result.profile });
}

async function handleCounselorDocument(body: Record<string, unknown>): Promise<Response> {
  const auth = await requireUser(['counselor']);
  if (auth.error) return auth.error;
  const user = auth.user!;
  const name = str(body.name, 120);
  const type = str(body.type, 20) === 'cv' ? 'cv' : 'license';
  const size = Math.max(1000, Math.round(num(body.size, 180_000)));
  if (name.length < 3) return fail(400, 'Choose a document to upload.');
  const result = updateDb((db) => {
    const profile = db.counselors.find((c) => c.userId === user.id);
    if (!profile) return { error: 'Counselor profile not found.', status: 404 };
    if (profile.documents.length >= 10) return { error: 'You can upload up to 10 documents.', status: 400 };
    profile.documents.push({ id: uid('doc'), name: name.slice(0, 120), type, size, uploadedAt: nowIso() });
    if (profile.status === 'rejected') {
      profile.status = 'pending';
      profile.submittedAt = nowIso();
      profile.rejectionReason = undefined;
    }
    return { documents: profile.documents, status: profile.status };
  });
  if ('error' in result) return fail(result.status as number, result.error as string);
  return ok(result, 201);
}

// ---------------------------------------------------------------------------
// Admin panel
// ---------------------------------------------------------------------------

function apiError(error: unknown): Response {
  console.error('[lumen api]', error);
  return fail(500, 'Something went wrong on our side. Please try again.');
}

export async function handleApi(req: Request, method: string, segments: string[]): Promise<Response> {
  try {
    const [a, b, c, d] = segments;
    const url = new URL(req.url);
    const body = method === 'GET' ? {} : await readBody(req);

    // ---------------- Auth ----------------
    if (a === 'auth') {
      if (b === 'login' && method === 'POST') return handleLogin(body);
      if (b === 'signup' && method === 'POST') return handleClientSignup(body);
      if (b === 'counselor-apply' && method === 'POST') return handleCounselorApply(body);
      if (b === 'forgot' && method === 'POST') return handleForgot(body);
      if (b === 'reset' && method === 'POST') return handleReset(body);
      if (b === 'logout' && method === 'POST') {
        const token = await getSessionToken();
        destroySession(token);
        await clearSessionCookie();
        return ok({ ok: true });
      }
      if (b === 'me' && method === 'GET') {
        const user = await getCurrentUser();
        if (!user) return fail(401, 'Not signed in.');
        const db = readDb();
        const profile = user.role === 'counselor' ? db.counselors.find((x) => x.userId === user.id) : undefined;
        return ok({ user: sanitizeUser(user), counselor: profile ? publicProfile(db, profile, true) : undefined });
      }
      if (b === 'me' && method === 'PATCH') {
        const auth = await requireUser();
        if (auth.error) return auth.error;
        const user = auth.user!;
        const result = updateDb((db) => {
          const u = db.users.find((x) => x.id === user.id);
          if (!u) return { error: 'Account not found.', status: 404 };
          if (u.role === 'client' && typeof body.nickname === 'string') {
            const nickname = str(body.nickname, 24).replace(/^@+/, '');
            if (!/^[A-Za-z0-9_]{3,20}$/.test(nickname)) {
              return { error: 'Nickname must be 3–20 characters using letters, numbers or underscores.', status: 400 };
            }
            if (db.users.some((x) => x.id !== u.id && x.nickname && x.nickname.toLowerCase() === nickname.toLowerCase())) {
              return { error: 'That nickname is already taken. Please choose another one.', status: 409 };
            }
            u.nickname = nickname;
          }
          if (LANGS.includes(body.lang as Lang)) u.lang = body.lang as Lang;
          if (typeof body.lowData === 'boolean') u.lowData = body.lowData;
          if (typeof body.remindersEnabled === 'boolean') u.remindersEnabled = body.remindersEnabled;
          return { user: sanitizeUser(u) };
        });
        if ('error' in result) return fail(result.status as number, result.error as string);
        return ok({ user: result.user });
      }
    }

    // ---------------- Public catalogue ----------------
    if (a === 'categories' && method === 'GET') {
      return ok({ categories: readDb().categories });
    }

    if (a === 'specialists' && method === 'GET') {
      const db = readDb();
      const category = url.searchParams.get('category') || '';
      const lang = url.searchParams.get('lang') || '';
      const q = (url.searchParams.get('q') || '').trim().toLowerCase();
      const maxPrice = Number(url.searchParams.get('maxPrice') || '0');
      const minRating = Number(url.searchParams.get('minRating') || '0');
      let list = db.counselors.filter((c) => c.status === 'verified').map((c) => stripDocs(publicCounselor(db, c)));
      if (category && category !== 'all') list = list.filter((c) => c.categories.includes(category));
      if (lang) list = list.filter((c) => c.languages.includes(lang as Lang));
      if (maxPrice > 0) list = list.filter((c) => c.price <= maxPrice);
      if (minRating > 0) list = list.filter((c) => c.rating >= minRating);
      if (q) {
        list = list.filter((c) => `${c.name} ${c.bio} ${c.categories.join(' ')}`.toLowerCase().includes(q));
      }
      list.sort((x, y) => y.rating - x.rating || y.reviews - x.reviews);
      return ok({ specialists: list, categories: db.categories });
    }

    // ---------------- Client guidance ----------------
    if (a === 'ai' && b === 'conversation' && method === 'GET') {
      const auth = await requireUser(['client']);
      if (auth.error) return auth.error;
      const user = auth.user!;
      const categoryId = url.searchParams.get('category') || '';
      const db = readDb();
      const category = db.categories.find((x) => x.id === categoryId);
      if (!category) return fail(404, 'Category not found.');
      const existing = db.conversations
        .filter((x) => x.clientId === user.id && x.categoryId === category.id)
        .sort((x, y) => y.updatedAt.localeCompare(x.updatedAt))[0];
      let conversation = existing;
      if (!conversation) {
        const lang = (user.lang || 'en') as Lang;
        const now = nowIso();
        conversation = { id: uid('conv'), clientId: user.id, categoryId: category.id, lang, videoPaid: false, createdAt: now, updatedAt: now };
        const welcome = welcomeMessage(lang, `@${displayNick(user)}`, category);
        const welcomeMsg = { id: uid('msg'), conversationId: conversation.id, role: 'ai' as const, text: welcome, createdAt: now };
        updateDb((dd) => {
          dd.conversations.push(conversation!);
          dd.messages.push(welcomeMsg);
        });
      }
      const fresh = readDb();
      return ok(clientAiPayload(fresh, user, conversation.id));
    }

    if (a === 'ai' && b === 'messages' && method === 'POST') return handleAiMessage(body);
    if (a === 'ai' && b === 'video' && method === 'POST') return handleAiVideo(body);

    // ---------------- Summaries ----------------
    if (a === 'summaries' && !b && method === 'GET') {
      const auth = await requireUser(['client']);
      if (auth.error) return auth.error;
      const user = auth.user!;
      const list = readDb()
        .summaries.filter((s) => s.clientId === user.id)
        .sort((x, y) => y.updatedAt.localeCompare(x.updatedAt));
      return ok({ summaries: list });
    }
    if (a === 'summaries' && b && method === 'PATCH' && !c) return handleSummaryEdit(b, body);
    if (a === 'summaries' && b && c === 'approve' && method === 'POST') return handleSummaryApprove(b);

    // ---------------- Bookings ----------------
    if (a === 'bookings' && !b && method === 'POST') return handleCreateBooking(body);
    if (a === 'bookings' && !b && method === 'GET') {
      const auth = await requireUser();
      if (auth.error) return auth.error;
      const user = auth.user!;
      const db = readDb();
      let list = db.bookings;
      if (user.role === 'client') list = list.filter((x) => x.clientId === user.id);
      else if (user.role === 'counselor') list = list.filter((x) => x.counselorId === user.id);
      return ok({ bookings: [...list].sort(sortBookings).map((x) => bookingView(db, x)) });
    }
    if (a === 'bookings' && b && !c && method === 'GET') return handleBookingDetail(b);
    if (a === 'bookings' && b && !c && method === 'PATCH') return handleBookingUpdate(b, body);
    if (a === 'bookings' && b && c === 'messages' && method === 'POST') return handleBookingMessage(b, body);

    // ---------------- Progress & goals ----------------
    if (a === 'progress' && method === 'GET') return handleProgress();
    if (a === 'goals' && !b && method === 'POST') return handleGoalCreate(body);
    if (a === 'goals' && b && method === 'PATCH') return handleGoalUpdate(b, body);

    // ---------------- Circles ----------------
    if (a === 'circles' && !b && method === 'GET') {
      const auth = await requireUser(['client', 'admin']);
      if (auth.error) return auth.error;
      const user = auth.user!;
      const db = readDb();
      if (user.role === 'admin') {
        return ok({
          circles: db.circles.map((x) => ({
            ...circleView(db, x),
            messageCount: db.circleMessages.filter((m) => m.circleId === x.id && !m.hidden).length,
          })),
        });
      }
      const list = db.circles
        .filter((x) => x.active)
        .map((x) => ({ ...circleView(db, x), messageCount: visibleMessages(db, x.id).length }));
      return ok({ circles: list });
    }
    if (a === 'circles' && b && !c && method === 'GET') {
      const auth = await requireUser(['client', 'admin']);
      if (auth.error) return auth.error;
      const db = readDb();
      const circle = db.circles.find((x) => x.id === b);
      if (!circle) return fail(404, 'Circle not found.');
      return ok({ circle: circleView(db, circle), messages: visibleMessages(db, b) });
    }
    if (a === 'circles' && b && c === 'messages' && method === 'POST') return handleCirclePost(b, body);
    if (a === 'circles' && b && c === 'report' && method === 'POST') return handleCircleReport(b, body);

    // ---------------- Counselor portal ----------------
    if (a === 'counselor' && b === 'overview' && method === 'GET') {
      const auth = await requireUser(['counselor']);
      if (auth.error) return auth.error;
      const data = counselorOverview(readDb(), auth.user!);
      if (!data) return fail(404, 'Counselor profile not found.');
      return ok(data);
    }
    if (a === 'counselor' && b === 'notes' && method === 'POST') return handleCounselorNotes(body);
    if (a === 'counselor' && b === 'profile' && method === 'PATCH') return handleCounselorProfile(body);
    if (a === 'counselor' && b === 'documents' && method === 'POST') return handleCounselorDocument(body);

    // ---------------- Admin ----------------
    if (a === 'admin') {
      const auth = await requireUser(['admin']);
      if (auth.error) return auth.error;

      if (b === 'overview' && method === 'GET') {
        const db = readDb();
        const thisMonth = monthKey(nowIso());
        const monthPayments = db.payments.filter((p) => monthKey(p.createdAt) === thisMonth);
        const sessionRevenue = monthPayments.filter((p) => p.type === 'session').reduce((sum, p) => sum + p.amount, 0);
        const aiVideoRevenue = monthPayments.filter((p) => p.type === 'ai_video').reduce((sum, p) => sum + p.amount, 0);
        const pending = db.counselors
          .filter((x) => x.status === 'pending')
          .sort((x, y) => x.submittedAt.localeCompare(y.submittedAt))
          .map((x) => ({ ...publicProfile(db, x, true), email: db.users.find((u) => u.id === x.userId)?.email || '' }));
        const recentReviewed = db.counselors
          .filter((x) => x.status !== 'pending' && x.reviewedAt)
          .sort((x, y) => (y.reviewedAt || '').localeCompare(x.reviewedAt || ''))
          .slice(0, 6)
          .map((x) => ({ ...publicProfile(db, x, true), email: db.users.find((u) => u.id === x.userId)?.email || '' }));
        const verified = db.counselors.filter((x) => x.status === 'verified');
        const payments = [...db.payments]
          .sort((x, y) => y.createdAt.localeCompare(x.createdAt))
          .slice(0, 40)
          .map((p) => {
            const u = db.users.find((x) => x.id === p.userId);
            return { ...p, userName: u?.name || 'User', userEmail: u?.email || '', role: u?.role || 'client' };
          });
        const circles = db.circles.map((x) => ({
          ...circleView(db, x),
          messageCount: db.circleMessages.filter((m) => m.circleId === x.id && !m.hidden).length,
        }));
        const categories = db.categories.map((cat) => ({
          ...cat,
          counselorCount: verified.filter((x) => x.categories.includes(cat.id)).length,
          circleCount: db.circles.filter((x) => x.categoryId === cat.id).length,
        }));
        const reports = [...db.reports]
          .sort((x, y) => (x.status === y.status ? y.createdAt.localeCompare(x.createdAt) : x.status === 'open' ? -1 : 1))
          .map((r) => {
            const msg = db.circleMessages.find((m) => m.id === r.messageId);
            const circle = db.circles.find((c) => c.id === r.circleId);
            const reporter = db.users.find((u) => u.id === r.reporterId);
            return {
              ...r,
              circleName: circle?.name || 'Circle',
              author: msg?.author || '@member',
              text: msg?.text || '(message removed)',
              removed: Boolean(msg?.hidden),
              reporter: reporter ? clientDisplayName(reporter) : 'Client',
            };
          });
        return ok({
          stats: {
            pendingCount: pending.length,
            verifiedCount: verified.length,
            rejectedCount: db.counselors.filter((x) => x.status === 'rejected').length,
            monthlyRevenue: sessionRevenue + aiVideoRevenue,
            sessionRevenue,
            aiVideoRevenue,
            totalSessions: db.bookings.filter((x) => x.status !== 'cancelled').length,
            openReports: db.reports.filter((x) => x.status === 'open').length,
          },
          queue: pending,
          recentReviewed,
          categories,
          circles,
          payments,
          reports,
        });
      }

      if (b === 'counselors' && c && d === 'decision' && method === 'POST') {
        const decision = str(body.decision, 12);
        const reason = str(body.reason, 240);
        if (!['approve', 'decline'].includes(decision)) return fail(400, 'Decision must be approve or decline.');
        const result = updateDb((db) => {
          const profile = db.counselors.find((x) => x.userId === c);
          if (!profile) return { error: 'Counselor not found.', status: 404 };
          if (profile.status !== 'pending') return { error: 'This application was already reviewed.', status: 409 };
          profile.status = decision === 'approve' ? 'verified' : 'rejected';
          profile.reviewedAt = nowIso();
          profile.rejectionReason = decision === 'decline' ? reason || 'Credentials could not be verified.' : undefined;
          return { profile: publicProfile(db, profile, true) };
        });
        if ('error' in result) return fail(result.status as number, result.error as string);
        return ok({ profile: result.profile, message: decision === 'approve' ? 'Counselor approved and added to the verified directory.' : 'Application declined and the applicant was notified.' });
      }

      if (b === 'categories' && method === 'POST') {
        const name = str(body.name, 50);
        if (name.length < 2) return fail(400, 'Enter a category name.');
        const result = updateDb((db) => {
          const id = slugify(name) || uid('cat');
          if (db.categories.some((x) => x.id === id || x.name.toLowerCase() === name.toLowerCase())) {
            return { error: 'That category already exists.', status: 409 };
          }
          const subareas = Array.isArray(body.subareas)
            ? (body.subareas as unknown[]).map((s) => str(s, 60)).filter(Boolean).slice(0, 8)
            : [];
          const cat = { id, name, nameFr: name, namePidgin: name, subareas };
          db.categories.push(cat);
          return { category: cat };
        });
        if ('error' in result) return fail(result.status as number, result.error as string);
        return ok(result, 201);
      }

      if (b === 'circles' && !c && method === 'POST') {
        const name = str(body.name, 90);
        const categoryId = str(body.categoryId, 40);
        const moderator = str(body.moderator, 40) || '@Moderator_Lumen';
        const languages = str(body.languages, 30) || 'EN / FR';
        if (name.length < 4) return fail(400, 'Enter a circle name.');
        const result = updateDb((db) => {
          if (!db.categories.some((x) => x.id === categoryId)) return { error: 'Choose a valid category.', status: 400 };
          const circle: Circle = {
            id: uid('cir'),
            categoryId,
            name,
            moderator: moderator.startsWith('@') ? moderator : `@${moderator}`,
            languages,
            activeBase: 1,
            active: true,
            createdAt: nowIso(),
          };
          db.circles.push(circle);
          db.circleMessages.push({
            id: uid('cm'),
            circleId: circle.id,
            author: circle.moderator,
            role: 'moderator',
            isGuide: true,
            text: `Welcome to “${name}”. This is a respectful, confidential space moderated by ${circle.moderator}. Share only what feels safe to share.`,
            createdAt: nowIso(),
          });
          return { circle: circleView(db, circle) };
        });
        if ('error' in result) return fail(result.status as number, result.error as string);
        return ok(result, 201);
      }

      if (b === 'circles' && c && method === 'PATCH') {
        const active = bool(body.active);
        const result = updateDb((db) => {
          const circle = db.circles.find((x) => x.id === c);
          if (!circle) return { error: 'Circle not found.', status: 404 };
          circle.active = active;
          return { circle: circleView(db, circle) };
        });
        if ('error' in result) return fail(result.status as number, result.error as string);
        return ok(result);
      }

      if (b === 'reports' && c && method === 'PATCH') {
        const action = str(body.action, 12);
        const result = updateDb((db) => {
          const report = db.reports.find((x) => x.id === c);
          if (!report) return { error: 'Report not found.', status: 404 };
          report.status = 'resolved';
          if (action === 'remove') {
            const msg = db.circleMessages.find((m) => m.id === report.messageId);
            if (msg) msg.hidden = true;
          }
          return { ok: true };
        });
        if ('error' in result) return fail(result.status as number, result.error as string);
        return ok(result);
      }
    }

    return fail(404, 'Endpoint not found.');
  } catch (error) {
    return apiError(error);
  }
}

export function _testHelpers() {
  return { categoryName, formatHm, langLabel, clientDisplayName, slotToIso };
}
