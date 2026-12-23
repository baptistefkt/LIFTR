import { normalizeCatalogExerciseId } from "@/data/library";
import { getDb } from "@/db/client";
import { api } from "../../../convex/_generated/api";
import type { ConvexReactClient } from "convex/react";
import type { SyncEntityType } from "@/domain/sync/queue";

const PAGE_SIZE = 100;

const ENTITY_ORDER: SyncEntityType[] = [
  "program",
  "sessionTemplate",
  "exercise",
  "workoutExercise",
  "workoutLog",
  "setLog",
  "sessionFeedback",
  "recommendation",
  "scheduleEntry",
  "achievement",
];

type RemoteEntity = {
  localId: string;
  updatedAt?: number;
  createdAt?: number;
  fields: Record<string, unknown>;
};

/**
 * Pull the signed-in user's cloud data into SQLite.
 * Last-write-wins by updatedAt/createdAt; never enqueues sync ops.
 */
export async function hydrateFromServer(client: ConvexReactClient) {
  for (const entityType of ENTITY_ORDER) {
    let cursor: string | null = null;
    let isDone = false;
    while (!isDone) {
      const page: {
        page: RemoteEntity[];
        isDone: boolean;
        continueCursor: string;
      } = await client.query(api.hydrate.pullEntities, {
        entityType,
        paginationOpts: { numItems: PAGE_SIZE, cursor },
      });
      // One transaction per page: hundreds of single-row commits made the first
      // sync on a fresh device crawl. A bad row is skipped, not fatal.
      const db = await getDb();
      await db.withTransactionAsync(async () => {
        for (const entity of page.page) {
          try {
            await applyRemoteEntity(entityType, entity);
          } catch {
            // e.g. a reference to a device-local row that does not exist here.
          }
        }
      });
      isDone = page.isDone;
      cursor = page.continueCursor;
    }
  }
  const { resyncSessionReminders } = await import("@/lib/session-reminders");
  void resyncSessionReminders();
}

async function applyRemoteEntity(
  entityType: SyncEntityType,
  entity: RemoteEntity,
) {
  // Static catalogs stay device-local; skip library/warmup rows from cloud.
  if (
    entityType === "exercise" &&
    (entity.fields.origin === "library" || entity.fields.origin === "warmup")
  ) {
    return;
  }

  const remoteStamp =
    entity.updatedAt ?? entity.createdAt ?? entity.fields.updatedAt;
  const remoteUpdatedAt =
    typeof remoteStamp === "number" ? remoteStamp : 0;

  const db = await getDb();
  const local = await db.getFirstAsync<{ updated_at?: number; created_at?: number }>(
    localSelectSql(entityType),
    entity.localId,
  );

  if (local) {
    const localStamp =
      typeof local.updated_at === "number"
        ? local.updated_at
        : typeof local.created_at === "number"
          ? local.created_at
          : 0;
    if (localStamp >= remoteUpdatedAt) {
      return;
    }
  }

  await upsertLocal(entityType, entity, remoteUpdatedAt);
}

function localSelectSql(entityType: SyncEntityType) {
  switch (entityType) {
    case "program":
      return "SELECT updated_at FROM programs WHERE id = ?";
    case "sessionTemplate":
      return "SELECT updated_at FROM session_templates WHERE id = ?";
    case "exercise":
      return "SELECT updated_at FROM exercises WHERE id = ?";
    case "workoutExercise":
      return "SELECT updated_at FROM workout_exercises WHERE id = ?";
    case "workoutLog":
      return "SELECT updated_at FROM workout_logs WHERE id = ?";
    case "setLog":
      return "SELECT updated_at FROM set_logs WHERE id = ?";
    case "sessionFeedback":
      return "SELECT created_at FROM session_feedback WHERE id = ?";
    case "recommendation":
      return "SELECT updated_at FROM recommendations WHERE id = ?";
    case "scheduleEntry":
      return "SELECT updated_at FROM schedule_entries WHERE id = ?";
    case "achievement":
      return "SELECT updated_at FROM achievements WHERE id = ?";
  }
}

async function upsertLocal(
  entityType: SyncEntityType,
  entity: RemoteEntity,
  stamp: number,
) {
  const db = await getDb();
  const f = entity.fields;
  const id = entity.localId;

  switch (entityType) {
    case "program": {
      let scheduleMode: "weekly" | "rotation" | null =
        f.scheduleMode === "weekly"
          ? "weekly"
          : f.scheduleMode === "rotation"
            ? "rotation"
            : null;
      // Docs written before scheduleMode existed: keep local inference.
      if (scheduleMode == null) {
        const existing = await db.getFirstAsync<{ schedule_mode: string }>(
          "SELECT schedule_mode FROM programs WHERE id = ?",
          id,
        );
        scheduleMode =
          existing?.schedule_mode === "weekly" ? "weekly" : "rotation";
      }
      await db.runAsync(
        `INSERT INTO programs
          (id, name, status, description, sort_order, schedule_mode, updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           status = excluded.status,
           description = excluded.description,
           sort_order = excluded.sort_order,
           schedule_mode = excluded.schedule_mode,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        String(f.name ?? ""),
        f.status === "archived" ? "archived" : "active",
        (f.description as string | null | undefined) ?? null,
        Number(f.sortOrder ?? 0),
        scheduleMode,
        stamp,
      );
      return;
    }
    case "sessionTemplate": {
      const weekdays = Array.isArray(f.scheduleWeekdays)
        ? JSON.stringify(
            [
              ...new Set(
                (f.scheduleWeekdays as unknown[]).filter(
                  (n): n is number =>
                    typeof n === "number" && n >= 0 && n <= 6,
                ),
              ),
            ].sort((a, b) => a - b),
          )
        : null;
      const localWarmup = await db.getFirstAsync<{
        warmup_enabled: number | null;
        warmup_duration_min: number | null;
        warmup_type: string | null;
        warmup_band: number | null;
        warmup_rope: number | null;
      }>(
        `SELECT warmup_enabled, warmup_duration_min, warmup_type, warmup_band, warmup_rope
         FROM session_templates WHERE id = ?`,
        id,
      );
      const remoteHasWarmup =
        typeof f.warmupEnabled === "boolean" ||
        typeof f.warmupDurationMin === "number" ||
        typeof f.warmupType === "string" ||
        typeof f.warmupBand === "boolean" ||
        typeof f.warmupRope === "boolean";
      const warmupEnabled = remoteHasWarmup
        ? f.warmupEnabled === true
          ? 1
          : 0
        : (localWarmup?.warmup_enabled ?? 0);
      const warmupDurationMin = remoteHasWarmup
        ? typeof f.warmupDurationMin === "number"
          ? f.warmupDurationMin
          : 5
        : (localWarmup?.warmup_duration_min ?? 5);
      const warmupType = remoteHasWarmup
        ? typeof f.warmupType === "string"
          ? f.warmupType
          : "full"
        : (localWarmup?.warmup_type ?? "full");
      const warmupBand = remoteHasWarmup
        ? f.warmupBand === true
          ? 1
          : 0
        : (localWarmup?.warmup_band ?? 0);
      const warmupRope = remoteHasWarmup
        ? f.warmupRope === true
          ? 1
          : 0
        : (localWarmup?.warmup_rope ?? 0);
      await db.runAsync(
        `INSERT INTO session_templates
          (id, program_id, name, sort_order, schedule_weekdays,
           warmup_enabled, warmup_duration_min, warmup_type, warmup_band, warmup_rope,
           updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           program_id = excluded.program_id,
           name = excluded.name,
           sort_order = excluded.sort_order,
           schedule_weekdays = excluded.schedule_weekdays,
           warmup_enabled = excluded.warmup_enabled,
           warmup_duration_min = excluded.warmup_duration_min,
           warmup_type = excluded.warmup_type,
           warmup_band = excluded.warmup_band,
           warmup_rope = excluded.warmup_rope,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        String(f.programLocalId ?? ""),
        String(f.name ?? ""),
        Number(f.sortOrder ?? 0),
        weekdays && weekdays !== "[]" ? weekdays : null,
        warmupEnabled,
        warmupDurationMin,
        warmupType,
        warmupBand,
        warmupRope,
        stamp,
      );
      return;
    }
    case "exercise":
      await db.runAsync(
        `INSERT INTO exercises
          (id, name, description, muscle_groups, equipment, origin, tracking_mode, updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           description = excluded.description,
           muscle_groups = excluded.muscle_groups,
           equipment = excluded.equipment,
           origin = excluded.origin,
           tracking_mode = excluded.tracking_mode,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        String(f.name ?? ""),
        (f.description as string | null | undefined) ?? null,
        Array.isArray(f.muscleGroups) ? JSON.stringify(f.muscleGroups) : null,
        (f.equipment as string | null | undefined) ?? null,
        f.origin === "library"
          ? "library"
          : f.origin === "warmup"
            ? "warmup"
            : "custom",
        f.trackingMode === "duration" ? "duration" : "reps",
        stamp,
      );
      return;
    case "workoutExercise":
      await db.runAsync(
        `INSERT INTO workout_exercises
          (id, session_id, exercise_id, sort_order, tracking_mode, sets, target_reps,
           target_duration_sec, load_kg, rest_sec, section, updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           session_id = excluded.session_id,
           exercise_id = excluded.exercise_id,
           sort_order = excluded.sort_order,
           tracking_mode = excluded.tracking_mode,
           sets = excluded.sets,
           target_reps = excluded.target_reps,
           target_duration_sec = excluded.target_duration_sec,
           load_kg = excluded.load_kg,
           rest_sec = excluded.rest_sec,
           section = excluded.section,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        String(f.sessionLocalId ?? ""),
        normalizeCatalogExerciseId(String(f.exerciseLocalId ?? "")),
        Number(f.sortOrder ?? 0),
        f.trackingMode === "duration" ? "duration" : "reps",
        Number(f.sets ?? 1),
        typeof f.targetReps === "number" ? f.targetReps : null,
        typeof f.targetDurationSec === "number" ? f.targetDurationSec : null,
        typeof f.loadKg === "number" ? f.loadKg : null,
        Number(f.restSec ?? 0),
        f.section === "warmup" ? "warmup" : "main",
        stamp,
      );
      return;
    case "workoutLog":
      await db.runAsync(
        `INSERT INTO workout_logs
          (id, session_template_id, program_id, started_at, completed_at, status, duration_sec, updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           session_template_id = excluded.session_template_id,
           program_id = excluded.program_id,
           started_at = excluded.started_at,
           completed_at = excluded.completed_at,
           status = excluded.status,
           duration_sec = excluded.duration_sec,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        (f.sessionTemplateLocalId as string | null | undefined) ?? null,
        (f.programLocalId as string | null | undefined) ?? null,
        Number(f.startedAt ?? stamp),
        typeof f.completedAt === "number" ? f.completedAt : null,
        typeof f.status === "string" ? f.status : "completed",
        typeof f.durationSec === "number" ? f.durationSec : null,
        stamp,
      );
      return;
    case "setLog":
      await db.runAsync(
        `INSERT INTO set_logs
          (id, workout_log_id, workout_exercise_id, exercise_id, set_number, status,
           target_reps, actual_reps, reps_delta, target_duration_sec, actual_duration_sec,
           load_kg, rest_extra_sec, section, updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           workout_log_id = excluded.workout_log_id,
           workout_exercise_id = excluded.workout_exercise_id,
           exercise_id = excluded.exercise_id,
           set_number = excluded.set_number,
           status = excluded.status,
           target_reps = excluded.target_reps,
           actual_reps = excluded.actual_reps,
           reps_delta = excluded.reps_delta,
           target_duration_sec = excluded.target_duration_sec,
           actual_duration_sec = excluded.actual_duration_sec,
           load_kg = excluded.load_kg,
           rest_extra_sec = excluded.rest_extra_sec,
           section = excluded.section,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        String(f.workoutLogLocalId ?? ""),
        String(f.workoutExerciseLocalId ?? ""),
        normalizeCatalogExerciseId(String(f.exerciseLocalId ?? "")),
        Number(f.setNumber ?? 1),
        f.status === "skipped" ? "skipped" : "completed",
        typeof f.targetReps === "number" ? f.targetReps : null,
        typeof f.actualReps === "number" ? f.actualReps : null,
        typeof f.repsDelta === "number" ? f.repsDelta : null,
        typeof f.targetDurationSec === "number" ? f.targetDurationSec : null,
        typeof f.actualDurationSec === "number" ? f.actualDurationSec : null,
        typeof f.loadKg === "number" ? f.loadKg : null,
        typeof f.restExtraSec === "number" ? f.restExtraSec : null,
        f.section === "warmup" ? "warmup" : "main",
        stamp,
      );
      return;
    case "sessionFeedback":
      await db.runAsync(
        `INSERT INTO session_feedback
          (id, workout_log_id, feel, pain, pain_exercise_id, comment, skip_reason, created_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           workout_log_id = excluded.workout_log_id,
           feel = excluded.feel,
           pain = excluded.pain,
           pain_exercise_id = excluded.pain_exercise_id,
           comment = excluded.comment,
           skip_reason = excluded.skip_reason,
           created_at = excluded.created_at,
           dirty = 0`,
        id,
        String(f.workoutLogLocalId ?? ""),
        (f.feel as string | null | undefined) ?? null,
        f.pain === true ? 1 : f.pain === false ? 0 : null,
        typeof f.painExerciseLocalId === "string"
          ? normalizeCatalogExerciseId(f.painExerciseLocalId)
          : null,
        (f.comment as string | null | undefined) ?? null,
        (f.skipReason as string | null | undefined) ?? null,
        typeof entity.createdAt === "number" ? entity.createdAt : stamp,
      );
      return;
    case "recommendation":
      await db.runAsync(
        `INSERT INTO recommendations
          (id, exercise_id, workout_exercise_id, field, current_value, proposed_value,
           reason, status, rule_version, updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           exercise_id = excluded.exercise_id,
           workout_exercise_id = excluded.workout_exercise_id,
           field = excluded.field,
           current_value = excluded.current_value,
           proposed_value = excluded.proposed_value,
           reason = excluded.reason,
           status = excluded.status,
           rule_version = excluded.rule_version,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        normalizeCatalogExerciseId(String(f.exerciseLocalId ?? "")),
        (f.workoutExerciseLocalId as string | null | undefined) ?? null,
        String(f.field ?? "loadKg"),
        Number(f.currentValue ?? 0),
        Number(f.proposedValue ?? 0),
        String(f.reason ?? ""),
        typeof f.status === "string" ? f.status : "pending",
        String(f.ruleVersion ?? "1"),
        stamp,
      );
      return;
    case "scheduleEntry":
      await db.runAsync(
        `INSERT INTO schedule_entries
          (id, session_template_id, planned_date, status, updated_at, dirty)
         VALUES (?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           session_template_id = excluded.session_template_id,
           planned_date = excluded.planned_date,
           status = excluded.status,
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        String(f.sessionTemplateLocalId ?? ""),
        String(f.plannedDate ?? ""),
        typeof f.status === "string" ? f.status : "planned",
        stamp,
      );
      return;
    case "achievement":
      await db.runAsync(
        `INSERT INTO achievements (id, unlocked_at, updated_at, dirty)
         VALUES (?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           unlocked_at = MIN(achievements.unlocked_at, excluded.unlocked_at),
           updated_at = excluded.updated_at,
           dirty = 0`,
        id,
        Number(f.unlockedAt ?? stamp),
        stamp,
      );
  }
}
