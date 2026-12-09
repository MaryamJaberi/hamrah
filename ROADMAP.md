# Roadmap — Hamrah

> Approved goals: [GOALS.md](GOALS.md). Generated from the command-room plan. Progress figures are a snapshot from when this file was generated; the linked issues and milestones are always the live state.

> Effort is estimated in **work hours** (S = 1–4 h, M = 5–12 h, L = 13–30 h). There are **no calendar dates or deadlines**. Gantt axes show cumulative effort hours, i.e. sequence and relative size. % = closed issues ÷ all issues in the milestone. Red bars = tasks owned by Maryam (decisions, reviews, accounts).

## Hamrah

**Priority:** 4 · **Mode:** maintenance · **Progress:** ██░░░░░░░░ 16% (3/19 issues closed) · **Total effort:** 171 h

**Direction.** The most built product: after a confirmed M0 baseline, make Dorehami / outings ready for real Persian-speaking friend groups in the Netherlands (MO-2), then ship M1 scheduling — Persian-first, free map (MapTiler + Geoapify), €0 running cost.

### Milestones

| Milestone | Effort | Done | Progress |
|---|---:|---:|---|
| DONE — Built: Outings MO-1 and Dorehami | 52 h | 52 h | ██████████ 100% (2/2) |
| M0 — M0 Baseline confirmed | 18 h | 4 h | ██░░░░░░░░ 25% (1/4) |
| MO2 — MO-2 Dorehami & outings ready for real friend groups | 49 h | 0 h | ░░░░░░░░░░ 0% (0/8) |
| M1 — M1 Scheduling | 52 h | 0 h | ░░░░░░░░░░ 0% (0/5) |

```mermaid
gantt
    title Hamrah (axis = effort hours, not dates)
    dateFormat X
    axisFormat %s h
    todayMarker off
    section DONE Built  Outings MO-1 and Dorehami
    Build Outings «بریم بیرون» MO-1 (24h) :done, hamrahDONE1, 0, 24
    Build Dorehami «دورهمی» group-meetup link (28h) :done, hamrahDONE2, 24, 52
    section M0 M0 Baseline confirmed
    Friendly onboarding error and two-way block fix… (4h) :done, hamrahM01, 52, 56
    Set up the test Supabase project and approve th… (2h) :crit, hamrahM02, 56, 58
    Add a one-command runner for `supabase/tests/*.… (4h) :hamrahM03, 58, 62
    Run the logged-in E2E suite against the test pr… (8h) :hamrahM04, 62, 70
    section MO2 MO-2 Dorehami & outings ready for r…
    Create a free MapTiler key and store it as an e… (1h) :crit, hamrahMO21, 70, 71
    Wire MapTiler tiles into every map  including t… (4h) :hamrahMO22, 71, 75
    Remove or flag the paid `GOOGLE_PLACES_KEY` opt… (3h) :hamrahMO23, 75, 78
    Post-meetup feedback that fills `places_liked` (12h) :hamrahMO24, 78, 90
    Reminder one day before a Dorehami meetup (opt-… (10h) :hamrahMO25, 90, 100
    Recurring monthly outing plans (12h) :hamrahMO26, 100, 112
    Add a SQL report for success metrics (meetups  … (3h) :hamrahMO27, 112, 115
    Run the first real Dorehami with a Persian-spea… (4h) :crit, hamrahMO28, 115, 119
    section M1 M1 Scheduling
    Migration 004 and propose/respond/cancel sessio… (16h) :hamrahM11, 119, 135
    Schedule form and session cards in chat (12h) :hamrahM12, 135, 147
    Upcoming sessions list and weekly series (12h) :hamrahM13, 147, 159
    Session reminders cron and `.ics` export (10h) :hamrahM14, 159, 169
    Review M1 demo and merge (2h) :crit, hamrahM15, 169, 171
```

### Done so far

- Core v1 on `main`: OTP login, onboarding, discover/matching, chat, focus room, reviews, KYC, mentorship payments, push, admin (migrations 001–003)
- Outings MO-1 built (migrations 010–012, SQL + E2E tests)
- Dorehami group-meetup link built (migrations 020–024, SQL + E2E tests)
- Production live on Vercel: https://index-alpha-one-81.vercel.app (project "index") serving `main` 84d8896
- Goals approved; M0 AC4/AC5 (friendly onboarding error, two-way block fix) done

### Next (unblocked)

- `M0.2` [Set up the test Supabase project and approve the PR #11 test-database migration](https://github.com/MaryamJaberi/hamrah/issues/34) — 2 h, maryam
- `M0.3` [Add a one-command runner for `supabase/tests/*.sql`](https://github.com/MaryamJaberi/hamrah/issues/35) — 4 h, claude
- `MO2.1` [Create a free MapTiler key and store it as an env var on Vercel](https://github.com/MaryamJaberi/hamrah/issues/37) — 1 h, maryam

### Blockers / waiting on Maryam

- Maryam: test Supabase project + approval of the PR #11 test-database migration (M0.2)
- Maryam: create the free MapTiler key and set it on Vercel (MO2.1)
- Maryam: decision on buying the domain hamrahapp.com (optional)
- `M0.2` [Set up the test Supabase project and approve the PR #11 test-database migration](https://github.com/MaryamJaberi/hamrah/issues/34)
- `MO2.1` [Create a free MapTiler key and store it as an env var on Vercel](https://github.com/MaryamJaberi/hamrah/issues/37)
- `MO2.8` [Run the first real Dorehami with a Persian-speaking friend group in the Netherlands](https://github.com/MaryamJaberi/hamrah/issues/44)
- `M1.5` [Review M1 demo and merge](https://github.com/MaryamJaberi/hamrah/issues/49)

### DONE — Built: Outings MO-1 and Dorehami

_Outings MO-1 and Dorehami (one public link for a group meetup) exist on `main` with migrations and tests; this is the base that MO-2 makes ready for real friend groups._ · effort 52 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `DONE.1` [Build Outings «بریم بیرون» MO-1](https://github.com/MaryamJaberi/hamrah/issues/31) | 24 h | L | claude | — | ✅ |
| `DONE.2` [Build Dorehami «دورهمی» group-meetup link](https://github.com/MaryamJaberi/hamrah/issues/32) | 28 h | L | claude | — | ✅ |

### M0 — M0 Baseline confirmed

_`typecheck`, `build`, public E2E, logged-in `e2e/app.spec.ts` and `supabase/tests/*.sql` all pass against a test Supabase project (GOALS success criterion 1)._ · effort 18 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M0.1` [Friendly onboarding error and two-way block fix (G15)](https://github.com/MaryamJaberi/hamrah/issues/33) | 4 h | S | claude | — | ✅ |
| `M0.2` [Set up the test Supabase project and approve the PR #11 test-database migration](https://github.com/MaryamJaberi/hamrah/issues/34) | 2 h | S | maryam | — | ⬜ |
| `M0.3` [Add a one-command runner for `supabase/tests/*.sql`](https://github.com/MaryamJaberi/hamrah/issues/35) | 4 h | S | claude | — | ⬜ |
| `M0.4` [Run the logged-in E2E suite against the test project and add `npm run build` to CI](https://github.com/MaryamJaberi/hamrah/issues/36) | 8 h | M | claude | [hamrah#34](https://github.com/MaryamJaberi/hamrah/issues/34), [hamrah#35](https://github.com/MaryamJaberi/hamrah/issues/35) | ⬜ |

### MO2 — MO-2 Dorehami & outings ready for real friend groups

_A Persian-speaking friend group in the Netherlands can organise a real meetup end to end on the live app with a reliable free map, a reminder and a feedback step (GOALS criteria 2, 4, 5)._ · effort 49 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `MO2.1` [Create a free MapTiler key and store it as an env var on Vercel](https://github.com/MaryamJaberi/hamrah/issues/37) | 1 h | S | maryam | — | ⬜ |
| `MO2.2` [Wire MapTiler tiles into every map, including the Dorehami maps](https://github.com/MaryamJaberi/hamrah/issues/38) | 4 h | S | claude | — | ⬜ |
| `MO2.3` [Remove or flag the paid `GOOGLE_PLACES_KEY` option](https://github.com/MaryamJaberi/hamrah/issues/39) | 3 h | S | claude | — | ⬜ |
| `MO2.4` [Post-meetup feedback that fills `places_liked`](https://github.com/MaryamJaberi/hamrah/issues/40) | 12 h | M | claude | [hamrah#36](https://github.com/MaryamJaberi/hamrah/issues/36) | ⬜ |
| `MO2.5` [Reminder one day before a Dorehami meetup (opt-in)](https://github.com/MaryamJaberi/hamrah/issues/41) | 10 h | M | claude | [hamrah#36](https://github.com/MaryamJaberi/hamrah/issues/36) | ⬜ |
| `MO2.6` [Recurring monthly outing plans](https://github.com/MaryamJaberi/hamrah/issues/42) | 12 h | M | claude | [hamrah#40](https://github.com/MaryamJaberi/hamrah/issues/40) | ⬜ |
| `MO2.7` [Add a SQL report for success metrics (meetups, responses, sessions done)](https://github.com/MaryamJaberi/hamrah/issues/43) | 3 h | S | claude | — | ⬜ |
| `MO2.8` [Run the first real Dorehami with a Persian-speaking friend group in the Netherlands](https://github.com/MaryamJaberi/hamrah/issues/44) | 4 h | S | maryam | [hamrah#38](https://github.com/MaryamJaberi/hamrah/issues/38), [hamrah#40](https://github.com/MaryamJaberi/hamrah/issues/40), [hamrah#41](https://github.com/MaryamJaberi/hamrah/issues/41) | ⬜ |

### M1 — M1 Scheduling

_A companion pair can propose, accept and keep recurring sessions with reminders; every S1.x acceptance criterion has a passing test (GOALS criteria 1 and 3)._ · effort 52 h

| Task | Effort | Size | Owner | Depends on | State |
|---|---:|:-:|:-:|---|:-:|
| `M1.1` [Migration 004 and propose/respond/cancel session RPCs](https://github.com/MaryamJaberi/hamrah/issues/45) | 16 h | L | claude | [hamrah#36](https://github.com/MaryamJaberi/hamrah/issues/36) | ⬜ |
| `M1.2` [Schedule form and session cards in chat](https://github.com/MaryamJaberi/hamrah/issues/46) | 12 h | M | claude | [hamrah#45](https://github.com/MaryamJaberi/hamrah/issues/45) | ⬜ |
| `M1.3` [Upcoming sessions list and weekly series](https://github.com/MaryamJaberi/hamrah/issues/47) | 12 h | M | claude | [hamrah#46](https://github.com/MaryamJaberi/hamrah/issues/46) | ⬜ |
| `M1.4` [Session reminders cron and `.ics` export](https://github.com/MaryamJaberi/hamrah/issues/48) | 10 h | M | claude | [hamrah#47](https://github.com/MaryamJaberi/hamrah/issues/47), [hamrah#41](https://github.com/MaryamJaberi/hamrah/issues/41) | ⬜ |
| `M1.5` [Review M1 demo and merge](https://github.com/MaryamJaberi/hamrah/issues/49) | 2 h | S | maryam | [hamrah#48](https://github.com/MaryamJaberi/hamrah/issues/48) | ⬜ |


---

Earlier build plan (feature specs): [spec/09-BUILD-PLAN.md](spec/09-BUILD-PLAN.md)
