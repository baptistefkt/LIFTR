# Progression rules (rules-v4)

On-device Progression Engine. Suggestions are **pending recommendations** only — never auto-applied. Users confirm, edit, or reject in the app.

## Version

| Constant | Value |
| --- | --- |
| `RULE_VERSION` | `rules-v4` |

Defined in `src/domain/progression/decide.ts`, written onto each recommendation row and sync payload.

## Inputs

| Source | Used? |
| --- | --- |
| Local SQLite `set_logs` + current `workout_exercises` prescription | Yes — hit rate, `avgDelta`, sessions at current prescription, sets |
| Session feedback pain + `pain_exercise_id` | Yes — hard-skip that exercise (FR-09) |
| Session feedback feel (`Easy` / `Solid` / `Hard`) | Yes — adjusts upward cadence |
| Avg `rest_extra_sec` on completed sets | Yes — ≥ 60s blocks upward |
| Skip reason + skipped sets on this exercise | Yes — holds upward when targets were not hit |
| Cached athlete profile (`meta.athlete_profile`) | Yes — primary goal, level, limitations text |
| Secondary goals, availability, measurements | No (v4) |

Profile is mirrored from Convex (`athleteProfiles.mine` / onboarding & training-profile saves) into SQLite so the engine stays offline-capable.

## Goal strategies (upward)

When targets are hit for enough sessions and `avgDelta >= 0` (and upward is not blocked):

| Primary goal | Prefer | Increment |
| --- | --- | --- |
| `strength` | `loadKg` first; reps only if no usable load | +2.5 kg |
| `hypertrophy` | Double progression: `targetReps +1` while reps &lt; 12; else `loadKg +2.5`; if load blocked and reps ≥ 12 → `sets +1` (cap 5) | — |
| `endurance` | `targetReps +2` or `targetDurationSec +10`; load only if neither | — |
| `fat_loss` / `general_fitness` | Same field preference as hypertrophy | Slower cadence (see below) |
| Custom / missing primary | Same as `general_fitness` | — |

Duration-mode: `endurance` → +10s; other strategies → +5s.

Secondary goals are ignored in v4 when a primary is set.

## Level → upward cadence

Sessions completed **at the current prescription** before an upward suggestion:

| Level | Base sessions |
| --- | --- |
| unset / beginner | 2 |
| intermediate | 3 |
| advanced | 4 |

Then:

- **+1** if limitations text is non-empty
- **+1** if primary strategy is `fat_loss` or `general_fitness`
- **+1** if feel is `Hard`
- **−1** (floor 1) if feel is `Easy` and all targets were hit

### Fatigue / skip signals

- Avg extra rest ≥ **60s** → block upward (deload still allowed)
- Exercise had skipped sets **and** a skip reason, and targets were not all hit → skip upward

### Missing profile cache

If `athlete_profile` meta is absent → strategy `general_fitness` with a **fixed** threshold of **3** (v1 feel). Field preference still follows hypertrophy-style double progression; the general_fitness cadence bump is not stacked on top of the fixed 3.

## Limitations (soft caution)

Non-empty limitations text:

- Raises the upward session threshold by 1
- **Never** proposes load increases (reps / duration / sets micro-progress still allowed)
- Does **not** block load or duration reductions

## Pain (hard block)

If session feedback marks pain on an exercise, that exercise is skipped entirely for this run (existing FR-09). Independent of limitations text.

## Downward

| Mode | Signal | Proposal |
| --- | --- | --- |
| reps | `avgDelta <= -1` and usable load | `loadKg − 2.5` (`load_reduction`) |
| duration | `avgDelta <= −durationIncrement(strategy)` (−5s, or −10s for endurance) and duration target &gt; 5s | `targetDurationSec − step`, floored at **5s** (`duration_reduction`) |

`avgDelta` is mode-aware:

- **reps:** average of `reps_delta` on completed sets
- **duration:** average of `(actual_duration_sec − target_duration_sec)` on completed sets

## Manual prescription edits

Editing a session exercise does **not** remap historical set logs. Continuity uses the existing fingerprint: only sessions trained at the **current** `(load_kg, target_reps, target_duration_sec)` count toward upward cadence — so a manual load/target change resets the counter the same way accepting a recommendation does.

When the user saves a change to `trackingMode`, `loadKg`, `targetReps`, or `targetDurationSec`:

| Change | Pending recommendations for that `workout_exercise_id` |
| --- | --- |
| Tracking mode switch (reps ↔ duration) | **All** pending rejected |
| One or more of load / reps / duration targets | Pending whose `field` matches a changed field are rejected |
| Sets / rest only | Unchanged |

Rejected rows sync like a manual reject. Session edit shows a toast when any were cleared.

## Load increments (two layers)

Defined in `src/domain/load.ts`. **No per-user / per-equipment plate configuration.**

| Layer | Step | Role |
| --- | --- | --- |
| Edit / log | `0.5` kg (`LOAD_EDIT_STEP_KG`) | Session prescription steppers and recommendation edits; values normalized on write |
| Progression proposals | `2.5` kg (`PROGRESSION_LOAD_STEP_KG`) | Engine suggestions and deloads; user can edit before accepting |

## Reason codes

| Code | Typical meaning |
| --- | --- |
| `load_increase` | Gradual load bump |
| `double_progression_load` | Hypertrophy-family flip from top of rep range → load |
| `add_rep` | Rep target increase |
| `add_duration` | Duration target increase |
| `add_set` | Set count increase (hypertrophy family at ceiling) |
| `load_reduction` | Slight deload after missed reps |
| `duration_reduction` | Shorter hold after missed duration targets |

Localized in `src/i18n/en.ts` / `fr.ts` under `progression.reasons`.

## Pure decision API

`decideProgression` / `decideFromCachedProfile` in `src/domain/progression/decide.ts` are DB-free and unit-tested. `runProgressionEngine` loads SQLite + profile cache, then calls those helpers.

## Deliberately not in v4

- Secondary-goal weighted blending
- NLP / body-part matching on free-text limitations
- Availability-driven volume or session frequency
- Auto-deload weeks / planned unloading
- ML or generative suggestions
- Remapping set logs across load/mode changes
- User-configured load increments (dumbbell 1 kg vs barbell 2.5 kg, etc.)
- Equipment-aware progression load steps (fixed 2.5 kg for all gear)
