import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DatabaseSync } from "node:sqlite";
import {
  runCatalogIdMigration,
  type MigrationDb,
  type QueueUpsert,
} from "./catalog-migration";
import { SQLITE_MIGRATIONS } from "./schema";

/** An install from before the catalogs were merged, on the real schema. */
function legacyInstall() {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON;");
  for (const migration of SQLITE_MIGRATIONS) raw.exec(migration.sql);
  raw.exec(`
    INSERT INTO programs (id, name, updated_at) VALUES ('p', 'P', 1);
    INSERT INTO session_templates (id, program_id, name, updated_at)
      VALUES ('s', 'p', 'S', 1);
    INSERT INTO exercises (id, name, origin, tracking_mode, updated_at) VALUES
      ('ex_uuid', 'Glute Bridge', 'library', 'reps', 1),
      ('ex_warmup_glute_bridge', 'Glute Bridge', 'warmup', 'duration', 1),
      ('ex_custom', 'Glute Bridge', 'custom', 'reps', 1);
    INSERT INTO workout_exercises
      (id, session_id, exercise_id, tracking_mode, sets, rest_sec, updated_at)
      VALUES ('we', 's', 'ex_uuid', 'reps', 3, 90, 5000);
    INSERT INTO workout_logs (id, started_at, status, updated_at)
      VALUES ('log', 1, 'completed', 1);
    INSERT INTO set_logs
      (id, workout_log_id, workout_exercise_id, exercise_id, set_number, status,
       section, updated_at) VALUES
      ('main', 'log', 'we', 'ex_uuid', 1, 'completed', 'main', 7000),
      ('warm', 'log', 'gen', 'ex_warmup_glute_bridge', 1, 'completed', 'warmup', 6000);
    INSERT INTO recommendations
      (id, exercise_id, field, current_value, proposed_value, reason, status,
       rule_version, updated_at)
      VALUES ('rec', 'ex_uuid', 'targetReps', 8, 9, 'add_rep', 'pending', '4', 8000);
    INSERT INTO session_feedback
      (id, workout_log_id, pain, pain_exercise_id, created_at)
      VALUES ('fb', 'log', 1, 'ex_uuid', 9000);
  `);

  const all = (sql: string, ...params: (string | number)[]) =>
    raw.prepare(sql).all(...params).map((row) => ({ ...row }));

  const db: MigrationDb = {
    getAllAsync: async <T>(sql: string, ...params: (string | number)[]) =>
      all(sql, ...params) as T[],
    getFirstAsync: async <T>(sql: string, ...params: (string | number)[]) =>
      (all(sql, ...params)[0] ?? null) as T | null,
    runAsync: async (sql, ...params) => raw.prepare(sql).run(...params),
    withTransactionAsync: async (task) => {
      raw.exec("BEGIN");
      try {
        await task();
        raw.exec("COMMIT");
      } catch (error) {
        raw.exec("ROLLBACK");
        throw error;
      }
    },
  };

  const queued: Parameters<QueueUpsert>[0][] = [];
  const queueUpsert: QueueUpsert = async (input) => {
    queued.push(input);
  };

  return { db, all, queued, queueUpsert };
}

describe("runCatalogIdMigration", () => {
  it("collapses duplicates and keeps all history, leaving custom alone", async () => {
    const { db, all, queueUpsert } = legacyInstall();
    await runCatalogIdMigration(db, queueUpsert);

    assert.deepEqual(
      all("SELECT id FROM exercises ORDER BY id").map((row) => row.id),
      ["ex_custom", "ex_glute_bridge"],
    );
    assert.deepEqual(
      all("SELECT id, exercise_id, section FROM set_logs ORDER BY id"),
      [
        { id: "main", exercise_id: "ex_glute_bridge", section: "main" },
        { id: "warm", exercise_id: "ex_glute_bridge", section: "warmup" },
      ],
    );
    for (const sql of [
      "SELECT exercise_id AS id FROM workout_exercises",
      "SELECT exercise_id AS id FROM recommendations",
      "SELECT pain_exercise_id AS id FROM session_feedback",
    ]) {
      assert.deepEqual(all(sql), [{ id: "ex_glute_bridge" }], sql);
    }
    assert.deepEqual(all("PRAGMA foreign_key_check"), []);
  });

  it("queues every rewritten record with a stamp the server will accept", async () => {
    const { db, all, queued, queueUpsert } = legacyInstall();
    await runCatalogIdMigration(db, queueUpsert);

    assert.deepEqual(
      Object.fromEntries(queued.map((op) => [op.entityLocalId, op.updatedAt])),
      { we: 6000, main: 8000, rec: 9000, fb: 9000, warm: 7000 },
    );
    for (const op of queued) {
      const id = op.payload.exerciseLocalId ?? op.payload.painExerciseLocalId;
      assert.equal(id, "ex_glute_bridge", op.entityLocalId);
    }
    // Local stamps match, so the next hydrate does not overwrite these rows.
    assert.deepEqual(all("SELECT updated_at FROM set_logs ORDER BY updated_at"), [
      { updated_at: 7000 },
      { updated_at: 8000 },
    ]);
    assert.equal(
      queued.find((op) => op.entityLocalId === "warm")?.payload.section,
      "warmup",
    );
  });

  it("does nothing the second time", async () => {
    const { db, queued, queueUpsert } = legacyInstall();
    await runCatalogIdMigration(db, queueUpsert);
    queued.length = 0;
    await runCatalogIdMigration(db, queueUpsert);
    assert.deepEqual(queued, []);
  });
});
