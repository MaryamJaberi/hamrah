# Project Status — Hamrah / BodyDouble (`hamrah`)

Last verified: 2026-12-04 (against `main` at `84d8896`, by reading code, migrations and tests; nothing was built or run)

This file is the single home for "where the project stands". Details for coding agents (folder map, data model, security invariants, gap list G1–G15) stay in [spec/02-CURRENT-STATE.md](spec/02-CURRENT-STATE.md); the plan is in [spec/09-BUILD-PLAN.md](spec/09-BUILD-PLAN.md).

## What It Is

Hamrah ("همراه", companion) is a mobile-first, Persian-first web app (with a Capacitor mobile shell) for finding a real person to do things with: body-doubling focus sessions, skill/language exchange, mentorship, outings («بریم بیرون») and group meetups via one link («دورهمی», Dorehami). Product intent: [spec/00-CONCEPT.fa.md](spec/00-CONCEPT.fa.md) (source of truth), [spec/01-PRODUCT-BRIEF.md](spec/01-PRODUCT-BRIEF.md) (English), [docs/project-brief.fa.md](docs/project-brief.fa.md) (owner decisions).

## What Works Now

Evidence = files present on `main`. "Works" means the code exists and has tests; it was not re-run for this check.

| Area | Evidence |
|---|---|
| Email / SMS OTP login (Kavenegar for +98, Twilio otherwise), hashed OTP, rate limit | `app/login`, `app/api/auth/otp/*`, `lib/otp.ts`, `lib/sms.ts` |
| 3-step onboarding, profile, goals (manual progress) | `app/onboarding`, `app/(app)/profile`, `app/(app)/goals` |
| Discover with match score, requests, advanced search | `app/(app)/discover`, `app/(app)/search`, `lib/matching.ts` |
| Realtime 1:1 chat | `app/(app)/chat` |
| Focus room (single-user timer, check-in, checklist, prompt cards, Jitsi tab) | `app/(app)/room/[id]` |
| Reviews after a real session, report / block | `components/ReviewForm.tsx`, `components/SafetyMenu.tsx` |
| KYC (ID upload with admin review, or Persona) | `app/(app)/verify`, `app/api/kyc/*` |
| Mentorship: free, Stripe, Zarinpal | `app/(app)/mentors`, `app/(app)/u/[id]`, `app/api/payments/*` |
| Web push + native push (FCM) | `lib/push.ts`, `app/api/push/subscribe` |
| Admin console (dashboard, KYC, reports, users, payments) | `app/admin/*` |
| Data export / account delete | `app/api/account` |
| Outings «بریم بیرون» MO-1: conversational profile, group plans with invite link, time/activity/place votes, free OSM map (Leaflet), icebreakers, open invites, like-minded matching, mutual-reveal privacy | `app/(app)/out/*`, `lib/outings.ts`, `lib/places.ts`, migrations `010`–`012`, `supabase/tests/010_outings_test.sql`, `e2e/outings.spec.ts` |
| Dorehami «دورهمی» (module DH): one public link `/d/<code>`, 10-step form without an account, fair city/day/place suggestion, member prefill and quick mode, claim after sign-up, convert to an outing plan | `app/d/*`, `app/api/d/*`, `lib/dorehami/*`, migrations `020`–`024`, `supabase/tests/020_dorehami_test.sql`, `e2e/dorehami.spec.ts` ([spec/12-DOREHAMI.fa.md](spec/12-DOREHAMI.fa.md)) |
| Test bots for the test database | `supabase/seed/bots.sql`, `scripts/bots.mjs`, `e2e/bots.spec.ts` |
| CI: `npm ci` → typecheck → Playwright (mobile project) | `.github/workflows/ci.yml` (note: CI does not run `npm run build`) |

### Build-plan milestones ([spec/09-BUILD-PLAN.md](spec/09-BUILD-PLAN.md))

| Milestone | State | Why |
|---|---|---|
| M0 Baseline | **Mostly done, not confirmed** | AC4 friendly onboarding error is in `app/onboarding`; AC5/G15 two-way block fix + E2E test exist. Not confirmed: AC3 (`e2e/app.spec.ts` against a test Supabase project — spec/02 says it "still needs one run"), and there is no `supabase/tests/` runner script in `package.json`. |
| M1 Scheduling | Not started | No migration `004`; no schedule routes/specs. Screens designed only (`design/2026-11-screens/png/Schedule.png`). |
| M2 Shared room & progress | Not started | No migration `005`; room is still per-user. |
| M3 Exchange & matching v2 | Not started | No migration `006`. |
| M4 Together (groups/events) | Not started | No migration `007`; design `Together.png` only. |
| M5 Safety & i18n | Not started | No migration `008`; UI strings hard-coded Persian. |
| MO Outings | **MO-1 done** (on `main`); MO-2 not started | Migrations `010`–`012` present. |
| DH Dorehami (not in the 09 table) | **Built** | Migrations `020`–`024` present. |
| M6 Money & launch | Not started | No migration `009`; no Sentry/PostHog/rate limiting. |

## What Is Half-Done

- **M0**: see above — needs one confirmed green run of the logged-in E2E suite against a test Supabase project, and a runner for `supabase/tests/*.sql`.
- **Outings MO-2**: reminders (needs M1), post-outing safety check-in (needs M5), feedback, monthly recurring plans, AI profile builder (open question Q15). Screens exist in `design/2026-11-screens` (`OutReminder`, `OutFeedback`, `OutRecurring`).
- **Dorehami follow-ups** (from spec/12): reminders for guests, rewriting `lib/dorehami/engine.ts` (plain JS, `@ts-nocheck`) as React components, real travel times (9292/NS).
- **Still missing from the product** (moved here from the README's former «هنوز ساخته نشده» list): scheduled sessions + reminders (sessions only start "now"); events, groups and community; refunds and mentor payouts (Stripe Connect); global rate limiting and monitoring (Sentry/PostHog).
- **Waiting on Maryam** (from docs/project-brief.fa.md): approval of the test-database migration for PR #11; decision on buying the domain `hamrahapp.com`.

## Known Bugs / Security Notes

- Known gaps G1–G14 (and fixed G15) are listed in [spec/02-CURRENT-STATE.md](spec/02-CURRENT-STATE.md#gaps-and-known-limitations-what-v2-must-address). Notable: room is not shared (G2), Discover only ranks the 100 newest profiles (G14), public `meet.jit.si` limits embedded calls to 5 minutes (G11).
- Security invariants that must stay true are in spec/02 ("Security invariants already in place") and spec/11 §2 (outings privacy P1–P10). Dorehami tables are closed to `anon`/`authenticated`; access only via `dh_*` RPCs.
- `/api/test/login` is active only when `E2E_TEST_SECRET` is set — never set it in production.
- Secret scan of tracked files (2026-12-04): no real keys found. `.env.local.example` contains placeholders only; CI reads keys from GitHub Secrets with `placeholder` fallbacks.
- `.env.local.example` still offers an optional `GOOGLE_PLACES_KEY` (paid beyond Google's credit). The owner decision is "no paid Google Maps"; it is off unless a key is set.

## Tech Stack

(Moved here from spec/02-CURRENT-STATE.md "Stack", and updated.)

- Next.js 14.2 (App Router, server components, middleware), React 18, TypeScript
- Supabase (Postgres + Auth + Realtime + Storage), `@supabase/ssr`
- Tailwind 3, Vazirmatn font, RTL
- Capacitor 6 shell (loads the deployed URL; no static export)
- Playwright E2E + axe, GitHub Actions CI
- Maps: Leaflet with free OpenStreetMap tiles; place search via Photon/Overpass (OSM) and Geoapify (free tier, Dorehami venues, `GEOAPIFY_KEY`); MapTiler and Google Places are optional switches
- Integrations (each enabled only when its env key exists): Jitsi, Web Push (VAPID), FCM HTTP v1, Stripe, Zarinpal, Kavenegar, Twilio, Persona, Geoapify

## Where Data / Images Live

- **Database:** a Supabase Postgres project (URL/keys only in `.env.local` and GitHub Secrets). Schema = `supabase/migrations/001…024` (001–003 core v1, 010–012 outings, 020–024 Dorehami). SQL tests in `supabase/tests/`, test-bot seed in `supabase/seed/`, sample users via `scripts/seed.mjs`.
- **Files:** KYC uploads in a private Supabase Storage bucket (admin sees 10-minute signed URLs). Profile avatars are emoji, not photos (open question Q4).
- **Dorehami guest data:** `edit_token` / `admin_token` and saved answers (`dh_last`) in the guest's browser `localStorage`; members' saved answers in `dh_member_prefs`.
- **Design images:** `design/2026-11-screens/` (`png/`, `html/`, `source/`).
- **Static assets:** `public/` (PWA manifest, service worker).

## Live Link

- Hosting: Vercel (per [docs/project-brief.fa.md](docs/project-brief.fa.md)). Chosen domain `hamrahapp.com` is not bought yet.
- Reported deployment: https://index-alpha-one-81.vercel.app — **not verified**: this URL does not appear anywhere in the repo docs, and it could not be reached from the environment used for this check. Maryam should confirm it is the Hamrah deployment.
