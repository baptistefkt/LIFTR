import { getDb } from "@/db/client";
import { createId } from "@/lib/id";
import {
  clearActiveSession,
  getSession,
  listRecentWarmupNames,
  migrateCatalogExerciseIds,
  listWorkoutExercises,
  loadActiveSession,
  normalizeWorkoutSection,
  saveActiveSession,
  sessionWarmupConfig,
  type WorkoutExercise,
  type WorkoutSection,
} from "@/db/repositories";
import { exerciseCatalogId } from "@/data/library";
import { generateWarmup } from "@/domain/warmup/engine";
import { enqueueSync } from "@/domain/sync/queue";
import { runProgressionEngine } from "@/domain/progression/engine";
import { classifySetPr } from "@/domain/gamification/pr";
import { emitPersonalRecord } from "@/domain/gamification/events";
import { getExercisePriorBests } from "@/db/progress";
import { evaluateAndUnlockAchievements } from "@/db/achievements";
import {
  canReturnToExercise,
  firstOpenSetIndex,
  frontierIndex,
  logsForExercise,
  type SetLogProgress,
} from "@/domain/session/revisit";
import {
  finishSet,
  restoreBookmark,
  startRevisit,
  unpause,
} from "@/domain/session/flow";
function normalizeActiveExercises(
  exercises: WorkoutExercise[],
): WorkoutExercise[] {
  return exercises.map((ex) => ({
    ...ex,
    section: normalizeWorkoutSection(ex.section),
  }));
}

export function exerciseSection(ex: WorkoutExercise | undefined): WorkoutSection {
  return normalizeWorkoutSection(ex?.section);
}

/** Index of the first main exercise, or exercises.length if none. */
export function firstMainExerciseIndex(exercises: WorkoutExercise[]): number {
  const index = exercises.findIndex(
    (ex) => normalizeWorkoutSection(ex.section) === "main",
  );
  return index < 0 ? exercises.length : index;
}

export type ActiveSetState = {
  workoutLogId: string;
  sessionId: string;
  programId?: string | null;
  exercises: WorkoutExercise[];
  exerciseIndex: number;
  setIndex: number; // 0-based within current exercise
  phase: "get_ready" | "work" | "rest" | "warmup_done" | "review" | "done";
  restEndsAt?: number | null;
  /** Set when a duration exercise's work interval begins. */
  workStartedAt?: number | null;
  hadSkip?: boolean;
  startedAt: number;
  /** Set while the session is paused; timers are frozen at this instant. */
  pausedAt?: number | null;
  /** Set when the last set is done, so review time doesn't count as training time. */
  finishedAt?: number | null;
  /**
   * Bookmark of the place to restore after finishing a temporary revisit of an
   * earlier unfinished exercise.
   */
  returnTo?: SessionReturnCursor | null;
};

export type SessionReturnCursor = {
  exerciseIndex: number;
  setIndex: number;
  phase: ActiveSetState["phase"];
  /** Wall-clock end of a rest that was running; it keeps counting while away. */
  restEndsAt?: number | null;
  finishedAt?: number | null;
  /** When the revisit started. */
  leftAt: number;
  /** True once a set has been completed during the revisit. */
  trained: boolean;
};

let startInFlight: {
  sessionId: string;
  promise: Promise<ActiveSetState>;
} | null = null;

export function startSession(sessionId: string, programId?: string) {
  if (startInFlight?.sessionId === sessionId) {
    return startInFlight.promise;
  }
  const promise = startSessionInner(sessionId, programId).finally(() => {
    if (startInFlight?.promise === promise) {
      startInFlight = null;
    }
  });
  startInFlight = { sessionId, promise };
  return promise;
}

async function startSessionInner(sessionId: string, programId?: string) {
  const existing = await loadActiveSession<ActiveSetState>();
  if (existing && existing.phase !== "done") {
    if (existing.sessionId !== sessionId) {
      throw new Error("Another session is already in progress");
    }
    return {
      ...existing,
      exercises: normalizeActiveExercises(existing.exercises ?? []),
    };
  }

  // Launch skips this mid-workout. Run it before reading rows, so neither the
  // main nor the generated warm-up exercises carry a retired id.
  await migrateCatalogExerciseIds();

  const session = await getSession(sessionId);
  const main = (await listWorkoutExercises(sessionId)).filter(
    (exercise) => normalizeWorkoutSection(exercise.section) === "main",
  );
  if (main.length === 0) {
    throw new Error("Session has no exercises");
  }

  const warmupConfig = session ? sessionWarmupConfig(session) : null;
  const warmupRows: WorkoutExercise[] = [];
  if (warmupConfig?.enabled) {
    const recentNames = await listRecentWarmupNames();
    const generated = generateWarmup({
      type: warmupConfig.type,
      durationMin: warmupConfig.durationMin,
      band: warmupConfig.band,
      rope: warmupConfig.rope,
      recentNames,
    });
    for (let index = 0; index < generated.length; index += 1) {
      const move = generated[index]!;
      warmupRows.push({
        id: createId("we"),
        session_id: sessionId,
        exercise_id: exerciseCatalogId(move.name),
        sort_order: index,
        tracking_mode: "duration",
        sets: 1,
        target_reps: null,
        target_duration_sec: move.targetDurationSec,
        load_kg: null,
        rest_sec: move.restSec,
        section: "warmup",
        exercise_name: move.name,
      });
    }
  }
  const exercises = [...warmupRows, ...main];

  const db = await getDb();
  const workoutLogId = createId("log");
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO workout_logs
      (id, session_template_id, program_id, started_at, completed_at, status, duration_sec, updated_at, dirty)
     VALUES (?, ?, ?, ?, NULL, 'in_progress', NULL, ?, 1)`,
    workoutLogId,
    sessionId,
    programId ?? null,
    now,
    now,
  );
  await enqueueSync({
    entityType: "workoutLog",
    entityLocalId: workoutLogId,
    operation: "upsert",
    payload: {
      sessionTemplateLocalId: sessionId,
      programLocalId: programId ?? null,
      startedAt: now,
      status: "in_progress",
    },
  });

  const state: ActiveSetState = {
    workoutLogId,
    sessionId,
    programId,
    exercises,
    exerciseIndex: 0,
    setIndex: 0,
    phase: warmupRows.length > 0 ? "get_ready" : "work",
    restEndsAt: warmupRows.length > 0 ? now + 10_000 : null,
    workStartedAt:
      warmupRows.length === 0 && exercises[0]?.tracking_mode === "duration"
        ? Date.now()
        : null,
    hadSkip: false,
    startedAt: now,
  };
  await saveActiveSession(state);
  return state;
}

export async function completeCurrentSet(
  state: ActiveSetState,
  options?: {
    repsDelta?: number;
    skip?: boolean;
    extraRestSec?: number;
    actualDurationSec?: number | null;
    /** When false, the next set starts immediately. Used while skipping ahead. */
    rest?: boolean;
    /** When false, crossing out of warm-up goes straight to main work. */
    handoff?: boolean;
  },
) {
  const current = state.exercises[state.exerciseIndex];
  if (!current) return state;

  const db = await getDb();
  const now = Date.now();
  const setNumber = state.setIndex + 1;
  const skipped = options?.skip === true;
  const existing = await db.getFirstAsync<{
    id: string;
    status: string;
    rest_extra_sec: number | null;
  }>(
    `SELECT id, status, rest_extra_sec FROM set_logs
     WHERE workout_log_id = ? AND workout_exercise_id = ? AND set_number = ?`,
    state.workoutLogId,
    current.id,
    setNumber,
  );

  const outcome = {
    skipped,
    extraRestSec: options?.extraRestSec ?? 0,
    rest: options?.rest !== false,
    handoff: options?.handoff !== false,
    now,
  };

  // A later skip-ahead must never overwrite work that was already logged.
  if (skipped && existing?.status === "completed") {
    const logs = await listWorkoutSetLogs(state.workoutLogId);
    const next = finishSet(state, logs, outcome);
    await saveActiveSession(next);
    return next;
  }

  const setId = existing?.id ?? createId("set");
  const status = skipped ? "skipped" : "completed";
  const repsDelta =
    skipped || current.tracking_mode !== "reps" ? null : (options?.repsDelta ?? 0);
  const actualReps =
    repsDelta == null
      ? null
      : Math.max(0, (current.target_reps ?? 0) + repsDelta);
  const actualDuration =
    skipped || current.tracking_mode !== "duration"
      ? null
      : (options?.actualDurationSec ?? current.target_duration_sec ?? null);

  const section = exerciseSection(current);
  const restExtraSec = options?.extraRestSec ?? existing?.rest_extra_sec ?? null;

  // Must run before the write so the new set isn't compared against itself.
  // Warm-up sets never count toward PRs.
  const prHit =
    skipped || section === "warmup"
      ? null
      : classifySetPr(
          {
            trackingMode: current.tracking_mode,
            loadKg: current.load_kg ?? null,
            reps: actualReps,
            durationSec: actualDuration,
          },
          await getExercisePriorBests(current.exercise_id),
        );

  if (existing) {
    await db.runAsync(
      `UPDATE set_logs
       SET status = ?, target_reps = ?, actual_reps = ?, reps_delta = ?,
           target_duration_sec = ?, actual_duration_sec = ?, load_kg = ?,
           rest_extra_sec = ?, section = ?, updated_at = ?, dirty = 1
       WHERE id = ?`,
      status,
      current.target_reps ?? null,
      actualReps,
      repsDelta,
      current.target_duration_sec ?? null,
      actualDuration,
      current.load_kg ?? null,
      restExtraSec,
      section,
      now,
      setId,
    );
  } else {
    await db.runAsync(
      `INSERT INTO set_logs
        (id, workout_log_id, workout_exercise_id, exercise_id, set_number, status,
         target_reps, actual_reps, reps_delta, target_duration_sec, actual_duration_sec,
         load_kg, rest_extra_sec, section, updated_at, dirty)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      setId,
      state.workoutLogId,
      current.id,
      current.exercise_id,
      setNumber,
      status,
      current.target_reps ?? null,
      actualReps,
      repsDelta,
      current.target_duration_sec ?? null,
      actualDuration,
      current.load_kg ?? null,
      restExtraSec,
      section,
      now,
    );
  }

  await enqueueSync({
    entityType: "setLog",
    entityLocalId: setId,
    operation: "upsert",
    payload: {
      workoutLogLocalId: state.workoutLogId,
      workoutExerciseLocalId: current.id,
      exerciseLocalId: current.exercise_id,
      setNumber,
      status,
      targetReps: current.target_reps ?? null,
      actualReps,
      repsDelta,
      targetDurationSec: current.target_duration_sec ?? null,
      actualDurationSec: actualDuration,
      loadKg: current.load_kg ?? null,
      restExtraSec,
      section,
    },
  });

  const logs = await listWorkoutSetLogs(state.workoutLogId);
  const next = finishSet(state, logs, outcome);
  await saveActiveSession(next);
  if (prHit) {
    emitPersonalRecord({
      ...prHit,
      exerciseId: current.exercise_id,
      exerciseName: current.exercise_name ?? "",
    });
  }
  return next;
}

export async function listWorkoutSetLogs(
  workoutLogId: string,
): Promise<SetLogProgress[]> {
  const db = await getDb();
  return db.getAllAsync<SetLogProgress>(
    `SELECT workout_exercise_id, set_number, status
     FROM set_logs WHERE workout_log_id = ?`,
    workoutLogId,
  );
}

/** Leave the get-ready countdown and start the first warm-up move. */
export async function endGetReady(state: ActiveSetState) {
  if (state.phase !== "get_ready") return state;
  const current = state.exercises[state.exerciseIndex];
  const next: ActiveSetState = {
    ...state,
    phase: "work",
    restEndsAt: null,
    workStartedAt: current?.tracking_mode === "duration" ? Date.now() : null,
  };
  await saveActiveSession(next);
  return next;
}

/** Leave the warm-up handoff and start the first working set. */
export async function startWorkingSets(state: ActiveSetState) {
  if (state.phase !== "warmup_done") return state;
  const current = state.exercises[state.exerciseIndex];
  const next: ActiveSetState = {
    ...state,
    phase: "work",
    restEndsAt: null,
    workStartedAt: current?.tracking_mode === "duration" ? Date.now() : null,
  };
  await saveActiveSession(next);
  return next;
}

/** Leave a revisit and restore the bookmarked place in the session. */
export async function resumeBookmark(state: ActiveSetState) {
  if (!state.returnTo) return state;
  const now = Date.now();
  const next = restoreBookmark(unpause(state, now), now);
  await saveActiveSession(next);
  return next;
}

/**
 * Reopen an earlier unfinished exercise. Remaining skipped sets can be completed,
 * then the session returns to the bookmarked place.
 */
export async function returnToExercise(state: ActiveSetState, index: number) {
  const logs = await listWorkoutSetLogs(state.workoutLogId);
  const exercise = state.exercises[index];
  if (!exercise || !canReturnToExercise(state, index, logs)) return state;
  const openSet = firstOpenSetIndex(
    exercise.sets,
    logsForExercise(logs, exercise.id),
  );
  if (openSet == null) return state;

  const next = startRevisit(state, index, openSet, Date.now());
  await saveActiveSession(next);
  return next;
}

/** Skip every remaining warm-up exercise and land on the first main (or review). */
export async function skipWarmup(state: ActiveSetState) {
  const cursor = state.returnTo ? await resumeBookmark(state) : state;
  if (exerciseSection(cursor.exercises[cursor.exerciseIndex]) !== "warmup") {
    return cursor;
  }
  const target = firstMainExerciseIndex(cursor.exercises);
  if (target >= cursor.exercises.length) {
    // Warm-up only session — skip everything left into review.
    return skipWhile(
      cursor,
      (step) => step.phase !== "review" && step.phase !== "done",
    );
  }
  return jumpToExercise(cursor, target);
}

export async function endRest(state: ActiveSetState) {
  const current = state.exercises[state.exerciseIndex];
  const next: ActiveSetState = {
    ...state,
    phase: "work",
    restEndsAt: null,
    workStartedAt: current?.tracking_mode === "duration" ? Date.now() : null,
  };
  await saveActiveSession(next);
  return next;
}

export async function pauseSession(state: ActiveSetState) {
  if (
    state.pausedAt != null ||
    state.phase === "review" ||
    state.phase === "warmup_done"
  ) {
    return state;
  }
  const next: ActiveSetState = { ...state, pausedAt: Date.now() };
  await saveActiveSession(next);
  const { cancelSessionTimerNotification } = await import(
    "@/lib/session-timer-notifications"
  );
  void cancelSessionTimerNotification();
  return next;
}

/** Shifts every running timer forward by the time spent paused. */
export async function resumeSession(state: ActiveSetState) {
  if (state.pausedAt == null) return state;
  const next = unpause(state, Date.now());
  await saveActiveSession(next);
  return next;
}

export async function extendRest(state: ActiveSetState, extraSec = 15) {
  if (state.phase !== "rest") return state;
  const next: ActiveSetState = {
    ...state,
    restEndsAt: (state.restEndsAt ?? Date.now()) + extraSec * 1000,
  };
  await saveActiveSession(next);
  await addExtraRestToLatestSet(state.workoutLogId, extraSec);
  return next;
}

export async function skipExercise(state: ActiveSetState) {
  const index = state.exerciseIndex;
  return skipWhile(
    state,
    (cursor) =>
      cursor.phase !== "review" &&
      cursor.phase !== "done" &&
      cursor.exerciseIndex === index,
    // Skipping the last warm-up move on its own still announces the handoff.
    { handoff: true },
  );
}

export async function jumpToExercise(state: ActiveSetState, index: number) {
  let cursor = state;
  if (cursor.returnTo) {
    const frontier = frontierIndex(cursor);
    if (index === frontier && cursor.returnTo.phase !== "review") {
      return resumeBookmark(cursor);
    }
    if (index <= frontier) return cursor;
    cursor = await resumeBookmark(cursor);
  }
  if (index <= cursor.exerciseIndex || index >= cursor.exercises.length) {
    return cursor;
  }
  return skipWhile(
    unpause(cursor, Date.now()),
    (step) =>
      step.phase !== "review" &&
      step.phase !== "done" &&
      step.exerciseIndex < index,
  );
}

async function skipWhile(
  state: ActiveSetState,
  shouldContinue: (cursor: ActiveSetState) => boolean,
  { handoff = false }: { handoff?: boolean } = {},
) {
  let cursor = state;
  for (let guard = 0; guard < 200 && shouldContinue(cursor); guard += 1) {
    const next = await completeCurrentSet(cursor, {
      skip: true,
      rest: false,
      handoff,
    });
    if (
      next.exerciseIndex === cursor.exerciseIndex &&
      next.setIndex === cursor.setIndex &&
      next.phase === cursor.phase
    ) {
      break;
    }
    cursor = next;
  }
  return cursor;
}

async function addExtraRestToLatestSet(workoutLogId: string, extraSec: number) {
  const db = await getDb();
  const row = await db.getFirstAsync<{
    id: string;
    workout_exercise_id: string;
    exercise_id: string;
    set_number: number;
    status: string;
    target_reps: number | null;
    actual_reps: number | null;
    reps_delta: number | null;
    target_duration_sec: number | null;
    actual_duration_sec: number | null;
    load_kg: number | null;
    rest_extra_sec: number | null;
    section: string | null;
  }>(
    `SELECT * FROM set_logs
     WHERE workout_log_id = ?
     ORDER BY updated_at DESC
     LIMIT 1`,
    workoutLogId,
  );
  if (!row) return;

  const restExtraSec = (row.rest_extra_sec ?? 0) + extraSec;
  const now = Date.now();
  await db.runAsync(
    "UPDATE set_logs SET rest_extra_sec = ?, updated_at = ?, dirty = 1 WHERE id = ?",
    restExtraSec,
    now,
    row.id,
  );
  await enqueueSync({
    entityType: "setLog",
    entityLocalId: row.id,
    operation: "upsert",
    payload: {
      workoutLogLocalId: workoutLogId,
      workoutExerciseLocalId: row.workout_exercise_id,
      exerciseLocalId: row.exercise_id,
      setNumber: row.set_number,
      status: row.status,
      targetReps: row.target_reps,
      actualReps: row.actual_reps,
      repsDelta: row.reps_delta,
      targetDurationSec: row.target_duration_sec,
      actualDurationSec: row.actual_duration_sec,
      loadKg: row.load_kg,
      restExtraSec,
      // This upsert can replace a still-queued one, so it must carry section.
      section: row.section === "warmup" ? "warmup" : "main",
    },
  });
}

export async function finishSession(
  state: ActiveSetState,
  review?: {
    feel?: string;
    pain?: boolean;
    painExerciseId?: string;
    comment?: string;
    skipReason?: string;
  },
) {
  const db = await getDb();
  const now = Date.now();
  const endedAt = state.finishedAt ?? now;
  const durationSec = Math.max(0, Math.round((endedAt - state.startedAt) / 1000));

  await db.runAsync(
    `UPDATE workout_logs
     SET status = 'completed', completed_at = ?, duration_sec = ?, updated_at = ?, dirty = 1
     WHERE id = ?`,
    endedAt,
    durationSec,
    now,
    state.workoutLogId,
  );
  await enqueueSync({
    entityType: "workoutLog",
    entityLocalId: state.workoutLogId,
    operation: "upsert",
    payload: {
      sessionTemplateLocalId: state.sessionId,
      programLocalId: state.programId ?? null,
      startedAt: state.startedAt,
      completedAt: endedAt,
      status: "completed",
      durationSec,
    },
  });

  if (review) {
    const feedbackId = createId("fb");
    await db.runAsync(
      `INSERT INTO session_feedback
        (id, workout_log_id, feel, pain, pain_exercise_id, comment, skip_reason, created_at, dirty)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      feedbackId,
      state.workoutLogId,
      review.feel ?? null,
      review.pain ? 1 : 0,
      review.painExerciseId ?? null,
      review.comment ?? null,
      review.skipReason ?? null,
      now,
    );
    await enqueueSync({
      entityType: "sessionFeedback",
      entityLocalId: feedbackId,
      operation: "upsert",
      payload: {
        workoutLogLocalId: state.workoutLogId,
        feel: review.feel ?? null,
        pain: !!review.pain,
        painExerciseLocalId: review.painExerciseId ?? null,
        comment: review.comment ?? null,
        skipReason: review.skipReason ?? null,
        createdAt: now,
      },
    });
  }

  const { markScheduleEntriesCompletedForSession } = await import(
    "@/db/repositories"
  );
  await markScheduleEntriesCompletedForSession(state.sessionId, endedAt);

  const recommendationIds = await runProgressionEngine(state.workoutLogId);
  // Rewards must never block saving a finished session.
  const newBadgeIds = await evaluateAndUnlockAchievements().catch(
    () => [] as string[],
  );
  await clearActiveSession();
  const { cancelSessionTimerNotification } = await import(
    "@/lib/session-timer-notifications"
  );
  void cancelSessionTimerNotification();
  const { resyncSessionReminders } = await import("@/lib/session-reminders");
  void resyncSessionReminders();
  return { recommendationIds, newBadgeIds };
}

/** Permanently removes an unfinished session and its sets. Not resumable. */
export async function deleteSession(state: ActiveSetState) {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const setRows = await db.getAllAsync<{ id: string }>(
      "SELECT id FROM set_logs WHERE workout_log_id = ?",
      state.workoutLogId,
    );

    await db.runAsync("DELETE FROM workout_logs WHERE id = ?", state.workoutLogId);

    for (const row of setRows) {
      await enqueueSync({
        entityType: "setLog",
        entityLocalId: row.id,
        operation: "delete",
        payload: {},
      });
    }
    await enqueueSync({
      entityType: "workoutLog",
      entityLocalId: state.workoutLogId,
      operation: "delete",
      payload: {},
    });
  });
  await clearActiveSession();
  const { cancelSessionTimerNotification } = await import(
    "@/lib/session-timer-notifications"
  );
  void cancelSessionTimerNotification();
}
