# Lumen — AI-powered guidance & counseling platform

Group 2 · 2026. Lumen walks a person from their first honest AI conversation to real-world progress with verified specialists: private AI first-support in English, French or Pidgin, an AI-drafted Case Summary that is shared only after explicit client consent, verified counselors, paid sessions over Jitsi video or low-data chat, anonymous peer circles, and a progress timeline.

Built with **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4**. Ships with a dependency-free JSON data store and a deterministic local AI engine so the whole product runs out of the box with zero external accounts; every integration point for Supabase / an AI provider / Jitsi is isolated behind a small module.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000 (development)
# or
npm run build && npm start   # production build on http://localhost:3000
```

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run reset` | Clears `data/db.json`. The next request re-seeds the demo data (fresh bookings, circles, queues). |
| `npm test` | Runs the 14 end-to-end API suites (`tests/api.test.ts`) against a running server on `http://localhost:3000` (override with `BASE_URL`). Reset the data first for a clean run. |

## Demo accounts

Open `/` and use the **Demo accounts** buttons on the sign-in card, or type the credentials. Every demo account uses the password **`Lumen123!`**.

| Role | Email | Notes |
| --- | --- | --- |
| Client | `client@lumen.app` | Real name hidden everywhere; appears as **@QuietRiver**. Seeded AI conversation, approved summary `LM-204`, goals, sessions and circles. |
| Counselor (verified) | `amara@lumen.app` | Dr. Amara Okafor — full portal access, verified badge. |
| Counselor (pending) | `chidi@lumen.app` | Dr. Chidi Nwosu — sits in the admin verification queue; portal shows the pending state only. |
| Administrator | `admin@lumen.app` | Stats, verification queue, categories & circles, payments, safety reports. |

Counselors and administrators sign in with **email + password + TOTP 2FA**. In demo mode the 2FA screen shows the current 6-digit code and a **Use this code** button; set `LUMEN_DEMO_MODE=false` to hide the code (then use any TOTP authenticator with the seeded secret from `src/lib/seed.ts`). Pending counselors can also be approved/declined live from the admin queue, and new accounts can be created with **Create client account**, **Apply as counselor** and **Forgot password** on the sign-in screen.

## What's inside

**Client workspace**
- **AI Guidance** — first-support chat in EN / FR / Pidgin with type or speak (Web Speech API where available), crisis detection with emergency resources, topic selection across the counseling categories, and a low-data text-only mode (`Low-data` toggle in the header). The AI drafts a **Case Summary** (main concern, background, urgency) that the client can edit and must explicitly **approve before sharing**; approved summaries become read-only, and any later AI update to them revokes consent. Paid **AI Video** calls are billed $4/session (blocked in low-data mode).
- **Specialists** — verified directory with search, category, language, price and rating filters, deep links (`/specialists?counselor=…&category=…`), booking with slot picker, **Jitsi video** (`meet.jit.si/lumen-…`) or **low-data chat** channel, optional attachment of the approved Case Summary (only consent-approved summaries are accepted server-side), and a simulated payment step.
- **Session room** (`/room/[bookingId]`) — Jitsi video iframe or low-data chat, approved summary recap, live session chat, and counselor controls to complete or cancel a confirmed session.
- **Anonymous Circles** — peer circles with a human moderator, posting under the private nickname, spam/rude-word filters, automatic crisis escalation to the moderator, and reporting.
- **My Progress** — goals with steps and progress bars, upcoming sessions with join / reschedule, counselor follow-up notes on the timeline, and reminders.

**Counselor Portal**
- Pending-state screen with application checklist until an admin approves the account.
- Clients & Bookings: upcoming/today sessions, consent-approved case summaries only, join session room, and continuity notes that are shared to the client's My Progress timeline.
- My Credentials: public profile (bio, price, years, categories, languages, slot editor) and proof documents; editing a declined application re-submits it as pending.

**Admin Panel**
- Verification queue with Approve / Decline (reason required) and recent decisions.
- Categories & Circles: add categories with sub-areas, create/pause peer circles and assign moderators.
- Payments & Safety: revenue stats, payment ledger, and safety reports with **Dismiss** or **Remove message**.

## Architecture

```
src/
  app/                     App Router pages (server components, role-gated layouts)
    page.tsx               Sign-in / signup / counselor application / forgot password
    (client)/…             /guidance, /specialists, /circles, /progress
    counselor/…            /counselor, /counselor/credentials
    admin/…                /admin, /admin/categories, /admin/payments
    room/[bookingId]/      Private session room
    api/[...path]/route.ts Single catch-all route → src/lib/api.ts
  components/              Client views (auth, workspace shell, guidance, specialists, circles, progress, counselor, admin, room)
  lib/
    api.ts                 All REST handlers + role-based access control
    auth.ts                scrypt passwords, opaque session tokens, HttpOnly cookie
    totp.ts                RFC 6238 TOTP for staff 2FA
    ai.ts                  Multilingual guidance engine (+ optional remote model)
    seed.ts                Demo data (users, counselors, conversations, bookings, circles…)
    store.ts               JSON document store (readDb / updateDb / writeDb)
    types.ts               Shared domain types
    i18n.ts                EN / FR / Pidgin UI strings
data/db.json               Runtime data (git-ignored, re-seeded on first request)
tests/api.test.ts          Node test runner suites against the HTTP API
scripts/reset.mjs          Clears the data store
```

- **Auth & roles** — every API handler calls `requireUser(roles)`; unauthenticated requests get `401`, cross-role access `403`. Server layouts redirect each role to its own workspace.
- **Consent-gated sharing** — bookings and the session room only receive a summary when `consent === true`; booking with an unapproved summary is rejected with `409`.
- **Low-data mode** — stored per user; hides avatars, disables video (AI video and specialist video), forces low-data chat.
- **AI provider** — without `AI_API_KEY` the built-in engine in `src/lib/ai.ts` answers (deterministic, works offline, understands EN/FR/Pidgin crisis & urgency signals). With `AI_API_KEY` set, it is used as the remote model.
- **Jitsi** — rooms are plain `https://meet.jit.si/…` URLs, embedded in the room page; no API key needed.

## Environment variables

Copy `.env.example` to `.env.local` when you need to override defaults:

| Variable | Default | Purpose |
| --- | --- | --- |
| `AI_API_KEY` | _(empty)_ | Enables the remote OpenAI-compatible model for Lumen AI. |
| `AI_BASE_URL` | `https://api.openai.com/v1` | Base URL for the remote model. |
| `AI_MODEL` | `gpt-4o-mini` | Model name. |
| `COOKIE_SECURE` | `false` | Set to `true` behind HTTPS so the session cookie is `Secure`. |
| `LUMEN_DATA_DIR` | `./data` | Where `db.json` lives. |
| `LUMEN_DEMO_MODE` | _(on)_ | Set to `false` to stop returning the demo TOTP code in API responses and on the 2FA screen. |

## Production notes

- **Supabase** — the data layer is four functions in `src/lib/store.ts` (`readDb`, `writeDb`, `updateDb`, `resetDb`) over the shapes in `src/lib/types.ts`; swap them for Supabase Postgres + Row Level Security to go multi-instance (the role rules in `src/lib/api.ts` map directly to RLS policies).
- **Deploy** — the app deploys to Vercel as-is (`npm run build`). Set the environment variables above, serve over HTTPS, and set `COOKIE_SECURE=true`.
- **Tests** — `tests/api.test.ts` exercises auth/RBAC, 2FA, AI guidance, consent gating, booking & payments, counselor notes, circles moderation, admin verification, categories/circles/reports, signup/privacy/low-data/password reset, and directory filters.
