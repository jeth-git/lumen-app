export type Role = 'client' | 'counselor' | 'admin';
export type Lang = 'en' | 'fr' | 'pidgin';
export type Urgency = 'low' | 'moderate' | 'high';
export type CounselorStatus = 'pending' | 'verified' | 'rejected';
export type SessionChannel = 'video' | 'chat';
export type Gender = 'female' | 'male' | 'other';

export interface User {
  id: string;
  role: Role;
  name: string;
  email: string;
  passwordHash: string;
  nickname?: string;
  avatar?: string;
  title?: string;
  lang?: Lang;
  lowData?: boolean;
  remindersEnabled?: boolean;
  plan?: string;
  twoFactorSecret?: string;
  createdAt: string;
}

export interface CounselorDocument {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
}

export interface CounselorProfile {
  userId: string;
  categories: string[];
  bio: string;
  gender: Gender;
  languages: Lang[];
  years: number;
  price: number;
  rating: number;
  reviews: number;
  slots: { day: number; time: string }[];
  status: CounselorStatus;
  documents: CounselorDocument[];
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface Category {
  id: string;
  name: string;
  nameFr: string;
  namePidgin: string;
  subareas: string[];
}

export interface Conversation {
  id: string;
  clientId: string;
  categoryId: string;
  lang: Lang;
  videoPaid: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'ai';
  text: string;
  createdAt: string;
}

export interface Summary {
  id: string;
  code: string;
  conversationId: string;
  clientId: string;
  categoryId: string;
  mainConcern: string;
  background: string;
  urgency: Urgency;
  consent: boolean;
  sharedWith?: string;
  approvedAt?: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  code: string;
  clientId: string;
  counselorId: string;
  slot: string;
  durationMin: number;
  channel: SessionChannel;
  status: 'confirmed' | 'completed' | 'cancelled';
  summaryId?: string;
  notes?: string;
  notesUpdatedAt?: string;
  price: number;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  bookingId: string;
  sender: 'client' | 'counselor';
  text: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  userId: string;
  bookingId?: string;
  type: 'session' | 'ai_video';
  amount: number;
  status: 'paid';
  description: string;
  createdAt: string;
}

export interface GoalStep {
  id: string;
  text: string;
  done: boolean;
}

export interface Goal {
  id: string;
  clientId: string;
  categoryId: string;
  title: string;
  steps: GoalStep[];
  createdAt: string;
}

export interface Circle {
  id: string;
  categoryId: string;
  name: string;
  moderator: string;
  languages: string;
  activeBase: number;
  active: boolean;
  createdAt: string;
}

export interface CircleMessage {
  id: string;
  circleId: string;
  author: string;
  role: 'moderator' | 'member';
  isGuide?: boolean;
  text: string;
  createdAt: string;
  hidden?: boolean;
}

export interface Report {
  id: string;
  circleId: string;
  messageId: string;
  reporterId: string;
  reason: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface ResetCode {
  email: string;
  code: string;
  expiresAt: string;
}

export interface SessionRecord {
  token: string;
  userId: string;
  expiresAt: string;
}

export interface DB {
  meta: {
    summarySeq: number;
    bookingSeq: number;
  };
  users: User[];
  counselors: CounselorProfile[];
  categories: Category[];
  conversations: Conversation[];
  messages: Message[];
  summaries: Summary[];
  bookings: Booking[];
  bookingMessages: ChatMessage[];
  payments: Payment[];
  goals: Goal[];
  circles: Circle[];
  circleMessages: CircleMessage[];
  reports: Report[];
  resetCodes: ResetCode[];
  sessions: SessionRecord[];
}

export interface PublicUser {
  id: string;
  role: Role;
  name: string;
  email: string;
  nickname?: string;
  avatar?: string;
  title?: string;
  lang: Lang;
  lowData: boolean;
  remindersEnabled: boolean;
  plan: string;
  twoFactorEnabled: boolean;
}

export interface PublicCounselor {
  userId: string;
  name: string;
  avatar?: string;
  title?: string;
  categories: string[];
  bio: string;
  gender: Gender;
  languages: Lang[];
  years: number;
  price: number;
  rating: number;
  reviews: number;
  slots: { day: number; time: string }[];
  status: CounselorStatus;
  documents: CounselorDocument[];
  submittedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}
