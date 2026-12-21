# LIFTR — Project Brief

**Version:** 0.3  
**Date:** 1 December 2026  
**Status:** Architecture locked — ready for development  
**Platforms:** iOS and Android (React Native + Expo)  
**Backend:** Convex  
**Auth:** Convex Auth 2.0 (email/password)

---

## 1. Summary

LIFTR is a personal mobile workout tracker. Users build training programs in advance, run sessions with a minimal interface and timers, then receive individualized progression suggestions. A **Progression Engine** analyzes performance per exercise and helps apply progressive overload—while the user always keeps the final decision.

## 2. Vision and value proposition

Make LIFTR a reliable, quiet training companion: the user focuses on the session; the app captures useful deviations, then turns history into clear, controllable recommendations.

- **Reduce input during training.** If no feedback is given, the session is treated as completed as planned.
- **Offer reasoned, individualized progression**—separately for each exercise.
- **Work fully offline** after sign-in, with sync to Convex when online.
- **Give clear visibility** into history, personal records, and performance trends.

## 3. Target audience

People who follow a structured strength or conditioning program and want to log sessions without typing every set in detail. Beginner, intermediate, and advanced levels are all in scope. LIFTR is **individual**: no social features in the MVP.

## 4. Product goals

- Create and manage multiple programs, each made of ordered sessions and exercises.
- Track both **rep-based** and **duration-based** exercises.
- Run sessions with work and rest timers.
- Capture deviations from the plan via a few quick actions, plus an optional end-of-session review.
- Analyze per-exercise trends and suggest adjustments for the next occurrence.
- Let the user **accept, reject, or manually edit** every suggestion.
- Show calendar, history, charts, and personal records.

## 5. Product experience

### Before the session

- Programs are created **manually** in the MVP.
- Users pick exercises from a built-in library or create custom ones.
- They configure sets, reps or duration, optional load, and rest.
- Each program is either a weekly schedule or a simple rotation; users can still start any session off-plan from Calendar.
- Pending progression suggestions surface in a soft post-session prompt, on Home, and in a pre-start sheet when relevant.

### During the session

- Single-set focus UI: current exercise, targets, primary Done action.
- No feedback means the set/exercise was completed as prescribed.
- Quick actions: ±1–2 reps, extra rest, skip a set or exercise.
- Rep-based and duration-based work are both supported.
- Timers work without network connectivity; rest auto-starts on Done.

### After the session

- Optional review: overall feel, pain, comments, and reasons for skipped work.
- Data is stored in **SQLite first**, then synced to Convex when online.
- The on-device Progression Engine prepares suggestions for upcoming sessions.

## 6. Progression Engine principles

- Decisions are **independent per exercise**.
- Prefer gradual progression over reacting hard to a single session.
- Progression may target load, reps, duration, or volume when rules justify it.
- Recommendations respect primary and secondary training goals.
- Deviations, skipped sets, extended rest, comments, and pain can influence analysis.
- Every change is proposed, never applied silently.
- Reported pain must never be treated as a cue to push or increase load.
- Prefer a **testable rules engine** first (on-device). Add ML only if it clearly improves adaptation. A generative model must not alone decide sensitive prescriptions.

## 7. MVP scope

| In MVP | Later / out of initial MVP |
| --- | --- |
| Email/password via Convex Auth 2.0 (signed-in only) | Guest / local-only mode |
| Manual program and session creation | AI-generated programs (BYOK) |
| Exercise library + custom exercises | Richer library and exercise recommendations |
| Rep and duration tracking, timers | Live coaching features |
| Quick feedback + optional session review | Heavy per-set advanced logging |
| Per-exercise progression suggestions with confirmation | Conversational AI assistant |
| Flexible calendar, ScheduleEntry reschedule, reminders (quiet hours, missed nudge, analysis ready), in-session timer-complete alerts | Weekly summary, advanced automations and custom reports |
| History, charts, records | Advanced predictive analytics |
| Offline-first on **one device**; cloud sync for signed-in users | Multi-device sync |
| EN / FR, metric default + imperial toggle | Extra locales |
| Free, open-source product | Free core + BYOK for AI features |

## 8. Platforms and technical direction

- **Clients:** iOS and Android via React Native + Expo (official scaffolder).
- **Backend:** Convex (CLI-initialized); Convex Auth 2.0 for email/password.
- **Local-first:** SQLite is source of truth while training; Convex is cloud backup/sync.
- **UI:** StyleSheet + `@expo/ui` + strict design tokens under `src/theme/`.
- **MVP device model:** single primary device. Multi-device sync is post-MVP.
- **Progression:** on-device rules engine; recommendations sync to Convex when online.

## 9. UX principles

- 4 tabs: Home | Programs | Progress | Profile; Calendar from Home; Active Session as full-screen modal.
- Mixed dashboard: next session first, then progression and recent activity.
- Minimal session UI usable quickly between sets (including one-handed use).
- Optional, non-intrusive feedback and soft suggestion prompts.
- User always controls changes.

## 10. Profile and goals

Onboarding is complete but **skippable**. Users can finish their profile later.

Fields under consideration: age, weight, height, level, experience, goals, availability, injuries or limitations.

Goals under consideration: hypertrophy, strength, muscular endurance, fat loss / general fitness, plus custom goals. Users can set one primary goal and several secondary goals.

## 11. Decisions (locked vs open)

| Topic | Status |
| --- | --- |
| Authentication | **Locked:** Convex Auth 2.0 email/password; signed-in only |
| Backend | **Locked:** Convex |
| Local storage | **Locked:** SQLite + custom single-device sync |
| Progression Engine | **Locked:** On-device rules first; sync to Convex; ML later if needed |
| UI system | **Locked:** StyleSheet + `@expo/ui` + strict tokens |
| Navigation | **Locked:** 4 tabs; session modal; Calendar from Home |
| Active session | **Locked:** Single-set focus; auto-rest; resume/discard |
| Recommendations UX | **Locked:** Soft post-session prompt + Home teaser + Progress inbox + pre-start sheet |
| Distribution | **Locked:** Free MVP; open-source; later BYOK for AI |
| Languages | **Locked:** English and French at launch |
| Units | **Locked:** Metric default, imperial available |
| Notifications | **Locked:** Session reminder, missed nudge, analysis ready, in-session timer complete; quiet hours apply to reminders only; no weekly summary |
| Progression thresholds | **Locked:** Documented in `progression-rules.md` (rules-v4+) |
| Health data retention/export/delete | **Won't do (MVP)** — see PRD §11 |
| Duration over/under mid-session UX | **Won't do (MVP)** — see PRD §11 |
| Product observability/telemetry | **Won't do (MVP)** — see PRD §11 |

## 12. Success indicators (proposed)

- Users who create a program and finish a first session
- Completed sessions per active user over a period
- Session completion rate and abandonment frequency
- Accept / modify / reject rates for progression suggestions
- Successful sync after offline use
- 7-day and 30-day retention

Numeric targets will be set after early testing.

## 13. Document map

| Document | Role |
| --- | --- |
| [Project Brief](./project-brief.md) | Why, who, vision, MVP snapshot, decisions |
| [PRD](./prd.md) | Requirements, acceptance criteria, data model, NFRs, phases |

Legacy French Word drafts remain in `docs/legacy/` for reference only.
