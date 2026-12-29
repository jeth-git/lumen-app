import { test } from 'node:test';
import assert from 'node:assert/strict';

/**
 * End-to-end API tests. Run against a freshly reset server:
 *   npm run reset && npm run dev      (or: npm run build && npm start)
 *   npm test
 * The suite mutates the demo data store, so reset afterwards if you want a clean demo.
 */

const BASE = process.env.BASE_URL || 'http://localhost:3000';
const PASSWORD = 'Lumen123!';

type Json = any;

class Session {
  cookie = '';

  async req(path: string, opts: { method?: string; body?: unknown } = {}): Promise<{ status: number; data: Json }> {
    const res = await fetch(`${BASE}/api/${path}`, {
      method: opts.method || 'GET',
      headers: {
        'content-type': 'application/json',
        ...(this.cookie ? { cookie: this.cookie } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const match = /lumen_session=[^;]+/.exec(setCookie);
      if (match) this.cookie = match[0];
    }
    let data: Json = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }
    return { status: res.status, data };
  }

  get(path: string) {
    return this.req(path);
  }
  post(path: string, body: unknown = {}) {
    return this.req(path, { method: 'POST', body });
  }
  patch(path: string, body: unknown = {}) {
    return this.req(path, { method: 'PATCH', body });
  }
}

async function loginClient(s: Session, email: string, password = PASSWORD): Promise<Json> {
  const res = await s.post('auth/login', { email, password, role: 'client' });
  assert.equal(res.status, 200, `client login failed for ${email}: ${JSON.stringify(res.data)}`);
  assert.ok(res.data.user, 'login should return a user');
  return res.data.user;
}

async function loginStaff(s: Session, email: string, role: 'counselor' | 'admin', password = PASSWORD): Promise<Json> {
  const first = await s.post('auth/login', { email, password, role });
  assert.equal(first.status, 200, `first-factor login failed for ${email}: ${JSON.stringify(first.data)}`);
  assert.equal(first.data.requires2fa, true, 'staff login must require a 6-digit 2FA code');
  assert.ok(first.data.demoCode, 'demo mode should expose the current 2FA code');
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const code = attempt === 0 ? first.data.demoCode : (await s.post('auth/login', { email, password, role })).data.demoCode;
    const second = await s.post('auth/login', { email, password, role, code });
    if (second.status === 200) return second.data.user;
  }
  throw new Error(`2FA login failed for ${email}`);
}

// Shared state across the ordered scenario tests.
const guest = new Session();
const client = new Session();
const kwame = new Session();
const admin = new Session();
const chidi = new Session();

let clientUser: Json;
let bookingId = '';
let businessSummaryId = '';
let reportId = '';
let newCategoryId = '';
let newCircleId = '';

test('unauthenticated requests are rejected', async () => {
  assert.equal((await guest.get('auth/me')).status, 401);
  assert.equal((await guest.get('progress')).status, 401);
  assert.equal((await guest.get('summaries')).status, 401);
  assert.equal((await guest.get('bookings')).status, 401);
  assert.equal((await guest.get('bookings/bk_seed1')).status, 401);
  assert.equal((await guest.get('counselor/overview')).status, 401);
  assert.equal((await guest.get('admin/overview')).status, 401);
  assert.equal((await guest.get('circles')).status, 401);

  const wrong = await guest.post('auth/login', { email: 'client@lumen.app', password: 'not-the-password' });
  assert.equal(wrong.status, 401);

  const categories = await guest.get('categories');
  assert.equal(categories.status, 200);
  assert.equal(categories.data.categories.length, 8);
  assert.ok(categories.data.categories.every((c: Json) => Array.isArray(c.subareas) && c.subareas.length > 0));
});

test('role-scoped login with 2FA and strict role isolation', async () => {
  clientUser = await loginClient(client, 'client@lumen.app');
  assert.equal(clientUser.role, 'client');
  assert.equal(clientUser.nickname, 'QuietRiver');
  assert.equal(clientUser.passwordHash, undefined);

  const wrongRole = await new Session().post('auth/login', { email: 'client@lumen.app', password: PASSWORD, role: 'admin' });
  assert.equal(wrongRole.status, 401);

  // Staff cannot sign in without the second factor, and a bad code is rejected.
  const noCode = await new Session().post('auth/login', { email: 'amara@lumen.app', password: PASSWORD, role: 'counselor' });
  assert.equal(noCode.status, 200);
  assert.equal(noCode.data.requires2fa, true);
  assert.equal(noCode.data.user, undefined);
  const badCode = await new Session().post('auth/login', { email: 'amara@lumen.app', password: PASSWORD, role: 'counselor', code: 'abc123' });
  assert.equal(badCode.status, 401);
  assert.equal(badCode.data.requires2fa, true);

  const kwameUser = await loginStaff(kwame, 'kwame@lumen.app', 'counselor');
  assert.equal(kwameUser.role, 'counselor');
  await loginStaff(admin, 'admin@lumen.app', 'admin');
  await loginStaff(chidi, 'chidi@lumen.app', 'counselor');

  const me = await client.get('auth/me');
  assert.equal(me.status, 200);
  assert.equal(me.data.user.email, 'client@lumen.app');

  // Clients cannot reach counselor/admin endpoints.
  assert.equal((await client.get('counselor/overview')).status, 403);
  assert.equal((await client.get('admin/overview')).status, 403);
  assert.equal((await client.post('counselor/notes', { bookingId: 'bk_seed1', notes: 'nope' })).status, 403);
  assert.equal((await client.post('admin/counselors/u_chidi/decision', { decision: 'approve' })).status, 403);

  // Counselors cannot reach client/admin endpoints.
  assert.equal((await kwame.get('progress')).status, 403);
  assert.equal((await kwame.get('admin/overview')).status, 403);
  assert.equal((await kwame.post('goals', { title: 'Nope', categoryId: 'business' })).status, 403);
  assert.equal((await kwame.post('ai/messages', { conversationId: 'conv_204', text: 'hi' })).status, 403);

  // Admins cannot act as clients or counselors.
  assert.equal((await admin.get('progress')).status, 403);
  assert.equal((await admin.get('counselor/overview')).status, 403);
});

test('AI guidance: conversation, multilingual reply, draft summary, crisis escalation', async () => {
  const conv = await client.get('ai/conversation?category=academic');
  assert.equal(conv.status, 200);
  assert.equal(conv.data.conversation.id, 'conv_204');
  assert.equal(conv.data.summary.id, 'sum_204');
  assert.equal(conv.data.summary.consent, false);
  assert.ok(conv.data.messages.length >= 3);
  assert.ok(conv.data.specialists.length >= 1);
  assert.ok(conv.data.specialists.every((s: Json) => Array.isArray(s.documents) && s.documents.length === 0), 'public matches must not expose documents');

  const msg = await client.post('ai/messages', {
    conversationId: 'conv_204',
    text: 'I am weighing a junior IT support job now against applying for a scholarship abroad in September, and I feel guilty either way.',
  });
  assert.equal(msg.status, 200);
  assert.ok(typeof msg.data.reply === 'string' && msg.data.reply.length > 20);
  assert.equal(msg.data.messages.length, 2);
  assert.equal(msg.data.messages[0].role, 'user');
  assert.equal(msg.data.messages[1].role, 'ai');
  assert.equal(msg.data.crisis, false);
  assert.ok(msg.data.summary, 'a draft summary should exist');
  assert.equal(msg.data.summary.consent, false, 'AI updates must never auto-approve a summary');

  // Crisis language surfaces resources and escalates urgency.
  const crisis = await client.post('ai/messages', {
    conversationId: 'conv_204',
    text: 'Sometimes I feel so hopeless that I think about ending my life tonight.',
  });
  assert.equal(crisis.status, 200);
  assert.equal(crisis.data.crisis, true);
  assert.ok(Array.isArray(crisis.data.crisisResources) && crisis.data.crisisResources.length >= 2);
  assert.equal(crisis.data.summary.urgency, 'high');

  // Validation: empty text, foreign conversation.
  assert.equal((await client.post('ai/messages', { conversationId: 'conv_204', text: '   ' })).status, 400);
  assert.equal((await client.post('ai/messages', { conversationId: 'conv_211', text: 'hello' })).status, 404);
});

test('case summary: edit, explicit consent approval, immutable once approved', async () => {
  const list = await client.get('summaries');
  assert.equal(list.status, 200);
  const ids = list.data.summaries.map((s: Json) => s.id);
  assert.ok(ids.includes('sum_204') && ids.includes('sum_197') && ids.includes('sum_190'));
  assert.ok(list.data.summaries.every((s: Json) => s.clientId === clientUser.id));

  const edited = await client.patch('summaries/sum_204', {
    mainConcern: 'Choosing between a junior IT role now or a September scholarship abroad.',
    background: 'Finished a CS diploma last month. Wants a 12-month plan that supports family while preparing scholarship applications.',
    urgency: 'moderate',
  });
  assert.equal(edited.status, 200);
  assert.equal(edited.data.summary.mainConcern, 'Choosing between a junior IT role now or a September scholarship abroad.');
  assert.equal(edited.data.summary.urgency, 'moderate');
  assert.equal(edited.data.summary.consent, false);
  assert.equal(edited.data.summary.code, 'LM-204');

  assert.equal((await client.patch('summaries/sum_204', { mainConcern: 'x', background: 'y', urgency: 'low' })).status, 400);

  const approved = await client.post('summaries/sum_204/approve');
  assert.equal(approved.status, 200);
  assert.equal(approved.data.summary.consent, true);
  assert.ok(approved.data.summary.approvedAt);

  // Approved summaries are locked so consent cannot be silently widened.
  assert.equal(
    (await client.patch('summaries/sum_204', { mainConcern: 'Changed concern', background: 'Changed background', urgency: 'low' })).status,
    409,
  );

  // Another client cannot see or approve Maya's summary.
  const other = new Session();
  await loginClient(other, 'samuel@lumen.app');
  assert.equal((await other.post('summaries/sum_204/approve')).status, 404);
  const otherList = await other.get('summaries');
  assert.equal(otherList.status, 200);
  assert.ok(otherList.data.summaries.every((s: Json) => s.clientId !== clientUser.id));
});

test('booking enforces consent before sharing a summary', async () => {
  // A fresh category conversation produces a fresh, unapproved draft.
  const conv = await client.get('ai/conversation?category=business');
  assert.equal(conv.status, 200);
  const convId = conv.data.conversation.id;
  const msg = await client.post('ai/messages', {
    conversationId: convId,
    text: 'My three employees need paying next week but two shop clients have not settled their invoices yet.',
  });
  assert.equal(msg.status, 200);
  assert.ok(msg.data.summary, 'AI should draft a summary for the new conversation');
  assert.equal(msg.data.summary.consent, false);
  businessSummaryId = msg.data.summary.id;

  const blocked = await client.post('bookings', {
    counselorId: 'u_kwame',
    day: 1,
    time: '13:00',
    channel: 'video',
    shareSummary: true,
    summaryId: businessSummaryId,
  });
  assert.equal(blocked.status, 409, 'sharing an unapproved summary must be rejected');

  const created = await client.post('bookings', {
    counselorId: 'u_kwame',
    day: 1,
    time: '13:00',
    channel: 'video',
    shareSummary: true,
    summaryId: 'sum_204',
  });
  assert.equal(created.status, 201);
  const booking = created.data.booking;
  bookingId = booking.id;
  assert.equal(booking.status, 'confirmed');
  assert.equal(booking.summaryShared, true);
  assert.equal(booking.summaryCode, 'LM-204');
  assert.equal(booking.price, 22);
  assert.equal(booking.channel, 'video');
  assert.equal(booking.counselor.name, 'Kwame Asante');
  assert.ok(booking.code.startsWith('BK-'));

  // Same slot cannot be double-booked; pending counselors cannot be booked; bad slots rejected.
  const clash = await client.post('bookings', { counselorId: 'u_kwame', day: 1, time: '13:00', channel: 'chat' });
  assert.equal(clash.status, 409);
  const pending = await client.post('bookings', { counselorId: 'u_chidi', day: 1, time: '12:00', channel: 'chat' });
  assert.equal(pending.status, 404);
  const badSlot = await client.post('bookings', { counselorId: 'u_kwame', day: 0, time: '03:00', channel: 'chat' });
  assert.equal(badSlot.status, 400);

  const payments = await client.get('bookings');
  assert.equal(payments.status, 200);
  assert.ok(payments.data.bookings.some((b: Json) => b.id === bookingId));
});

test('counselor portal: consent-approved summary, continuity notes, room chat, reschedule, complete', async () => {
  const overview = await kwame.get('counselor/overview');
  assert.equal(overview.status, 200);
  assert.equal(overview.data.profile.status, 'verified');
  const row = overview.data.bookings.find((b: Json) => b.id === bookingId);
  assert.ok(row, 'counselor should see the new booking');
  assert.equal(row.summaryShared, true);
  assert.equal(row.summaryCode, 'LM-204');
  assert.equal(row.notes, '');

  // Counselor sees the consent-approved summary; an unrelated client does not.
  const detail = await kwame.get(`bookings/${bookingId}`);
  assert.equal(detail.status, 200);
  assert.equal(detail.data.viewerRole, 'counselor');
  assert.equal(detail.data.summary.code, 'LM-204');
  assert.equal(detail.data.summary.consent, true);
  assert.equal(detail.data.summary.sharedWith, 'u_kwame');
  assert.deepEqual(detail.data.messages, []);
  assert.ok(detail.data.roomUrl.startsWith('https://meet.jit.si/lumen-bk-'));
  assert.equal(detail.data.booking.notes, '');

  const other = new Session();
  await loginClient(other, 'samuel@lumen.app');
  assert.equal((await other.get(`bookings/${bookingId}`)).status, 404, 'other clients must not open this room');

  const own = await client.get(`bookings/${bookingId}`);
  assert.equal(own.status, 200);
  assert.equal(own.data.viewerRole, 'client');
  assert.equal(own.data.summary.code, 'LM-204');
  assert.equal(own.data.booking.notes, undefined);

  // A booking without a shared summary never exposes one (and other counselors stay locked out).
  const amara = new Session();
  await loginStaff(amara, 'amara@lumen.app', 'counselor');
  const unshared = await amara.get('bookings/bk_seed4');
  assert.equal(unshared.status, 200);
  assert.equal(unshared.data.summary, null);
  assert.equal((await amara.get(`bookings/${bookingId}`)).status, 404, 'counselors must not open other counselors’ rooms');

  // Notes save -> shared onto the client's progress timeline.
  const noteText = 'Explored a one-page cash plan: chase unpaid invoices first, then agree a payment plan for the supplier deposit.';
  assert.equal((await kwame.post('counselor/notes', { bookingId, notes: '' })).status, 400);
  const saved = await kwame.post('counselor/notes', { bookingId, notes: noteText });
  assert.equal(saved.status, 200);
  assert.equal(saved.data.booking.notes, noteText);

  const progress = await client.get('progress');
  assert.equal(progress.status, 200);
  const note = progress.data.notes.find((n: Json) => n.bookingId === bookingId);
  assert.ok(note, 'client progress should include the counselor note');
  assert.equal(note.text, noteText);
  assert.equal(note.counselorName, 'Kwame Asante');
  assert.ok(progress.data.bookings.some((b: Json) => b.id === bookingId), 'confirmed booking is listed as upcoming');

  // Session chat both ways + polling read.
  const m1 = await client.post(`bookings/${bookingId}/messages`, { text: 'Hello Kwame, I have the invoice list ready.' });
  assert.equal(m1.status, 200);
  assert.equal(m1.data.messages.length, 1);
  const m2 = await kwame.post(`bookings/${bookingId}/messages`, { text: 'Great — let us review it together.' });
  assert.equal(m2.status, 200);
  assert.equal(m2.data.messages.length, 2);
  assert.equal((await kwame.post(`bookings/${bookingId}/messages`, { text: '  ' })).status, 400);

  // Reschedule: only offered slots, only by the client.
  assert.equal((await kwame.patch(`bookings/${bookingId}`, { action: 'reschedule', day: 1, time: '09:00' })).status, 403);
  assert.equal((await client.patch(`bookings/${bookingId}`, { action: 'reschedule', day: 0, time: '03:00' })).status, 400);
  const moved = await client.patch(`bookings/${bookingId}`, { action: 'reschedule', day: 1, time: '09:00' });
  assert.equal(moved.status, 200);
  const movedAt = new Date(moved.data.booking.slot);
  assert.equal(movedAt.getHours(), 9);
  assert.equal(movedAt.getMinutes(), 0);

  // Complete: only the assigned counselor.
  assert.equal((await client.patch(`bookings/${bookingId}`, { action: 'complete' })).status, 403);
  const done = await kwame.patch(`bookings/${bookingId}`, { action: 'complete' });
  assert.equal(done.status, 200);
  assert.equal(done.data.booking.status, 'completed');

  const afterClose = await kwame.get(`bookings/${bookingId}`);
  assert.equal(afterClose.data.booking.status, 'completed');
  assert.equal(afterClose.data.messages.length, 2);
  assert.equal((await client.post(`bookings/${bookingId}/messages`, { text: 'One more thing' })).status, 409);
  assert.equal((await kwame.patch(`bookings/${bookingId}`, { action: 'complete' })).status, 409);
  assert.equal((await client.patch(`bookings/${bookingId}`, { action: 'cancel' })).status, 409, 'completed sessions cannot be cancelled');
});

test('pending counselor stays in the pending state until approved', async () => {
  const overview = await chidi.get('counselor/overview');
  assert.equal(overview.status, 200);
  assert.equal(overview.data.profile.status, 'pending');
  assert.equal(overview.data.bookings.length, 0);
  assert.equal(overview.data.todayCount, 0);
  assert.ok(overview.data.profile.documents.length >= 2);

  const blocked = await chidi.post('counselor/notes', { bookingId: 'bk_seed3', notes: 'Should not save while pending.' });
  assert.equal(blocked.status, 403);

  const profile = await chidi.patch('counselor/profile', {
    price: 19,
    languages: ['en', 'fr'],
    slots: [
      { day: 1, time: '12:00' },
      { day: 1, time: '16:00' },
    ],
    bio: 'Immigration and employment lawyer focused on young professionals and small traders.',
  });
  assert.equal(profile.status, 200);
  assert.equal(profile.data.profile.price, 19);
  assert.equal(profile.data.profile.status, 'pending');

  assert.equal((await chidi.patch('counselor/profile', { price: 999 })).status, 400);
  assert.equal((await chidi.patch('counselor/profile', { bio: 'too short' })).status, 400);

  const doc = await chidi.post('counselor/documents', { name: 'Immigration_Law_Cert.pdf', type: 'license', size: 250_000 });
  assert.equal(doc.status, 201);
  assert.equal(doc.data.status, 'pending');
  assert.equal(doc.data.documents.length, 3);
  assert.equal((await chidi.post('counselor/documents', { name: 'x' })).status, 400);
});

test('goals: create, toggle steps, add step, delete', async () => {
  const created = await client.post('goals', {
    title: 'Build a 3-month emergency fund',
    categoryId: 'financial',
    steps: ['Save $30 from first payday', 'Open a separate savings account'],
  });
  assert.equal(created.status, 201);
  const goal = created.data.goal;
  assert.equal(goal.steps.length, 2);
  assert.equal(goal.steps[0].done, false);

  const toggled = await client.patch(`goals/${goal.id}`, { action: 'toggle', stepId: goal.steps[0].id });
  assert.equal(toggled.status, 200);
  assert.equal(toggled.data.goal.steps[0].done, true);

  const added = await client.patch(`goals/${goal.id}`, { action: 'addStep', text: 'Review progress with Amina Sow' });
  assert.equal(added.status, 200);
  assert.equal(added.data.goal.steps.length, 3);

  assert.equal((await client.patch(`goals/${goal.id}`, { action: 'toggle', stepId: 'missing' })).status, 404);
  assert.equal((await client.post('goals', { title: 'No category', categoryId: 'nope' })).status, 400);

  const before = await client.get('progress');
  assert.ok(before.data.goals.some((g: Json) => g.id === goal.id));
  assert.equal(typeof before.data.remindersEnabled, 'boolean');

  const removed = await client.patch(`goals/${goal.id}`, { action: 'delete' });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.deleted, true);
  const after = await client.get('progress');
  assert.ok(!after.data.goals.some((g: Json) => g.id === goal.id));
});

test('anonymous circles: post, moderation filters, crisis moderator reply, report', async () => {
  const circles = await client.get('circles');
  assert.equal(circles.status, 200);
  assert.equal(circles.data.circles.length, 4);
  assert.ok(circles.data.circles.every((c: Json) => c.active === true && typeof c.activeCount === 'number'));

  const detail = await client.get('circles/cir_academic');
  assert.equal(detail.status, 200);
  assert.ok(detail.data.messages.length >= 3);
  assert.equal(detail.data.circle.id, 'cir_academic');

  const posted = await client.post('circles/cir_academic/messages', {
    text: 'Telling my parents my plan with real numbers helped them trust me.',
  });
  assert.equal(posted.status, 201);
  assert.equal(posted.data.messages.length, 1);
  assert.equal(posted.data.messages[0].author, '@QuietRiver');
  assert.equal(posted.data.messages[0].role, 'member');
  assert.ok(posted.data.all.some((m: Json) => m.id === posted.data.messages[0].id));

  // Spam / rude content is blocked with a 422.
  assert.equal((await client.post('circles/cir_financial/messages', { text: 'DM me on WhatsApp +237 699 88 77 66 for a quick loan' })).status, 422);
  assert.equal((await client.post('circles/cir_financial/messages', { text: 'You are all stupid and useless' })).status, 422);

  // Crisis post gets an immediate moderator reply.
  const crisis = await client.post('circles/cir_emotional/messages', { text: 'I feel like I want to kill myself tonight' });
  assert.equal(crisis.status, 201);
  assert.equal(crisis.data.messages.length, 2);
  assert.equal(crisis.data.messages[1].role, 'moderator');
  assert.ok(crisis.data.messages[1].author.startsWith('@Moderator'));

  // Report a message; it stays visible until an admin removes it.
  const report = await client.post('circles/cir_financial/report', { messageId: 'cm_5', reason: 'Test report for moderator review' });
  assert.equal(report.status, 200);
  assert.equal(report.data.ok, true);
  assert.equal((await client.post('circles/cir_financial/report', { messageId: 'missing' })).status, 404);

  const stillVisible = await client.get('circles/cir_financial');
  assert.ok(stillVisible.data.messages.some((m: Json) => m.id === 'cm_5'), 'reported message remains until reviewed');
});

test('admin verification queue: approve, decline, and directory visibility', async () => {
  const overview = await admin.get('admin/overview');
  assert.equal(overview.status, 200);
  const { stats, queue } = overview.data;
  assert.equal(stats.pendingCount, 3);
  assert.ok(queue.map((q: Json) => q.userId).join(',').includes('u_chidi'));
  assert.ok(queue.every((q: Json) => q.documents.length > 0 && q.email.includes('@')));
  assert.ok(queue.find((q: Json) => q.userId === 'u_chidi').email === 'chidi@lumen.app');
  assert.ok(stats.verifiedCount >= 9);
  assert.equal(stats.monthlyRevenue, stats.sessionRevenue + stats.aiVideoRevenue);
  assert.ok(stats.monthlyRevenue > 0);
  assert.ok(overview.data.payments.length >= 16);
  assert.ok(overview.data.payments.every((p: Json) => typeof p.userName === 'string' && typeof p.userEmail === 'string'));
  assert.ok(overview.data.categories.every((c: Json) => typeof c.counselorCount === 'number' && typeof c.circleCount === 'number'));
  assert.ok(overview.data.circles.every((c: Json) => typeof c.messageCount === 'number'));

  const report = overview.data.reports.find((r: Json) => r.reason === 'Test report for moderator review');
  assert.ok(report, 'new report should appear in the admin overview');
  assert.equal(report.status, 'open');
  assert.equal(report.circleName, 'Budgeting on an entry-level income');
  reportId = report.id;

  // Pending counselor is not in the public directory yet.
  const beforeLegal = await guest.get('specialists?category=legal');
  assert.ok(!beforeLegal.data.specialists.some((s: Json) => s.userId === 'u_chidi'));

  const approve = await admin.post('admin/counselors/u_chidi/decision', { decision: 'approve' });
  assert.equal(approve.status, 200);
  assert.equal(approve.data.profile.status, 'verified');
  assert.equal((await admin.post('admin/counselors/u_chidi/decision', { decision: 'approve' })).status, 409);

  const decline = await admin.post('admin/counselors/u_peter/decision', { decision: 'decline', reason: 'Licence document could not be verified.' });
  assert.equal(decline.status, 200);
  assert.equal(decline.data.profile.status, 'rejected');
  assert.equal(decline.data.profile.rejectionReason, 'Licence document could not be verified.');

  const legal = await guest.get('specialists?category=legal');
  assert.ok(legal.data.specialists.some((s: Json) => s.userId === 'u_chidi'), 'approved counselor appears in the directory');
  assert.equal(legal.data.specialists.find((s: Json) => s.userId === 'u_chidi').price, 19);
  const financial = await guest.get('specialists?category=financial');
  assert.ok(!financial.data.specialists.some((s: Json) => s.userId === 'u_peter'), 'declined counselor stays hidden');

  const after = await admin.get('admin/overview');
  assert.equal(after.data.stats.pendingCount, 1);
  assert.equal(after.data.stats.rejectedCount, 1);
  assert.ok(after.data.recentReviewed.some((r: Json) => r.userId === 'u_chidi' && r.status === 'verified'));

  // A declined counselor can update their file and re-enter the pending queue.
  const peter = new Session();
  await loginStaff(peter, 'peter@lumen.app', 'counselor');
  const peterOverview = await peter.get('counselor/overview');
  assert.equal(peterOverview.data.profile.status, 'rejected');
  assert.equal(peterOverview.data.profile.rejectionReason, 'Licence document could not be verified.');
  const peterDoc = await peter.post('counselor/documents', { name: 'CFA_Charter_Certificate_Scan.pdf', type: 'license', size: 410_000 });
  assert.equal(peterDoc.status, 201);
  assert.equal(peterDoc.data.status, 'pending');
  const reset = await admin.get('admin/overview');
  assert.equal(reset.data.stats.pendingCount, 2);
  assert.ok(reset.data.queue.some((q: Json) => q.userId === 'u_peter'));
});

test('admin manages categories, circles, and safety reports', async () => {
  const added = await admin.post('admin/categories', {
    name: 'Career & transitions',
    subareas: ['Career change', 'Interview anxiety', 'Retirement planning'],
  });
  assert.equal(added.status, 201);
  newCategoryId = added.data.category.id;
  assert.equal(added.data.category.subareas.length, 3);
  assert.equal((await admin.post('admin/categories', { name: 'Career & transitions' })).status, 409);
  assert.equal((await admin.post('admin/categories', { name: 'A' })).status, 400);

  const circle = await admin.post('admin/circles', {
    name: 'Career switchers circle',
    categoryId: newCategoryId,
    moderator: 'Moderator_Tess',
    languages: 'EN / FR',
  });
  assert.equal(circle.status, 201);
  newCircleId = circle.data.circle.id;
  assert.equal(circle.data.circle.moderator, '@Moderator_Tess');
  assert.equal(circle.data.circle.active, true);
  assert.equal((await admin.post('admin/circles', { name: 'Bad circle', categoryId: 'nope' })).status, 400);

  // New circle is live for clients with a welcome guide message from the moderator.
  const live = await client.get('circles');
  assert.ok(live.data.circles.some((c: Json) => c.id === newCircleId));
  const liveDetail = await client.get(`circles/${newCircleId}`);
  assert.equal(liveDetail.status, 200);
  assert.ok(liveDetail.data.messages.length >= 1);
  assert.equal(liveDetail.data.messages[0].role, 'moderator');
  assert.equal(liveDetail.data.messages[0].isGuide, true);

  // Pause hides it from clients.
  const paused = await admin.patch(`admin/circles/${newCircleId}`, { active: false });
  assert.equal(paused.status, 200);
  assert.equal(paused.data.circle.active, false);
  const hidden = await client.get('circles');
  assert.ok(!hidden.data.circles.some((c: Json) => c.id === newCircleId));
  assert.equal((await client.post(`circles/${newCircleId}/messages`, { text: 'Anyone here?' })).status, 409);

  // Remove the reported message: hidden from the circle and the report resolved.
  const removed = await admin.patch(`admin/reports/${reportId}`, { action: 'remove' });
  assert.equal(removed.status, 200);
  assert.equal(removed.data.ok, true);
  const overview = await admin.get('admin/overview');
  const report = overview.data.reports.find((r: Json) => r.id === reportId);
  assert.equal(report.status, 'resolved');
  assert.equal(report.removed, true);
  assert.ok(!overview.data.reports.some((r: Json) => r.status === 'open' && r.id === reportId));
  const circleAfter = await client.get('circles/cir_financial');
  assert.ok(!circleAfter.data.messages.some((m: Json) => m.id === 'cm_5'), 'removed message must be hidden');

  // Dismiss a report: message stays visible and report is resolved.
  const dismiss = await admin.patch('admin/reports/rep_1', { action: 'dismiss' });
  assert.equal(dismiss.status, 200);
  assert.equal((await admin.patch('admin/reports/missing', { action: 'dismiss' })).status, 404);
});

test('client signup, privacy nickname, low-data mode, paid AI video, password reset', async () => {
  const signup = new Session();
  const created = await signup.post('auth/signup', {
    name: 'Aline Forcha',
    email: 'aline@example.com',
    password: 'Password123!',
    nickname: 'BraveOtter',
    lang: 'fr',
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.user.role, 'client');
  assert.equal(created.data.user.nickname, 'BraveOtter');
  assert.equal(created.data.user.lang, 'fr');
  assert.equal(created.data.user.passwordHash, undefined);
  const userId = created.data.user.id;

  const me = await signup.get('auth/me');
  assert.equal(me.data.user.email, 'aline@example.com');
  assert.equal(me.data.user.twoFactorEnabled, false);

  assert.equal(
    (await new Session().post('auth/signup', { name: 'Clone', email: 'aline@example.com', password: 'Password123!' })).status,
    409,
  );
  assert.equal(
    (await new Session().post('auth/signup', { name: 'Clone', email: 'clone@example.com', password: 'Password123!', nickname: 'QuietRiver' })).status,
    409,
  );
  assert.equal((await new Session().post('auth/signup', { name: 'X', email: 'bad', password: 'short' })).status, 400);

  // Privacy defaults: no nickname provided -> generated handle, real name not used in circles.
  const anon = new Session();
  const anonSignup = await anon.post('auth/signup', { name: 'Real Person Name', email: 'anon@example.com', password: 'Password123!' });
  assert.equal(anonSignup.status, 201);
  assert.ok(anonSignup.data.user.nickname && anonSignup.data.user.nickname.length >= 3);

  // Preferences.
  const pref = await signup.patch('auth/me', { lowData: true, remindersEnabled: false });
  assert.equal(pref.status, 200);
  assert.equal(pref.data.user.lowData, true);
  assert.equal(pref.data.user.remindersEnabled, false);
  assert.equal((await signup.patch('auth/me', { nickname: 'x' })).status, 400);

  // French AI conversation is created on demand.
  const conv = await signup.get('ai/conversation?category=emotional');
  assert.equal(conv.status, 200);
  assert.equal(conv.data.conversation.lang, 'fr');
  assert.ok(conv.data.messages.length >= 1);
  const convId = conv.data.conversation.id;

  // Low-data mode blocks video for both AI and specialist sessions.
  assert.equal((await signup.post('ai/video', { conversationId: convId })).status, 400);
  const videoBooking = await signup.post('bookings', { counselorId: 'u_fatima', day: 1, time: '09:00', channel: 'video' });
  assert.equal(videoBooking.status, 400);
  const chatBooking = await signup.post('bookings', { counselorId: 'u_fatima', day: 1, time: '09:00', channel: 'chat' });
  assert.equal(chatBooking.status, 201);
  assert.equal(chatBooking.data.booking.channel, 'chat');

  // Turning low-data off unlocks the $4 AI video room (charge is idempotent).
  assert.equal((await signup.patch('auth/me', { lowData: false })).data.user.lowData, false);
  const video = await signup.post('ai/video', { conversationId: convId });
  assert.equal(video.status, 200);
  assert.equal(video.data.videoPaid, true);
  assert.equal(video.data.roomUrl, `https://meet.jit.si/lumen-ai-${convId}`);
  const again = await signup.post('ai/video', { conversationId: convId });
  assert.equal(again.status, 200);
  assert.equal(again.data.roomUrl, video.data.roomUrl);
  const adminOverview = await admin.get('admin/overview');
  assert.equal(adminOverview.data.payments.filter((p: Json) => p.userId === userId && p.type === 'ai_video' && p.amount === 4).length, 1);

  const otherConv = await anon.get('ai/conversation?category=financial');
  assert.equal((await signup.post('ai/video', { conversationId: otherConv.data.conversation.id })).status, 404, 'cannot unlock someone else’s conversation');

  // Forgot / reset password.
  const forgot = await signup.post('auth/forgot', { email: 'aline@example.com' });
  assert.equal(forgot.status, 200);
  assert.equal(forgot.data.demoCode.length, 6);
  assert.equal((await new Session().post('auth/forgot', { email: 'nobody@example.com' })).status, 200, 'no account enumeration');

  assert.equal((await new Session().post('auth/reset', { email: 'aline@example.com', code: '000000', password: 'NewSecret123!' })).status, 400);
  const reset = await new Session().post('auth/reset', { email: 'aline@example.com', code: forgot.data.demoCode, password: 'NewSecret123!' });
  assert.equal(reset.status, 200);
  assert.equal((await signup.get('auth/me')).status, 401, 'existing sessions are revoked after a reset');
  assert.equal((await new Session().post('auth/login', { email: 'aline@example.com', password: 'Password123!' })).status, 401);
  const relogin = new Session();
  const user = await loginClient(relogin, 'aline@example.com', 'NewSecret123!');
  assert.equal(user.id, userId);

  // Logout invalidates the session cookie.
  assert.equal((await relogin.post('auth/logout')).status, 200);
  assert.equal((await relogin.get('auth/me')).status, 401);
});

test('counselor application lands in the pending queue, then admin approval publishes it', async () => {
  const applicant = new Session();
  const applied = await applicant.post('auth/counselor-apply', {
    name: 'Dr. Ngozi Eze',
    email: 'ngozi@lumen.app',
    password: 'Password123!',
    categoryId: 'emotional',
    secondCategoryId: 'family',
    years: 6,
    price: 17,
    gender: 'female',
    languages: ['en', 'fr'],
    bio: 'Supportive counselor for students navigating anxiety, family expectations and life transitions.',
    documents: ['Counseling_License.pdf', 'CV.pdf'],
  });
  assert.equal(applied.status, 201);
  assert.equal(applied.data.user.role, 'counselor');
  assert.equal(applied.data.counselor.status, 'pending');
  assert.equal(applied.data.counselor.documents.length, 2);
  const newId = applied.data.user.id;

  assert.equal(
    (await new Session().post('auth/counselor-apply', {
      name: 'Bad Applicant',
      email: 'bad@lumen.app',
      password: 'Password123!',
      categoryId: 'nope',
      years: 2,
      price: 15,
      gender: 'male',
      languages: ['en'],
      bio: 'This bio is definitely long enough to pass validation.',
    })).status,
    400,
  );

  const overview = await applicant.get('counselor/overview');
  assert.equal(overview.status, 200);
  assert.equal(overview.data.profile.status, 'pending');
  assert.deepEqual(overview.data.bookings, []);

  const queue = await admin.get('admin/overview');
  assert.ok(queue.data.queue.some((q: Json) => q.userId === newId));

  const approved = await admin.post(`admin/counselors/${newId}/decision`, { decision: 'approve' });
  assert.equal(approved.status, 200);
  assert.equal(approved.data.profile.status, 'verified');

  const matches = await guest.get('specialists?category=family&lang=fr');
  const listed = matches.data.specialists.find((s: Json) => s.userId === newId);
  assert.ok(listed, 'approved applicant appears in filtered directory');
  assert.equal(listed.price, 17);
  assert.equal(listed.rating, 0);
});

test('specialist directory search and filters', async () => {
  const filtered = await guest.get('specialists?category=academic&maxPrice=20&minRating=4.8');
  assert.equal(filtered.status, 200);
  const list = filtered.data.specialists;
  assert.ok(list.length >= 2);
  assert.ok(list.every((s: Json) => s.categories.includes('academic') && s.price <= 20 && s.rating >= 4.8));
  assert.ok(list.some((s: Json) => s.userId === 'u_amara') && list.some((s: Json) => s.userId === 'u_jeanluc'));

  const french = await guest.get('specialists?lang=fr');
  assert.ok(french.data.specialists.length >= 5);
  assert.ok(french.data.specialists.every((s: Json) => s.languages.includes('fr')));

  const searched = await guest.get('specialists?q=immigration');
  assert.ok(searched.data.specialists.some((s: Json) => s.userId === 'u_chidi'));

  // Sorting: highest rated first.
  const all = await guest.get('specialists');
  const ratings = all.data.specialists.map((s: Json) => s.rating);
  assert.deepEqual(ratings, [...ratings].sort((a: number, b: number) => b - a));
  assert.ok(all.data.specialists.every((s: Json) => s.status === 'verified'));

  const categories = await guest.get('categories');
  assert.equal(categories.data.categories.length, 9);
  assert.ok(categories.data.categories.some((c: Json) => c.id === newCategoryId));
});
