/** Pure session transitions: no database, clock passed in, so they can be tested. */
import type { ActiveSetState } from "./runtime";
import {
  logsForExercise,
  nextOpenSetIndex,
  type SetLogProgress,
} from "./revisit";

export type SetOutcome = {
  skipped: boolean;
  extraRestSec: number;
  /** When false, the next set starts immediately. */
  rest: boolean;
  /** When false, crossing out of warm-up goes straight to main work. */
  handoff: boolean;
  now: number;
};

/** Where to go once the current set has been logged. `logs` includes that set. */
export function finishSet(
  state: ActiveSetState,
  logs: SetLogProgress[],
  outcome: SetOutcome,
): ActiveSetState {
  const logged = {
    ...state,
    hadSkip: logs.some((row) => row.status === "skipped"),
  };
  if (!state.returnTo) return advanceState(logged, outcome);

  // Revisit: only visit sets that are still open, then go back.
  const current = state.exercises[state.exerciseIndex]!;
  const returnTo = outcome.skipped
    ? state.returnTo
    : { ...state.returnTo, trained: true };
  const nextSet = nextOpenSetIndex(
    current.sets,
    logsForExercise(logs, current.id),
    state.setIndex,
  );
  const restEndsAt = outcome.rest
    ? outcome.now + (current.rest_sec + outcome.extraRestSec) * 1000
    : null;

  if (nextSet == null) {
    return restoreBookmark({ ...logged, returnTo }, outcome.now, restEndsAt);
  }
  return {
    ...logged,
    returnTo,
    setIndex: nextSet,
    phase: outcome.rest ? "rest" : "work",
    restEndsAt,
    workStartedAt:
      !outcome.rest && current.tracking_mode === "duration"
        ? outcome.now
        : null,
  };
}

function advanceState(
  state: ActiveSetState,
  { extraRestSec, rest, handoff, now }: SetOutcome,
): ActiveSetState {
  const current = state.exercises[state.exerciseIndex]!;
  const hasMoreSets = state.setIndex + 1 < current.sets;
  const hasMoreExercises = state.exerciseIndex + 1 < state.exercises.length;

  if (!hasMoreSets && !hasMoreExercises) {
    return {
      ...state,
      phase: "review",
      restEndsAt: null,
      workStartedAt: null,
      finishedAt: state.finishedAt ?? now,
    };
  }

  const nextExercise = hasMoreSets
    ? current
    : state.exercises[state.exerciseIndex + 1]!;

  const crossingToMain =
    !hasMoreSets &&
    current.section === "warmup" &&
    nextExercise.section !== "warmup";

  if (crossingToMain && handoff) {
    return {
      ...state,
      exerciseIndex: state.exerciseIndex + 1,
      setIndex: 0,
      phase: "warmup_done",
      restEndsAt: null,
      workStartedAt: null,
    };
  }

  return {
    ...state,
    exerciseIndex: hasMoreSets ? state.exerciseIndex : state.exerciseIndex + 1,
    setIndex: hasMoreSets ? state.setIndex + 1 : 0,
    phase: rest ? "rest" : "work",
    restEndsAt: rest ? now + (current.rest_sec + extraRestSec) * 1000 : null,
    workStartedAt:
      !rest && nextExercise.tracking_mode === "duration" ? now : null,
  };
}

/** Jump back to an earlier set, remembering where to come back to. */
export function startRevisit(
  state: ActiveSetState,
  index: number,
  setIndex: number,
  now: number,
): ActiveSetState {
  const running = unpause(state, now);
  return {
    ...running,
    exerciseIndex: index,
    setIndex,
    phase: "work",
    restEndsAt: null,
    workStartedAt:
      running.exercises[index]?.tracking_mode === "duration" ? now : null,
    finishedAt: null,
    // Hopping between earlier exercises keeps the original bookmark.
    returnTo: running.returnTo ?? {
      exerciseIndex: running.exerciseIndex,
      setIndex: running.setIndex,
      phase: running.phase,
      restEndsAt: running.phase === "rest" ? running.restEndsAt : null,
      finishedAt: running.finishedAt ?? null,
      leftAt: now,
      trained: false,
    },
  };
}

/**
 * Return to the bookmarked place. A rest that was running has kept counting;
 * `minRestEndsAt` is the rest earned by the set that was just done.
 */
export function restoreBookmark(
  state: ActiveSetState,
  now: number,
  minRestEndsAt: number | null = null,
): ActiveSetState {
  const bookmark = state.returnTo;
  if (!bookmark) return state;

  const base: ActiveSetState = {
    ...state,
    exerciseIndex: bookmark.exerciseIndex,
    setIndex: bookmark.setIndex,
    phase: bookmark.phase,
    restEndsAt: null,
    workStartedAt: null,
    returnTo: null,
  };

  if (bookmark.phase === "review") {
    if (!bookmark.trained) {
      return { ...base, finishedAt: bookmark.finishedAt };
    }
    // Time spent idle on the review screen is not training time.
    const idleMs = bookmark.leftAt - (bookmark.finishedAt ?? bookmark.leftAt);
    return { ...base, startedAt: state.startedAt + idleMs, finishedAt: now };
  }
  if (bookmark.phase === "warmup_done") return base;

  const restEndsAt = Math.max(bookmark.restEndsAt ?? 0, minRestEndsAt ?? 0);
  if (restEndsAt > now) return { ...base, phase: "rest", restEndsAt };

  // A timed set that was interrupted starts over.
  const exercise = state.exercises[bookmark.exerciseIndex];
  return {
    ...base,
    phase: "work",
    workStartedAt: exercise?.tracking_mode === "duration" ? now : null,
  };
}

/** Shift every running timer forward by the time spent paused. */
export function unpause(state: ActiveSetState, now: number): ActiveSetState {
  if (state.pausedAt == null) return state;
  const shift = Math.max(0, now - state.pausedAt);
  const later = (value: number | null | undefined) =>
    value == null ? null : value + shift;
  return {
    ...state,
    pausedAt: null,
    startedAt: state.startedAt + shift,
    restEndsAt: later(state.restEndsAt),
    workStartedAt: later(state.workStartedAt),
    returnTo: state.returnTo
      ? {
          ...state.returnTo,
          restEndsAt: later(state.returnTo.restEndsAt),
          finishedAt: later(state.returnTo.finishedAt),
          leftAt: state.returnTo.leftAt + shift,
        }
      : state.returnTo,
  };
}
