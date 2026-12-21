import { getDb } from "@/db/client";
import { enqueueSync } from "@/domain/sync/queue";
import { configFromLegacyWarmup } from "@/domain/warmup/legacy";
import {
  loadActiveSession,
  sessionTemplateSyncPayload,
  type SessionTemplate,
} from "@/db/repositories";

type LegacyWarmupRow = {
  id: string;
  session_id: string;
  exercise_name: string;
  tracking_mode: "reps" | "duration";
  sets: number;
  target_duration_sec: number | null;
  rest_sec: number;
};

/**
 * Turn stored warm-up rows into session settings, then delete those rows.
 * Safe to run more than once. Leaves an in-progress workout's saved list alone.
 */
export async function convertLegacyWarmups() {
  const db = await getDb();
  const active = await loadActiveSession<{
    sessionId?: string;
    phase?: string;
  }>();
  const activeSessionId =
    active && active.phase !== "done" ? active.sessionId : null;

  const sessions = await db.getAllAsync<{
    id: string;
    warmup_enabled: number | null;
    updated_at: number;
  }>(
    `SELECT DISTINCT s.id, s.warmup_enabled, s.updated_at
     FROM session_templates s
     JOIN workout_exercises we ON we.session_id = s.id
     WHERE we.section = 'warmup'`,
  );

  for (const session of sessions) {
    if (session.id === activeSessionId) continue;

    const rows = await db.getAllAsync<LegacyWarmupRow>(
      `SELECT we.id, we.session_id, e.name as exercise_name, we.tracking_mode,
              we.sets, we.target_duration_sec, we.rest_sec
       FROM workout_exercises we
       JOIN exercises e ON e.id = we.exercise_id
       WHERE we.session_id = ? AND we.section = 'warmup'
       ORDER BY we.sort_order ASC`,
      session.id,
    );
    if (rows.length === 0) continue;

    if (session.warmup_enabled !== 1) {
      const inferred = configFromLegacyWarmup(rows);
      // Just past the old stamp, not "now": an edit made since on another
      // device must win over this automatic one.
      const stamp = session.updated_at + 1;
      await db.runAsync(
        `UPDATE session_templates
         SET warmup_enabled = 1,
             warmup_duration_min = ?,
             warmup_type = ?,
             warmup_band = ?,
             warmup_rope = ?,
             updated_at = ?,
             dirty = 1
         WHERE id = ?`,
        inferred.durationMin,
        inferred.type,
        inferred.band ? 1 : 0,
        inferred.rope ? 1 : 0,
        stamp,
        session.id,
      );
      const updated = await db.getFirstAsync<SessionTemplate>(
        "SELECT * FROM session_templates WHERE id = ?",
        session.id,
      );
      if (updated) {
        await enqueueSync({
          entityType: "sessionTemplate",
          entityLocalId: session.id,
          operation: "upsert",
          payload: sessionTemplateSyncPayload(updated),
          updatedAt: stamp,
        });
      }
    }

    for (const row of rows) {
      await db.runAsync("DELETE FROM workout_exercises WHERE id = ?", row.id);
      await enqueueSync({
        entityType: "workoutExercise",
        entityLocalId: row.id,
        operation: "delete",
        payload: {},
      });
    }
  }
}
