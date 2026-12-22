import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WorkoutExercise } from "../../db/repositories";
import {
  finishSet,
  restoreBookmark,
  startRevisit,
  unpause,
  type SetOutcome,
} from "./flow";
import type { SetLogProgress } from "./revisit";
import type { ActiveSetState } from "./runtime";

const SEC = 1000;

function exercise(
  id: string,
  partial: Partial<WorkoutExercise> = {},
): WorkoutExercise {
  return {
    id,
    session_id: "s",
    exercise_id: id,
    sort_order: 0,
    tracking_mode: "reps",
    sets: 3,
    rest_sec: 60,
    section: "main",
    ...partial,
  };
}

function state(partial: Partial<ActiveSetState> = {}): ActiveSetState {
  return {
    workoutLogId: "log",
    sessionId: "s",
    exercises: [exercise("a"), exercise("b"), exercise("c")],
    exerciseIndex: 2,
    setIndex: 0,
    phase: "work",
    startedAt: 0,
    ...partial,
  };
}

function log(id: string, statuses: string): SetLogProgress[] {
  // "cs-c" = set 1 completed, 2 skipped, 3 not logged, 4 completed
  return [...statuses].flatMap((mark, index) =>
    mark === "-"
      ? []
      : {
          workout_exercise_id: id,
          set_number: index + 1,
          status: mark === "c" ? "completed" : "skipped",
        },
  );
}

function outcome(now: number, partial: Partial<SetOutcome> = {}): SetOutcome {
  return {
    skipped: false,
    extraRestSec: 0,
    rest: true,
    handoff: true,
    now,
    ...partial,
  };
}

describe("normal flow", () => {
  it("rests between sets, then moves to review after the last one", () => {
    const next = finishSet(state(), log("c", "c"), outcome(10 * SEC));
    assert.deepEqual(
      [next.exerciseIndex, next.setIndex, next.phase, next.restEndsAt],
      [2, 1, "rest", 70 * SEC],
    );
    const last = finishSet(
      state({ setIndex: 2 }),
      log("c", "ccc"),
      outcome(20 * SEC),
    );
    assert.equal(last.phase, "review");
    assert.equal(last.finishedAt, 20 * SEC);
  });

  it("hands off from warm-up to working sets", () => {
    const warmup = state({
      exercises: [
        exercise("w", { section: "warmup", sets: 1 }),
        exercise("a"),
      ],
      exerciseIndex: 0,
    });
    const next = finishSet(warmup, log("w", "c"), outcome(SEC));
    assert.equal(next.phase, "warmup_done");
    assert.equal(next.exerciseIndex, 1);
  });
});

describe("revisit", () => {
  it("does not ask again for a set already completed", () => {
    const revisiting = startRevisit(state(), 0, 1, 0);
    const next = finishSet(revisiting, log("a", "ccc"), outcome(SEC));
    assert.equal(next.exerciseIndex, 2);
    assert.equal(next.returnTo, null);
  });

  it("jumps from one open set to the next, then goes back", () => {
    const revisiting = startRevisit(state({ setIndex: 1 }), 0, 0, 0);
    const second = finishSet(revisiting, log("a", "ccs"), outcome(SEC));
    assert.deepEqual([second.exerciseIndex, second.setIndex], [0, 2]);

    const back = finishSet(
      { ...second, phase: "work" },
      log("a", "ccc"),
      outcome(100 * SEC),
    );
    assert.deepEqual([back.exerciseIndex, back.setIndex], [2, 1]);
  });

  it("rests after the last revisited set, then returns to the bookmark", () => {
    const revisiting = startRevisit(state(), 0, 2, 0);
    const next = finishSet(revisiting, log("a", "ccc"), outcome(100 * SEC));
    assert.equal(next.phase, "rest");
    assert.equal(next.restEndsAt, 160 * SEC);
  });

  it("keeps a running rest counting while away", () => {
    const resting = state({ phase: "rest", restEndsAt: 90 * SEC });
    const revisiting = startRevisit(resting, 0, 0, 10 * SEC);

    assert.equal(restoreBookmark(revisiting, 30 * SEC).restEndsAt, 90 * SEC);
    const later = restoreBookmark(revisiting, 300 * SEC);
    assert.equal(later.phase, "work");
    assert.equal(later.restEndsAt, null);
  });

  it("keeps the longer of the bookmarked rest and the newly earned one", () => {
    const resting = state({ phase: "rest", restEndsAt: 500 * SEC });
    const revisiting = startRevisit(resting, 0, 2, 0);
    const next = finishSet(revisiting, log("a", "ccc"), outcome(100 * SEC));
    assert.equal(next.restEndsAt, 500 * SEC);
  });

  it("restarts an interrupted timed set from zero", () => {
    const timed = state({
      exercises: [
        exercise("a"),
        exercise("b"),
        exercise("c", { tracking_mode: "duration" }),
      ],
      workStartedAt: 0,
    });
    const back = restoreBookmark(startRevisit(timed, 0, 0, 20 * SEC), 80 * SEC);
    assert.equal(back.workStartedAt, 80 * SEC);
  });

  it("goes back without rest when the revisit is skipped", () => {
    const revisiting = startRevisit(state(), 0, 2, 0);
    const next = finishSet(
      revisiting,
      log("a", "ccs"),
      outcome(SEC, { skipped: true, rest: false }),
    );
    assert.equal(next.exerciseIndex, 2);
    assert.equal(next.phase, "work");
    assert.equal(next.hadSkip, true);
  });

  it("keeps the first bookmark when hopping between exercises", () => {
    const first = startRevisit(state(), 0, 0, 0);
    const second = startRevisit(first, 1, 0, SEC);
    assert.equal(second.returnTo?.exerciseIndex, 2);
  });
});

describe("revisit from review", () => {
  // Trained for 600s, then sat on the review screen for 300s.
  const review = state({ phase: "review", finishedAt: 600 * SEC });
  const revisiting = startRevisit(review, 0, 2, 900 * SEC);
  const duration = (s: ActiveSetState) => (s.finishedAt ?? 0) - s.startedAt;

  it("leaves the duration alone when no set was done", () => {
    const back = restoreBookmark(revisiting, 1000 * SEC);
    assert.equal(back.phase, "review");
    assert.equal(duration(back), 600 * SEC);
  });

  it("adds the revisit but not the idle time", () => {
    const back = finishSet(revisiting, log("a", "ccc"), outcome(960 * SEC));
    assert.equal(back.phase, "review");
    assert.equal(duration(back), 660 * SEC);
  });

  it("ignores time paused during the revisit", () => {
    const paused = { ...revisiting, pausedAt: 910 * SEC };
    const back = restoreBookmark(unpause(paused, 1000 * SEC), 1000 * SEC);
    assert.equal(duration(back), 600 * SEC);
  });
});

describe("pause", () => {
  it("starting a revisit while paused unpauses without offsetting timers", () => {
    const paused = state({
      phase: "rest",
      restEndsAt: 100 * SEC,
      pausedAt: 40 * SEC,
      exercises: [
        exercise("a", { tracking_mode: "duration" }),
        exercise("b"),
        exercise("c"),
      ],
    });
    const next = startRevisit(paused, 0, 0, 100 * SEC);
    assert.equal(next.pausedAt, null);
    assert.equal(next.startedAt, 60 * SEC);
    assert.equal(next.workStartedAt, 100 * SEC);
    assert.equal(next.returnTo?.restEndsAt, 160 * SEC);
  });
});
