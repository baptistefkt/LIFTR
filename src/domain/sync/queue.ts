import { getDb } from "@/db/client";
import { createId } from "@/lib/id";
import { api } from "../../../convex/_generated/api";
import type { ConvexReactClient } from "convex/react";

export type SyncEntityType =
  | "program"
  | "sessionTemplate"
  | "exercise"
  | "workoutExercise"
  | "workoutLog"
  | "setLog"
  | "sessionFeedback"
  | "recommendation";

export async function enqueueSync(input: {
  entityType: SyncEntityType;
  entityLocalId: string;
  operation: "upsert" | "delete";
  payload: Record<string, unknown>;
}) {
  const db = await getDb();
  await db.runAsync(
    `INSERT INTO sync_queue
      (id, entity_type, entity_local_id, operation, payload, updated_at, attempts, last_error)
     VALUES (?, ?, ?, ?, ?, ?, 0, NULL)`,
    createId("sync"),
    input.entityType,
    input.entityLocalId,
    input.operation,
    JSON.stringify(omitUndefined(input.payload)),
    Date.now(),
  );
}

/**
 * Drop undefined only. Nulls stay in the queue payload so the server can clear
 * optional Convex fields (server omits nulls / deletes keys on replace).
 */
function omitUndefined(payload: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined),
  );
}

export async function flushSyncQueue(client: ConvexReactClient) {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string;
    entity_type: string;
    entity_local_id: string;
    operation: string;
    payload: string;
    updated_at: number;
  }>("SELECT * FROM sync_queue ORDER BY updated_at ASC LIMIT 50");

  if (rows.length === 0) {
    return { flushed: 0 };
  }

  const operations = rows.map((row) => ({
    operationId: row.id,
    entityType: row.entity_type as SyncEntityType,
    entityLocalId: row.entity_local_id,
    operation: row.operation as "upsert" | "delete",
    payload: JSON.parse(row.payload) as Record<string, unknown>,
    updatedAt: row.updated_at,
  }));

  try {
    const result = await client.mutation(api.sync.applyOperations, {
      operations,
    });
    for (const item of result.results) {
      await db.runAsync("DELETE FROM sync_queue WHERE id = ?", item.operationId);
    }
    return { flushed: result.results.length };
  } catch (error) {
    for (const row of rows) {
      await db.runAsync(
        `UPDATE sync_queue
         SET attempts = attempts + 1, last_error = ?
         WHERE id = ?`,
        error instanceof Error ? error.message : "sync_failed",
        row.id,
      );
    }
    throw error;
  }
}

export async function getSyncQueueCount() {
  const db = await getDb();
  const row = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM sync_queue",
  );
  return row?.c ?? 0;
}
