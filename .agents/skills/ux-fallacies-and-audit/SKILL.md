---
name: ux-fallacies-and-audit
description: Comprehensive UX Fallacies, Cognitive Biases, Nielsen Heuristics, Round-Trip Logic, Privacy/Permissions, Microcopy, and Mobile/RTL Visual Audit skill for evaluating and improving web & mobile apps.
---

# UX Fallacies, Heuristics & Full-Stack App Audit Skill

Use this skill whenever auditing a product flow, testing with user personas, or reviewing UI, microcopy, app logic, permissions, and accessibility before shipping.

---

## 1. Core UX Fallacies to Catch & Eliminate

1. **"You Are Not the User" / Curse of Knowledge Fallacy**
   - *Symptom:* Internal jargon, ambiguous labels (`حریم قرار`, `الگوریتم`, `کش مرورگر`, `سگمنت`), or assuming users know what step comes next.
   - *Fix:* Speak plain human language; make the next action obvious in 2 seconds.
2. **"More Features = Better Product" (Feature Creep & Hick's Law)**
   - *Symptom:* Crowded forms with 10+ upfront options, repeated sections, or niche toggles competing with the primary CTA.
   - *Fix:* Progressive disclosure — show only essential choices upfront; tuck secondary options into clean drawers/details; use horizontal scrollable chip strips instead of multi-row walls.
3. **"Users Read Every Word" Fallacy**
   - *Symptom:* Long instructional paragraphs, repeated explanations (e.g., repeating the same philosophy 3–4 times on one screen), or dense helper hints under every input.
   - *Fix:* Scannable 1-line headings, visual anchors, and concise microcopy.
4. **"Cold-Start / Dead-End Empty State" Fallacy**
   - *Symptom:* Landing on `۰ مورد` with a blank box, or forcing sign-up before showing any value (Premature Registration Wall).
   - *Fix:* Always provide value first (active items or 1-tap starter templates) and defer login until after the user invests.
5. **"Error-Free Users" & Broken Round-Trip Fallacy**
   - *Symptom:* Pressing Back/Cancel/Close leaves stale state, loses form progress, breaks modals, or asks users to re-enter data they already provided in another screen (Redundant Data Entry Fallacy).
   - *Fix:* Hydrate data automatically across linked flows, preserve state across steps, confirm destructive actions, and always offer clear emergency exits.
6. **"Design Is Just How It Looks" (Aesthetic-Usability Trap)**
   - *Symptom:* Pretty gradients that fail WCAG AA contrast (< 4.5:1), tiny tap targets (< 40px), horizontal overflow on 390px screens, or RTL/LTR bidi glitches (`#code`, `@handle`, dates).
   - *Fix:* Enforce 4.5:1 text contrast, ≥ 40px mobile touch targets, `0px` horizontal page overflow, and `<bdi dir="ltr">` around mixed-direction tokens.
7. **Privacy Paradox & Over-Exposure Fallacy**
   - *Symptom:* Asking sensitive questions without clear visibility guarantees, leaking hidden fields via API responses or shared links (`?u=`), or exposing opt-in sensitive events to non-opted-in users.
   - *Fix:* Privacy-by-default, server-side projection of `public_fields`, read-only views for shared links, and strict opt-in gating for sensitive tags.

---

## 2. Jakob Nielsen's 10 Usability Heuristics (Quick Audit Lens)

1. **Visibility of System Status:** Instant feedback (spinners, toasts, step progress bars).
2. **Match Between System & Real World:** Warm, natural local language; zero dev jargon.
3. **User Control & Freedom:** Easy Back, Close, Undo, Edit, and Delete for user-owned items.
4. **Consistency & Standards:** One consistent term per concept (e.g. `قرار`, not mixing `ایونت`/`دورهمی`/`برنامه`).
5. **Error Prevention:** Smart defaults, disabled states explained clearly, and validation before submit.
6. **Recognition Rather Than Recall:** Show current selections, saved preferences, and clear labels.
7. **Flexibility & Efficiency of Use:** Fast-skip paths for returning users; auto-prefill remembered data.
8. **Aesthetic & Minimalist Design:** Remove every redundant card, hint, or repeated explanation.
9. **Help Users Recognize & Recover from Errors:** Human-readable error messages with a clear recovery button (never raw SQL/RPC stack strings).
10. **Help & Documentation:** Lightweight, on-demand step-by-step guide (`❓ راهنما`) with direct action buttons.

---

## 3. Multi-Persona Round-Trip Audit Protocol

When auditing an app, spawn **3–4 distinct personas** on `390×844` mobile viewports plus 1 code/logic auditor:
- **Persona A (First-Time Shy/Anxious Guest):** Tests cold-start warmth, guide clarity, self-discovery, and zero-pressure onboarding.
- **Persona B (Busy Power Creator):** Tests end-to-end creation, multi-select controls, sharing, back/forward navigation, and "My Items" management/deletion.
- **Persona C (Privacy-Sensitive Skeptic):** Tests visibility toggles, read-only shared views, opt-in gating, and data persistence without unintended leaks.
- **Persona D (UX Fallacies & Logic Auditor):** Cross-checks code against all 7 fallacies, 10 heuristics, empty states, permissions, and redundant data entry across routes.

### Output Format for Audits
Group findings by severity:
- **P0 (Blocker / Privacy / Broken Flow)**
- **P1 (UX Fallacy / Confusion / Mobile Layout Glitch)**
- **P2 (Microcopy / Visual Polish)**
Always include exact file/line or selector + a concrete minimal fix.
