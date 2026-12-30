import { getDb } from "@/db/client";
import { createId } from "@/lib/id";
import { notifySyncQueueChanged } from "@/lib/sync-events";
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
  | "recommendation"
  | "scheduleEntry"
  | "achievement";

export async function enqueueSync(input: {
  entityType: SyncEntityType;
  entityLocalId: string;
  operation: "upsert" | "delete";
  payload: Record<string, unknown>;
  /** Last-write-wins stamp. Defaults to now. */
  updatedAt?: number;
}) {
  const db = await getDb();
  // Payloads are full snapshots and the server is last-write-wins, so a newer
  // op supersedes any pending upsert for the same entity. Coalescing keeps the
  // queue small (e.g. tapping a stepper ten times queues one write, not ten) and
  // drops upserts that a delete would erase anyway.
  await db.runAsync(
    "DELETE FROM sync_queue WHERE entity_type = ? AND entity_local_id = ? AND operation = 'upsert'",
    input.entityType,
    input.entityLocalId,
  );
  await db.runAsync(
    `INSERT INTO sync_queue
      (id, entity_type, entity_local_id, operation, payload, updated_at, attempts, last_error)
     VALUES (?, ?, ?, ?, ?, ?, 0, NULL)`,
    createId("sync"),
    input.entityType,
    input.entityLocalId,
    input.operation,
    JSON.stringify(omitUndefined(input.payload)),
    input.updatedAt ?? Date.now(),
  );
  notifySyncQueueChanged();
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

const BATCH_SIZE = 50;
const MAX_BATCHES_PER_FLUSH = 20;

let flushInFlight: Promise<{ flushed: number }> | null = null;

/**
 * Pushes the whole queue, one server batch at a time. Concurrent callers share
 * the same run so a slow network can never send the same operations twice.
 */
export function flushSyncQueue(client: ConvexReactClient) {
  if (flushInFlight) return flushInFlight;
  const run = (async () => {
    let flushed = 0;
    for (let batch = 0; batch < MAX_BATCHES_PER_FLUSH; batch += 1) {
      const sent = await flushBatch(client);
      flushed += sent;
      if (sent < BATCH_SIZE) break;
    }
    return { flushed };
  })().finally(() => {
    flushInFlight = null;
  });
  flushInFlight = run;
  return run;
}

async function flushBatch(client: ConvexReactClient) {
  const db = await getDb();
  const rows = await db.getAllAsync<{
    id: string;
    entity_type: string;
    entity_local_id: string;
    operation: string;
    payload: string;
    updated_at: number;
  }>(
    "SELECT * FROM sync_queue ORDER BY updated_at ASC, rowid ASC LIMIT ?",
    BATCH_SIZE,
  );

  if (rows.length === 0) return 0;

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
    await db.withTransactionAsync(async () => {
      for (const item of result.results) {
        await db.runAsync(
          "DELETE FROM sync_queue WHERE id = ?",
          item.operationId,
        );
      }
    });
    return result.results.length;
  } catch (error) {
    const message = error instanceof Error ? error.message : "sync_failed";
    await db.withTransactionAsync(async () => {
      for (const row of rows) {
        await db.runAsync(
          `UPDATE sync_queue
           SET attempts = attempts + 1, last_error = ?
           WHERE id = ?`,
          message,
          row.id,
        );
      }
    });
    throw error;
  }
}

export async function getSyncQueueCount() {
  const status = await getSyncStatus();
  return status.pendingCount;
}

export type SyncStatus = {
  pendingCount: number;
  failedCount: number;
  lastError: string | null;
};

/** Pending queue depth plus whether any rows have recorded a sync failure. */
export async function getSyncStatus(): Promise<SyncStatus> {
  const db = await getDb();
  const pending = await db.getFirstAsync<{ c: number }>(
    "SELECT COUNT(*) as c FROM sync_queue",
  );
  const failed = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM sync_queue
     WHERE attempts > 0 AND last_error IS NOT NULL`,
  );
  const latestError = await db.getFirstAsync<{ last_error: string | null }>(
    `SELECT last_error FROM sync_queue
     WHERE last_error IS NOT NULL
     ORDER BY attempts DESC, updated_at DESC
     LIMIT 1`,
  );
  return {
    pendingCount: pending?.c ?? 0,
    failedCount: failed?.c ?? 0,
    lastError: latestError?.last_error ?? null,
  };
}
