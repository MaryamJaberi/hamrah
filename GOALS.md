# Goals — Hamrah / BodyDouble

> **APPROVED by Maryam on 2026-12-04.** Roadmap: [ROADMAP.md](ROADMAP.md). Reviewed 2026-12-24: goals and decisions unchanged, facts updated.

## Goal

Get Hamrah from "built but unproven" to a Persian-first app that real friend groups in the Persian-speaking community in the Netherlands use: first close M0 (a confirmed green baseline), then make **Dorehami / outings ready for real friend groups (MO-2)**, then ship **M1 scheduling** so a companion pair can plan and keep recurring sessions — all on free tiers, with the free map.

## Target user

The **Persian-speaking community in the Netherlands** first: e.g. a friend group organising a meetup through one Dorehami link, or a student who wants weekly focus sessions with a companion. Persian UI first; English/Dutch only after the Persian version is final. Iran is not the first market.

## What "done" means

- M0 is confirmed: `typecheck`, `build`, the public E2E suite and the logged-in `e2e/app.spec.ts` all pass against a test Supabase project, and `supabase/tests/*.sql` can be run with one command.
- MO-2 (the parts that do not need M1 or M5) is done: post-outing / post-meetup feedback, reminders for Dorehami guests, recurring monthly plans, MapTiler tiles on every map — each with a passing test.
- M1 is done per [spec/09-BUILD-PLAN.md](spec/09-BUILD-PLAN.md): every acceptance criterion of S1.x in [spec/07-USER-STORIES.md](spec/07-USER-STORIES.md) has a passing test.
- The production deployment (https://index-alpha-one-81.vercel.app, Vercel project "index") serves the latest `main`, as recorded in [STATUS.md](STATUS.md).
- Constraints respected: free map only (MapTiler free key for tiles, Geoapify free tier for place search; no paid Google Maps, so the `GOOGLE_PLACES_KEY` option is marked "do not set" in `.env.local.example`); Dorehami stays a part of Hamrah, not a separate tool; Persian first, translation after; no money spent (free tiers only, domain purchase only if Maryam decides).

## Success criteria

| # | Metric | Target | How measured | Baseline (at approval) |
|---|---|---|---|---|
| 1 | Build-plan milestones done | M0, MO-2 (non-M1 parts) and M1 each meet the 09 definition (all ACs tested, CI green) | Checklist in spec/09 + green CI run on `main` | M0 mostly done but not confirmed; MO-2 and M1 not started |
| 2 | Real Dorehami meetups by Persian-speaking friend groups in the Netherlands | 3 meetups with ≥ 3 responses each | Count rows in the Dorehami tables (SQL query on the production DB) | Unknown — not measured yet |
| 3 | Scheduled sessions actually held | ≥ 10 sessions with status `done` that were first scheduled with the M1 flow | SQL count on `sessions` in production | 0 (scheduling does not exist yet) |
| 4 | Running cost | €0 per month (excluding an optional domain) | Vercel, Supabase, MapTiler and Geoapify billing pages | Assumed €0 (free tiers) — to confirm |
| 5 | Persian completeness of new screens | 100% of new MO-2 and M1 screens in Persian, RTL, axe check passing at 375 px | E2E axe checks + screenshots in the PR | n/a |

## Decisions (2026-12-04)

1. **Order after M0:** MO-2 (Dorehami / outings ready for real friend groups) comes **first**, then M1 scheduling. MO-2 parts that depend on M1 (reminders through the sessions cron) or M5 (safety check-in) wait for those milestones.
2. **First users:** the Persian-speaking community in the Netherlands. Persian-first (answers open question Q1 for launch: Netherlands first).
3. **Live deployment confirmed:** the lead checked Vercel — production domain https://index-alpha-one-81.vercel.app (Vercel project "index") served `main` on that day; the current state is in [STATUS.md](STATUS.md#live-link).
4. **Maps (Q18):** create a free MapTiler key (Maryam creates it and stores it as an environment variable on Vercel; Claude wires it into every map, including the Dorehami map). Geoapify stays for place search. The paid `GOOGLE_PLACES_KEY` option is flagged "do not set" (done 2026-12-24), per "no paid Google Maps".
5. **Real meetups before more features (proposed 2026-12-26; in force once Maryam merges this change).** Three small real meetups in Rotterdam run until 2027-02-14, before the feedback and reminder features of MO-2 and without waiting for M0. This changes decision 1 only for that period. A Telegram bot is considered only if at least 2 of the 3 meetups have 4 or more people present and at least 3 people come twice. These thresholds are estimates. Current tasks and owners: [docs/work-board.fa.md](docs/work-board.fa.md).

## Based on

- [STATUS.md](STATUS.md) (checked 2026-12-24)
- [docs/project-brief.fa.md](docs/project-brief.fa.md) — owner decisions (free map / Geoapify, Dorehami inside Hamrah, Persian first)
- [spec/00-CONCEPT.fa.md](spec/00-CONCEPT.fa.md), [spec/01-PRODUCT-BRIEF.md](spec/01-PRODUCT-BRIEF.md) — success metrics (north star: completed sessions per week)
- [spec/09-BUILD-PLAN.md](spec/09-BUILD-PLAN.md), [spec/07-USER-STORIES.md](spec/07-USER-STORIES.md)
- [spec/OPEN-QUESTIONS.md](spec/OPEN-QUESTIONS.md) — Q1, Q18
- [spec/12-DOREHAMI.fa.md](spec/12-DOREHAMI.fa.md), [spec/10-OUTINGS.fa.md](spec/10-OUTINGS.fa.md)
