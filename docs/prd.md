# LIFTR — Product Requirements Document (PRD)

**Version:** 0.3  
**Date:** 1 December 2026  
**Status:** Architecture locked — ready for development  
**Product:** LIFTR  
**Platforms:** iOS and Android  
**Client stack:** React Native + Expo  
**Backend:** Convex  
**Auth:** Convex Auth 2.0 (email/password)

---

## 0. Document info

| Field | Value |
| --- | --- |
| Product | LIFTR |
| PRD version | 0.3 |
| Date | 1 December 2026 |
| Status | Architecture locked |
| Related | [Project Brief](./project-brief.md) |

### Glossary

| Term | Meaning |
| --- | --- |
| Program | Named training plan owned by a user (e.g. “PPL 6-week”). Multiple programs may be **active** at once; inactive (archived) programs do not feed Home/Calendar. Each program picks one **schedule mode**: weekly or rotation. |
| Session / workout template | Ordered workout inside a program (e.g. Push). In a **weekly** program, sessions have weekdays (Mon–Sun) for Home “today”; in a **rotation** program, sessions have no weekdays and advance by order. |
| Rotation | Next session by `sort_order` within the last **rotation** program the user trained. Only rotation programs participate; weekly programs never enter this pool. |
| Home hero stack | Swipeable cards: (1) resume only if interrupted **today**, (2) remaining **weekly** sessions scheduled for today across active programs, (3) rotation next (if any). Older unfinished sessions appear in Recent only. |
| Exercise | Library or custom movement definition |
| Workout exercise | Exercise instance inside a session, with targets |
| Set | One prescribed work bout (reps or duration) |
| Workout log | Recorded instance of a performed session |
| Progression Engine | Rules-first recommendation system (on-device; ML optional later) |

---

## 1. Context and problem

People on structured programs need to log training and gradually adjust effort. Classic trackers often demand repetitive per-set entry. Generic recommendations often ignore the real history of each exercise.

## 2. Product objective

Let a user plan workouts, run them with minimal interaction, then receive individualized progression recommendations that are explainable and always require confirmation.

## 3. Non-negotiable principles

1. The user stays in control: no program change applies without confirmation.
2. Recommendations are computed **per exercise**.
3. No feedback during a session means “completed as planned.”
4. Offline mode must allow completing and saving a full session (signed-in users).
5. Personal and health-related data stay private.
6. Safety beats progression: reported pain must not trigger load increases.
7. Every recommendation includes a short explanation.
8. LIFTR does not diagnose conditions or replace a health professional.
9. Prefer a testable rules engine; add ML only when it clearly improves adaptation or recommendations.

## 4. Persona and usage context

**Primary user:** Individual trainee (beginner to advanced) with a predefined program who wants to log sessions without spending much time on the phone.

**Context:**

- Frequent gym use, often with weak or no connectivity
- Fast interactions between sets, sometimes one-handed
- Deeper calendar, history, and stats review outside training

## 5. Functional architecture / navigation

| Area | Responsibility |
| --- | --- |
| Home | Next session, start button, progression summary, recent activity, Calendar entry |
| Programs | Manage programs, sessions, and exercises |
| Active session | Full-screen modal: current set, quick feedback, timers |
| Calendar | Weekly plan, reschedule, flexible start (stack from Home) |
| Progress | Recommendation inbox, history, charts, records |
| Profile / settings | Athletic profile, goals, preferences, notifications, account, language, units, sync status |

**Tabs:** Home | Programs | Progress | Profile.

## 6. Functional requirements

### FR-01 — Account and profile

- A user must create an email/password account via **Convex Auth 2.0** before using the app.
- Onboarding covers general info, training experience, goals, availability, and limitations.
- Onboarding (or individual steps) can be skipped and completed later.
- Profile supports one primary goal and multiple secondary goals.
- Biometric unlock of the local app may be added later; not required for MVP.

### FR-02 — Programs and sessions

- Users can create, edit, archive, and delete multiple programs.
- At create (and later via program options), the user chooses **weekly schedule** or **rotation** for the whole program.
- A program contains multiple named, ordered sessions (e.g. Push, Pull, Legs).
- Weekly programs assign weekdays to sessions; rotation programs use session order only.
- A session contains an ordered list of exercises.
- MVP programs are created manually.
- Users can reorder sessions and exercises.
- A later version may offer AI-assisted program generation (BYOK).

### FR-03 — Exercise library

- App ships with a searchable built-in exercise library.
- Users can create custom exercises.
- Exercises may be tagged by muscle group and equipment; exact taxonomy TBD.
- Each exercise declares a tracking mode: **reps** or **duration**.

### FR-04 — Exercise configuration

- Rep mode: sets, rep target, optional load, rest.
- Duration mode: sets, duration target, optional load if relevant, rest.
- Values can differ per exercise instance.
- Data model should allow future tracking modes without breaking existing data.

### FR-05 — Running a session

- Start a scheduled session or start off-calendar.
- Single-set focus screen shows current exercise, set index, rep/duration target, load, and rest.
- Session list available via sheet for overview/jump.
- Advance to next set or exercise; rest timer auto-starts on Done.
- Interrupt and resume a session; after force-quit, prompt Resume / Discard.
- Work and rest timers work offline; keep screen awake during active session.

### FR-06 — Quick feedback during the session

- Default: no input required; absence of feedback means plan completed as prescribed.
- Indicate ±1 or ±2 reps vs target.
- Request extra rest between sets.
- Skip a set or an exercise.
- Actions must be fast; no detailed form required mid-set.
- Duration work completes at the prescribed target (no mid-set over/under controls in MVP).

### FR-07 — End-of-session review

- Optional overall feel.
- Optional pain flag and comment.
- Optional reason for skipped sets/exercises.
- User can finish with no review.
- Comments and pain attach to the session and, when relevant, to a specific exercise.

### FR-08 — Progression Engine

- After a completed session, the **on-device** rules engine analyzes results and prepares suggestions.
- Analysis is independent per exercise.
- Inputs include recent and historical performance, rep/duration deltas, extended rest, skips (+ reason), optional review (feel/pain), and primary goal / level / limitations (rules-v4).
- May propose changes to load, reps, duration, or set count when the strategy justifies it.
- Avoid overreacting to a single session; favor gradual progressive overload.
- Each recommendation shows current value, proposed value, and a short reason.
- Surfaces: soft post-session prompt, Home teaser, Progress inbox, pre-start sheet when relevant.
- User can accept, reject, or manually edit; “Later” leaves targets unchanged for this run.
- Nothing applies without an explicit user action.
- Recommendations sync to Convex when online.
- Exact rules, increments, and thresholds must be documented, tested, and versioned.

### FR-09 — Pain and limitations

- Treat reported pain as a caution signal, not as weak performance.
- Do not recommend load increases on an exercise tied to unresolved pain.
- Depending on safety rules: suspend recommendation, suggest maintain/reduce, or invite the user to seek professional advice.
- App does not diagnose or replace clinical care.
- Pain and limitation fields are minimized and access-controlled; formal retention/export/delete product flows are out of MVP (see §11).

### FR-10 — Calendar and notifications

- In weekly programs, sessions are assigned to one or more weekdays; Home prioritizes remaining sessions scheduled for today.
- Start off-plan from Calendar (any session of an active program).
- Calendar lists active programs’ sessions with weekday labels (weekly) or rotation / “next up” (rotation).
- One-off reschedule via `ScheduleEntry` (planned local date); calendar can move/cancel; Home and reminders honor the day plan.
- Notifications (local): session reminder, missed-session nudge, analysis ready, in-session timer complete.
- Preferences: enable/disable, reminder time, quiet hours. Timer-complete alerts are independent of quiet hours and the workout-reminder toggle.
- Weekly summary notifications are out of MVP.

### FR-11 — History and statistics

- Session history.
- Load trends per exercise.
- Rep and duration trends when relevant.
- Training volume and personal records.
- Planned vs actual comparison.
- Record and volume definitions must be consistent per exercise type.

### FR-12 — Dashboard

- Primary home element is a swipe stack: same-day resume → remaining weekly sessions due today → next session from rotation programs (stale unfinished sessions live in Recent).
- Direct start / resume actions on each card.
- Snapshot of progression and recent activity.
- May surface a ready recommendation without becoming a chat screen.

### FR-13 — Offline and sync

- Required programs/sessions available locally in SQLite.
- Full session completable without connectivity.
- Session events, feedback, and reviews saved locally first.
- **MVP assumes one primary device.**
- Signed-in users sync pending data to Convex when online; operations must be idempotent.
- Multi-device conflict resolution is **out of MVP**.
- Server-side enrichment jobs may queue until connectivity returns.

### FR-14 — Localization and units

- Launch languages: **English** and **French**.
- Metric units by default; imperial available in settings.

### FR-15 — UI system

- Strict design tokens under `src/theme/`.
- Screens compose shared primitives; no hardcoded colors, font sizes, or spacing in screen files.
- `@expo/ui` for native controls (sheets, switches, pickers, settings lists).

## 7. Initial Progression Engine business rules

This section defines expected behavior, not final numeric thresholds.

| Observed signal | Expected engine behavior |
| --- | --- |
| All targets hit across several sessions | Consider gradual progression by goal and exercise type |
| Extra reps | Positive signal; do not auto-increase after a single event |
| Missed reps | Reassess difficulty; consider hold or slight reduction |
| Skipped sets | Do not auto-treat as failure; use context/reason when provided |
| Extended rest | Use as difficulty/recovery context |
| Duration target repeatedly exceeded | Consider progressive duration increase or other fitting progression |
| Pain reported | Block upward progression on the affected movement until safety rules clear it |
| Insufficient data | Do not extrapolate; hold parameters or ask for more data |

The engine must distinguish:

- no feedback (completed as planned) vs missing data from a technical issue
- set completed vs set skipped vs session interrupted

## 8. Non-functional requirements

| Domain | Requirement |
| --- | --- |
| Performance | Session screens and quick actions feel instant in normal use |
| Reliability | Locally validated session data must not be lost on network loss |
| Offline-first | Essential tracking and timers work without internet |
| Security | Convex Auth 2.0 email/password; server-side access control; encryption in transit and at rest for cloud data |
| Privacy | Data minimization, clear consent, careful handling of sensitive health-related fields |
| Accessibility | Readable contrast, adequate touch targets, plain language |
| Maintainability | Separate UI, domain logic, local persistence, sync, and Progression Engine |
| Observability | Out of MVP — no product telemetry stack required for launch (see §11) |
| i18n | EN/FR strings from launch; unit formatting respects locale/settings |

## 9. Conceptual data model

| Entity | Essential fields / relations |
| --- | --- |
| User | Id, email, preferences, locale, units |
| AthleteProfile | Level, experience, goals, availability, optional measurements, limitations |
| Program | Owner, name, status, description, order, schedule mode (`weekly` \| `rotation`) |
| WorkoutSessionTemplate | Parent program, name, order, weekdays (Mon–Sun; used when parent is weekly) |
| Exercise | Name, description, muscle groups, equipment, library vs custom |
| WorkoutExercise | Session, exercise, order, reps/duration mode, sets, targets, load, rest |
| WorkoutLog | Performed session, date, status, duration, local/cloud source |
| SetLog | Exercise, set number, result, delta, duration, load, completed/skipped |
| SessionFeedback | Feel, pain, comment, skip reason, timestamp |
| ProgressionRecommendation | Exercise, current value, proposed value, reason, status, rule version |
| ScheduleEntry | Session template, planned local date (`YYYY-MM-DD`), status (`planned` \| `cancelled` \| `completed`) |
| SyncOperation | Unique id, operation type, state, timestamps, attempts |

Conceptual only; normalize against Convex schema and SQLite.

## 10. MVP acceptance criteria

1. Create an email/password account (required) via Convex Auth 2.0.
2. Start onboarding, skip it, and resume later.
3. Create at least one program with multiple sessions and exercises.
4. Pick a library exercise and create a custom exercise.
5. Configure an exercise in reps or duration mode, with sets and rest.
6. Start a session from the dashboard or independently of the calendar.
7. With no feedback, results are stored as matching the plan.
8. Report ±reps, extend rest, and skip a set or exercise.
9. Finish without a review, or add feel/pain/comment.
10. Timers keep working offline.
11. Complete a full offline session; sync without duplicates when back online.
12. View history and basic per-exercise stats.
13. Engine produces per-exercise suggestions with reasons and never auto-applies them.
14. Accept, reject, or manually edit a suggestion.
15. Recorded pain blocks automatic upward recommendations on that exercise per safety rules.
16. Calendar can reschedule a session; notifications can be enabled/disabled.
17. Switch UI language between EN and FR; switch metric/imperial units.

## 11. Out of MVP scope

- Guest / local-only mode without an account
- Social network, friends, public leaderboards, community sharing
- Chatbot / conversational AI assistant
- AI auto-generated programs (candidate post-MVP with BYOK)
- Voice coaching or camera-based movement detection
- Wearables / health-platform integrations (unless decided later)
- Full nutrition planning
- Multi-device sync and concurrent edit conflict resolution
- Paid monetization in MVP (product is free and open-source)
- Apple/Google OAuth (Auth 2.0 supports later)

### Won't do (MVP)

Explicitly closed for this release — do not implement or leave as open questions:

- Mid-session duration over/under-target quick-feedback controls (duration sets complete at the prescribed target)
- Product observability / telemetry stack (error, sync, progression-job analytics)
- Formal health-data retention, export, and account-deletion product flows
- Weekly summary notifications

## 12. Risks and dependencies

| Risk / dependency | Mitigation |
| --- | --- |
| Unsafe or aggressive progression | Explicit rules, safety bounds, user confirmation, training-expert review |
| Sensitive health-related data | Minimization and access control in MVP; formal retention/export later |
| Sync complexity | Keep MVP single-device; idempotent ops for cloud backup; Profile sync status + retry |
| AI/ML complexity | Ship rules engine first; add ML only with measurable benefit |
| Over-complex in-session UI | Prioritize quick actions; test in real gym conditions |
| Intrusive notifications | Preferences, quiet hours, limited notification kinds |
| BYOK / open-source packaging | Keep core free and open-source; isolate optional AI behind user-supplied keys |
| Inconsistent UI | Strict token system; shared primitives; no hardcoded screen styles |

## 13. Open questions

| Topic | Questions |
| --- | --- |
| Design brand | Final visual identity values on top of token structure |

## 14. Delivery phases

| Phase | Deliverable |
| --- | --- |
| Phase 0 — Technical framing | Convex schema, SQLite, offline strategy, Progression Engine spec |
| Phase 1 — Foundations | Auth 2.0, profile, navigation, local persistence, basic cloud sync |
| Phase 2 — Programs | Library, custom exercises, program builder, calendar |
| Phase 3 — Tracking | Active session, quick feedback, timers, end-of-session review |
| Phase 4 — Progression | History, stats, recommendation engine, user confirmation flows |
| Phase 5 — Quality and launch | Notifications, offline tests, security/privacy, accessibility, EN/FR, beta |
| Future | AI program generation (BYOK), optional assistant, integrations, multi-device sync |

## 15. Product decisions already locked

- Product name: **LIFTR**
- Personal app; no social dimension at launch
- iOS + Android with React Native + Expo (official scaffolder)
- Backend: **Convex** (CLI)
- Auth: **Convex Auth 2.0 email/password**, signed-in only (no guest)
- Local store: **SQLite** + custom single-device sync
- UI: StyleSheet + `@expo/ui` + strict `src/theme/` tokens
- Navigation: 4 tabs; Calendar from Home; Active Session modal; single-set focus
- Recommendations: soft post-session prompt + Home teaser + Progress inbox + pre-start sheet
- Manual programs in MVP; AI generation later (BYOK)
- Multiple programs / sessions / exercises per user
- Built-in library + custom exercises
- Rep and duration tracking
- Minimal session logging with optional feedback
- Optional end-of-session review
- Progression suggestions with confirm / reject / manual edit
- Per-exercise progressive overload; on-device rules engine
- Program-level weekly schedule or rotation; flexible calendar; notifications; offline-first
- Skippable onboarding
- No chatbot in MVP
- Launch languages: EN + FR
- Metric default + imperial toggle
- Distribution: **free for MVP**, **open-source**; later free core + BYOK for AI features

## 16. Key user journeys (MVP)

1. **First session:** install → sign up → create simple program → start session → finish with no feedback → see logged workout.
2. **Progression loop:** train for several sessions → receive per-exercise suggestion → accept/edit → next session uses updated targets.
3. **Offline gym day:** open app without network → complete session with timers → data saved → sync when online.
4. **Pain-safe path:** flag pain on an exercise → engine withholds upward load recommendations until cleared per rules.
5. **Pre-start suggestions:** pending recs for today’s session → review Accept/Reject/Edit or Later → start workout.
