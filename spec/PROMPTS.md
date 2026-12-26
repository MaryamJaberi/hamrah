# PROMPTS.md — paste these into Antigravity, in order

Open the `hamrah` folder in Antigravity (the `spec/` folder must be inside it). Use one agent conversation per milestone. Paste the prompt text inside the boxes.

---

## NOW — current task: A1 (2026-12-26)
Open tasks, owners and acceptance criteria: [docs/work-board.fa.md](../docs/work-board.fa.md). Paste this into Antigravity:
```
git checkout main && git pull. Read AGENTS.md, docs/work-board.fa.md, spec/AGENTS.md and spec/12-DOREHAMI.fa.md.
Do task A1 from docs/work-board.fa.md, on branch feature/dorehami-short-form. Do only A1.
First show me a short plan in Persian: the files you will change, the tests you will write, and your questions about the privacy text. Wait for my OK.
Then implement every acceptance criterion of A1, run npm run typecheck, npm run build and the public E2E tests, and update the A1 row in the work board.
Open a pull request to main with a Persian description. Do not merge it and do not run anything on the production database.
```

## AFTER 2027-02-14 — the earlier order
Order decided on 2026-12-04: confirm M0, then MO-2, then M1 ([ROADMAP.md](../ROADMAP.md)). Already done by Claude: production database + Vercel production settings, 8 test bots on `hamrah-dev`,
`npm run bots` (40 API checks) and `e2e/bots.spec.ts` (every page as a bot, mobile + desktop), designs for every screen not yet built:
https://claude.ai/artifact/BySbBKsKtPxbcyF3czEths

**Antigravity, once on your computer:** add `BOT_PASSWORD=…` (ask Claude for it, never commit it) to `.env.local`, then:
```
git pull. Read spec/AGENTS.md. Run: npm install, npm run typecheck, npm run build, npm run bots, and
npx playwright test e2e/bots.spec.ts e2e/public.spec.ts against npm start. Tell me the numbers. Change nothing.
```

**Antigravity, M1 (scheduled sessions):**
```
Implement Milestone M1 from spec/09-BUILD-PLAN.md with every M1 story in spec/07-USER-STORIES.md.
Follow spec/AGENTS.md. Branch: feature/m1-scheduling. New migration 004_* (reserved for M1), never edit old ones.
Screens: copy the layout of the artboards "جلسه‌ها — پیش رو (M1)" and "پیشنهاد جلسه (M1)" from spec/06-SCREENS-UX.md §Visual designs,
using the existing classes in app/globals.css (.card .btn .chip …). Icons: line SVG, not emoji.
Tests: add M1 scenarios to scripts/bots.mjs (bot3 proposes a weekly session to bot8; bot8 accepts; a stranger cannot see it)
and to e2e/bots.spec.ts. Show me a plan first and wait for my OK. At the end all of: typecheck, build, npm run bots, e2e must pass.
```
Then the same prompt with M2 (artboards "اتاق مشترک (M2)", "جمع‌بندی و نظر (M2)"), M4 ("جمع…", "جزئیات رویداد…", "ساختن رویداد"),
M5 ("ایمنی و قانون‌ها") and MO-2 (the three «بریم بیرون» artboards). One milestone per conversation; after each, run P3 in a new conversation.

**Google AI Studio (only for trying Google Maps, not for the app code):**
```
Build a single-page prototype: given a centre (lat,lng) and an activity in Persian (قهوه، شام، پیاده‌روی…),
call Places API (New) Nearby Search and show 8 places on a Google map with name, rating and an "add to plan" button
that prints {name,address,lat,lng,url,provider:"google",kind} as JSON. RTL, Vazirmatn font. Use my API key from the environment.
```
If you like the result, give the JSON shape to Claude and it will plug it into lib/places.ts behind the existing OSM fallback.

---

## P0 — Setup (once, you do this by hand)
1. In Supabase create two projects: `hamrah-dev` and `hamrah-e2e`. (Both exist; restore them if they are paused.) Run every file in `supabase/migrations/` in both (SQL editor, in order).
2. `copy .env.local.example .env.local` and fill the Supabase URL/keys of `hamrah-dev`. Keep `SMS_DEV_LOG=true`.
3. Supabase → Authentication → Email Templates → Magic Link: `کد ورود شما: {{ .Token }}`.
4. `npm install`, `npm run dev`, log in once, then `SEED_ADMIN_EMAIL=you@example.com npm run seed` (in PowerShell: `$env:SEED_ADMIN_EMAIL="you@example.com"; npm run seed`).

## P1 — Read & confirm (no code)
```
Read spec/README.md and spec/AGENTS.md, then every file in spec/ in the order AGENTS.md gives, then skim the codebase (app/, lib/, supabase/migrations/).
Do not write or change any code yet.
Reply with:
(a) the product in 10 bullets,
(b) any contradiction between spec files, or between the spec and the code,
(c) anything in 02-CURRENT-STATE.md that is wrong about the code,
(d) your questions for me.
Then wait for my answers.
```

## P2 — Milestone prompt (repeat for M0, M1, … M6)
```
Implement Milestone M1 from spec/09-BUILD-PLAN.md, covering every story and acceptance criterion for M1 in spec/07-USER-STORIES.md.
Follow spec/AGENTS.md strictly. Work on branch m1-scheduling.
First show me a short plan: files to add/change, the migration outline, and the tests you will write. Wait for my OK.
After my OK, implement, run typecheck, build, the e2e suite and the SQL tests, fix failures, and finish with the report format from AGENTS.md.
```
Replace `M1` / branch name for each milestone: `m0-baseline`, `m1-scheduling`, `m2-shared-room`, `m3-exchange-matching`, `m4-together`, `m5-safety-i18n`, `m6-money-launch`.

## P2-MO — Outings module «بریم بیرون» (already built as MO-1 on branch `mo-outings`)
Use this to review or continue it in Antigravity:
```
Read spec/AGENTS.md, spec/10-OUTINGS.fa.md and spec/11-OUTINGS-SPEC.md, then the code listed in 11 §7.
MO-1 is on main. Never change a merged migration; add the next free number instead.
(1) Run supabase/tests/010_outings_test.sql against the e2e project and the e2e suite including e2e/outings.spec.ts.
(2) Report any privacy invariant P1–P10 you can break as user B against user A.
(3) Then implement MO-2 items from 11 §8 one at a time, starting with post-outing feedback. Show a plan first and wait for my OK.
```

## P2-DH — «دورهمی» (built, on `main`)
Migrations 020 to 025 are on the production database (checked 2026-12-25). Nothing is left to run here.

## P3 — Independent review (new conversation, after each milestone)
```
You are a reviewer, not the author. Read spec/AGENTS.md, spec/02-CURRENT-STATE.md, spec/04-DATA-MODEL.md, spec/08-TRUST-SAFETY.md and the diff of branch mX-… against main.
Check: (1) every acceptance criterion of Mx has a real test; (2) RLS/RPC security — try to find a way for user B to read or change user A's data; (3) the invariants in 02-CURRENT-STATE.md still hold; (4) RTL/accessibility of new screens; (5) anything that contradicts the spec.
List findings by severity with file:line. Do not fix anything.
```
Then paste the findings into the milestone conversation: `Fix these findings: …`.

## P4 — Small fixes
```
Bug: <what you did> → <what happened> → <what you expected>. Screenshot attached.
Find the cause, fix it with a test that fails before the fix, and tell me the cause in two sentences.
```

## P5 — Before launch (after M6)
```
Prepare production: follow spec/05-ARCHITECTURE.md §Deployment. Create vercel.json crons, a checklist of every env var for Vercel and Supabase prod, a script that runs all migrations against prod, and a Capacitor Android build pointing at CAP_SERVER_URL. Run the RLS audit script from 09-BUILD-PLAN.md "Definition of done" against the e2e project and show results. Do not deploy; give me the steps.
```

## Tips
- If the agent drifts, say: `Stop. Re-read spec/AGENTS.md rule N and redo the last step.`
- Keep `spec/` updated: when you decide an open question, edit `OPEN-QUESTIONS.md` yourself and tell the agent `Q6 decided: …`.
- Commit `spec/` to the repo so every new conversation can read it.
