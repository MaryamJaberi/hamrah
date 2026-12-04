# Goals — Hamrah / BodyDouble

> **DRAFT — proposed by Claude on 2026-12-04. Not approved by Maryam. Nothing here is a commitment until she approves it.**

## Proposed goal

Get Hamrah from "built but unproven" to a Persian-first app that a small group of real people use every week: first close M0 (a confirmed green baseline), then ship M1 scheduling so a companion pair can plan and keep recurring sessions, and use Dorehami (inside Hamrah, with the free map) as the way new people arrive — all without spending money.

## Target user

Persian speakers in the Netherlands/Europe first (and Iran, per the default in open question Q1) who want company to get things done or to go out: e.g. a student who wants weekly focus sessions, or a friend group organising a meetup through one Dorehami link. Persian UI first; English/Dutch only after the Persian version is final.

## What "done" means

- M0 is confirmed: `typecheck`, `build`, the public E2E suite and the logged-in `e2e/app.spec.ts` all pass against a test Supabase project, and `supabase/tests/*.sql` can be run with one command.
- M1 is done per [spec/09-BUILD-PLAN.md](spec/09-BUILD-PLAN.md): every acceptance criterion of S1.x in [spec/07-USER-STORIES.md](spec/07-USER-STORIES.md) has a passing test.
- The deployed Vercel app is the version on `main`, and the live link is written in [STATUS.md](STATUS.md).
- Constraints respected: free map only (OpenStreetMap / Geoapify free tier, no paid Google Maps); Dorehami stays a part of Hamrah, not a separate tool; Persian first, translation after; no money spent (free tiers only, domain purchase only if Maryam decides).

## Success criteria

| # | Metric | Target | How measured | Baseline (2026-12-04) |
|---|---|---|---|---|
| 1 | Build-plan milestones done | M0 and M1 both meet the 09 definition (all ACs tested, CI green) | Checklist in spec/09 + green CI run on `main` | M0 mostly done but not confirmed; M1 not started |
| 2 | Real Dorehami meetups organised | 3 meetups with ≥ 3 responses each, within 8 weeks of approval | Count rows in the Dorehami tables (SQL query on the production DB) | Unknown — not measured yet |
| 3 | Scheduled sessions actually held | ≥ 10 sessions with status `done` that were first scheduled with the M1 flow, within 4 weeks of M1 going live | SQL count on `sessions` in production | 0 (scheduling does not exist yet) |
| 4 | Running cost | €0 per month (excluding an optional domain) | Vercel, Supabase and Geoapify billing pages | Assumed €0 (free tiers) — to confirm |
| 5 | Persian completeness of new screens | 100% of new M1 screens in Persian, RTL, axe check passing at 375 px | E2E axe checks + screenshots in the PR | n/a |

## Questions for Maryam

1. Which comes first after M0: **M1 scheduling** (the core loop in the build plan) or making **Dorehami / outings** ready for real friend groups (MO-2 reminders and feedback)? The answer decides the order of the roadmap.
2. Who are the first real users and where (open question Q1: Netherlands, Iran, or both)? And is the reported link https://index-alpha-one-81.vercel.app the live Hamrah deployment that they should use?
3. Before public launch the map needs a decision (Q18): stay on public OSM tiles, or create a free MapTiler key? Both are free; public OSM tiles have usage limits.

## Based on

- [STATUS.md](STATUS.md) (code check on 2026-12-04)
- [docs/project-brief.fa.md](docs/project-brief.fa.md) — owner decisions (free map / Geoapify, Dorehami inside Hamrah, Persian first)
- [spec/00-CONCEPT.fa.md](spec/00-CONCEPT.fa.md), [spec/01-PRODUCT-BRIEF.md](spec/01-PRODUCT-BRIEF.md) — success metrics (north star: completed sessions per week)
- [spec/09-BUILD-PLAN.md](spec/09-BUILD-PLAN.md), [spec/07-USER-STORIES.md](spec/07-USER-STORIES.md)
- [spec/OPEN-QUESTIONS.md](spec/OPEN-QUESTIONS.md) — Q1, Q18
- [spec/12-DOREHAMI.fa.md](spec/12-DOREHAMI.fa.md), [spec/10-OUTINGS.fa.md](spec/10-OUTINGS.fa.md)
