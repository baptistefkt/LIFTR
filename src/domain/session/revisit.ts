import type { ActiveSetState } from "@/domain/session/runtime";
import type { WorkoutExercise } from "@/db/repositories";

function isWarmup(exercise: WorkoutExercise | undefined) {
  return exercise?.section === "warmup";
}

export type SetLogProgress = {
  workout_exercise_id: string;
  set_number: number;
  status: string;
};

/** First 0-based set that is missing or skipped; null when every set is completed. */
export function firstOpenSetIndex(
  sets: number,
  logs: Pick<SetLogProgress, "set_number" | "status">[],
): number | null {
  for (let setNumber = 1; setNumber <= sets; setNumber += 1) {
    const log = logs.find((row) => row.set_number === setNumber);
    if (!log || log.status !== "completed") return setNumber - 1;
  }
  return null;
}

/** Next 0-based set after `after` that is not completed; null when none is left. */
export function nextOpenSetIndex(
  sets: number,
  logs: Pick<SetLogProgress, "set_number" | "status">[],
  after: number,
): number | null {
  for (let index = after + 1; index < sets; index += 1) {
    const log = logs.find((row) => row.set_number === index + 1);
    if (!log || log.status !== "completed") return index;
  }
  return null;
}

export function logsForExercise(
  logs: SetLogProgress[],
  workoutExerciseId: string,
) {
  return logs.filter((row) => row.workout_exercise_id === workoutExerciseId);
}

export function completedSetCount(
  logs: SetLogProgress[],
  workoutExerciseId: string,
) {
  return logsForExercise(logs, workoutExerciseId).filter(
    (row) => row.status === "completed",
  ).length;
}

/** Furthest point the session has reached, ignoring a temporary revisit. */
export function frontierIndex(state: ActiveSetState): number {
  if (state.returnTo) {
    if (state.returnTo.phase === "review") return state.exercises.length;
    return state.returnTo.exerciseIndex;
  }
  if (state.phase === "review") return state.exercises.length;
  return state.exerciseIndex;
}

function sessionHasLeftWarmup(state: ActiveSetState): boolean {
  if (state.phase === "review" || state.phase === "warmup_done") return true;
  if (
    state.returnTo?.phase === "review" ||
    state.returnTo?.phase === "warmup_done"
  ) {
    return true;
  }
  const frontier = frontierIndex(state);
  const frontierExercise =
    state.exercises[Math.min(frontier, Math.max(0, state.exercises.length - 1))];
  return !isWarmup(frontierExercise);
}

export function canReturnToExercise(
  state: ActiveSetState,
  index: number,
  logs: SetLogProgress[],
): boolean {
  if (index < 0 || index >= state.exercises.length) return false;
  const frontier = frontierIndex(state);
  if (index >= frontier) return false;
  if (state.phase !== "review" && index === state.exerciseIndex) return false;

  const exercise = state.exercises[index]!;
  if (sessionHasLeftWarmup(state) && isWarmup(exercise)) {
    return false;
  }
  return (
    firstOpenSetIndex(exercise.sets, logsForExercise(logs, exercise.id)) != null
  );
}

export function canResumeBookmark(state: ActiveSetState, index: number): boolean {
  if (!state.returnTo) return false;
  if (state.returnTo.phase === "review") return false;
  return index === state.returnTo.exerciseIndex;
}
