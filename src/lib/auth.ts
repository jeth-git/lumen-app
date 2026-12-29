import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { readDb, updateDb } from './store';
import type { CounselorProfile, Lang, PublicCounselor, PublicUser, Role, User } from './types';

export const SESSION_COOKIE = 'lumen_session';
const SESSION_DAYS = 7;

export function sanitizeUser(user: User): PublicUser {
  return {
    id: user.id,
    role: user.role,
    name: user.name,
    email: user.email,
    nickname: user.nickname,
    avatar: user.avatar,
    lang: (user.lang || 'en') as Lang,
    lowData: Boolean(user.lowData),
    remindersEnabled: user.remindersEnabled !== false,
    plan: user.plan || 'Free plan',
    twoFactorEnabled: Boolean(user.twoFactorSecret),
  };
}

export function publicCounselor(db: { counselors: CounselorProfile[]; users: User[] }, profile: CounselorProfile): PublicCounselor {
  const user = db.users.find((u) => u.id === profile.userId);
  return {
    userId: profile.userId,
    name: user?.name || 'Counselor',
    avatar: user?.avatar,
    categories: profile.categories,
    bio: profile.bio,
    gender: profile.gender,
    languages: profile.languages,
    years: profile.years,
    price: profile.price,
    rating: profile.rating,
    reviews: profile.reviews,
    slots: profile.slots,
    status: profile.status,
    documents: profile.documents,
    submittedAt: profile.submittedAt,
    reviewedAt: profile.reviewedAt,
    rejectionReason: profile.rejectionReason,
  };
}

export function createSession(userId: string): string {
  const token = randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000).toISOString();
  updateDb((db) => {
    const now = Date.now();
    db.sessions = db.sessions.filter((s) => new Date(s.expiresAt).getTime() > now);
    db.sessions.push({ token, userId, expiresAt });
  });
  return token;
}

export function destroySession(token: string | undefined): void {
  if (!token) return;
  updateDb((db) => {
    db.sessions = db.sessions.filter((s) => s.token !== token);
  });
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 3600,
    secure: process.env.COOKIE_SECURE === 'true',
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
}

export async function getSessionToken(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value;
}

export async function getCurrentUser(): Promise<User | null> {
  const token = await getSessionToken();
  if (!token) return null;
  const db = readDb();
  const session = db.sessions.find((s) => s.token === token);
  if (!session) return null;
  if (new Date(session.expiresAt).getTime() < Date.now()) return null;
  return db.users.find((u) => u.id === session.userId) || null;
}

export async function requireUser(roles?: Role[]): Promise<{ user?: User; error?: Response }> {
  const user = await getCurrentUser();
  if (!user) {
    return { error: Response.json({ error: 'Please sign in to continue.' }, { status: 401 }) };
  }
  if (roles && !roles.includes(user.role)) {
    return { error: Response.json({ error: 'You do not have access to this area.' }, { status: 403 }) };
  }
  return { user };
}
