import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { WorkoutExercise } from "../../db/repositories";
import type { ActiveSetState } from "./runtime";
import {
  canResumeBookmark,
  canReturnToExercise,
  firstOpenSetIndex,
  frontierIndex,
} from "./revisit";

function exercise(
  partial: Partial<WorkoutExercise> & Pick<WorkoutExercise, "id">,
): WorkoutExercise {
  return {
    session_id: "s",
    exercise_id: partial.id,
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
    exercises: [
      exercise({ id: "a", sets: 2 }),
      exercise({ id: "b", sets: 2 }),
      exercise({ id: "c", sets: 2 }),
    ],
    exerciseIndex: 2,
    setIndex: 0,
    phase: "work",
    startedAt: 0,
    ...partial,
  };
}

describe("firstOpenSetIndex", () => {
  it("returns the first skipped or missing set", () => {
    assert.equal(
      firstOpenSetIndex(3, [
        { set_number: 1, status: "completed" },
        { set_number: 2, status: "skipped" },
        { set_number: 3, status: "skipped" },
      ]),
      1,
    );
  });

  it("returns null when every set is completed", () => {
    assert.equal(
      firstOpenSetIndex(2, [
        { set_number: 1, status: "completed" },
        { set_number: 2, status: "completed" },
      ]),
      null,
    );
  });
});

describe("canReturnToExercise", () => {
  const logs = [
    { workout_exercise_id: "a", set_number: 1, status: "completed" },
    { workout_exercise_id: "a", set_number: 2, status: "skipped" },
    { workout_exercise_id: "b", set_number: 1, status: "completed" },
    { workout_exercise_id: "b", set_number: 2, status: "completed" },
  ];

  it("allows a previous unfinished exercise", () => {
    assert.equal(canReturnToExercise(state(), 0, logs), true);
  });

  it("blocks a previous fully completed exercise", () => {
    assert.equal(canReturnToExercise(state(), 1, logs), false);
  });

  it("blocks the current exercise", () => {
    assert.equal(canReturnToExercise(state(), 2, logs), false);
  });

  it("uses the bookmarked frontier while revisiting", () => {
    const revisiting = state({
      exerciseIndex: 0,
      returnTo: {
        exerciseIndex: 2,
        setIndex: 0,
        phase: "work",
        leftAt: 0,
        trained: false,
      },
    });
    assert.equal(frontierIndex(revisiting), 2);
    assert.equal(canReturnToExercise(revisiting, 0, logs), false);
    assert.equal(canResumeBookmark(revisiting, 2), true);
  });

  it("blocks warm-up after working sets have started", () => {
    const withWarmup = state({
      exercises: [
        exercise({ id: "w", sets: 1, section: "warmup" }),
        exercise({ id: "a", sets: 2 }),
      ],
      exerciseIndex: 1,
    });
    assert.equal(
      canReturnToExercise(withWarmup, 0, [
        { workout_exercise_id: "w", set_number: 1, status: "skipped" },
      ]),
      false,
    );
  });
});
