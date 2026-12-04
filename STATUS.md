# Project Status — Hamrah (`hamrah`)

## What It Is
Hamrah (همراه / Side by Side) is a Persian RTL, mobile-first web and Capacitor app for finding companions for body-doubling, language exchange, mentorship, and group outings ("Berim Biroon" / بریم بیرون).

## What Works Now
- Next.js 14 App Router + Supabase backend with email/SMS OTP login (Kavenegar for +98, Twilio for international).
- 3-step onboarding, profiles, goals, match-score discovery (`lib/matching.ts`), advanced search, connection requests, and real-time chat.
- Session rooms (`app/(app)/room/[id]`) with timer, check-in, checklist, conversation cards, and Jitsi video call integration.
- Post-session reviews, safety/reporting/blocking, KYC verification (admin review or Persona), mentorship payments (free, Stripe USD/EUR, Zarinpal IRR), Web Push + FCM v1 native push, admin console, and data export/account deletion.
- "Berim Biroon" outings module (`app/(app)/out/*`, `lib/outings.ts`, `lib/places.ts`, OpenStreetMap/Leaflet) with recent fix on branch `fix/sync-outing-plan-with-dorehami-guests` syncing Dorehami guest respondents into `/out/p/[id]`.
- Playwright E2E tests (`e2e/`) and GitHub Actions CI (`.github/workflows/ci.yml`).

## What Is Half-Done
- Currently on feature branch `fix/sync-outing-plan-with-dorehami-guests` (verify merge to `main` when ready).
- Next six product releases are specified in `spec/` and `design/`.
- Native iOS/Android Capacitor wrappers (`capacitor.config.ts`) require platform builds & store setup.

## Known Bugs / Security Notes
- Local `.env.local` contains live Supabase JWTs (anon/service keys) — properly listed in `.gitignore` and **NOT committed** to git.
- Ensure all production secrets (Supabase, Stripe, Zarinpal, Kavenegar, Twilio, FCM) remain exclusively in Vercel/hosting environment variables.

## Tech Stack
- Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- Supabase (`@supabase/ssr`, `@supabase/supabase-js`, SQL migrations in `supabase/`)
- Leaflet (OpenStreetMap), Stripe, `web-push`, `google-auth-library` (FCM), Capacitor
- Playwright (`@playwright/test`, `@axe-core/playwright`)

## Where Data / Images Live
- Database schema & migrations: `supabase/`
- Static assets & images: `public/`
- Specs & design docs: `spec/`, `design/`
- Seed & utility scripts: `scripts/`

## Live Link
- https://index-alpha-one-81.vercel.app/
