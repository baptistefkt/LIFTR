import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import schema from "./schema";

const MAX_OPERATIONS = 50;

const entityTypeValidator = v.union(
  v.literal("program"),
  v.literal("sessionTemplate"),
  v.literal("exercise"),
  v.literal("workoutExercise"),
  v.literal("workoutLog"),
  v.literal("setLog"),
  v.literal("sessionFeedback"),
  v.literal("recommendation"),
  v.literal("scheduleEntry"),
  v.literal("achievement"),
);

const operationValidator = v.union(v.literal("upsert"), v.literal("delete"));

const tableMap = {
  program: "programs",
  sessionTemplate: "sessionTemplates",
  exercise: "exercises",
  workoutExercise: "workoutExercises",
  workoutLog: "workoutLogs",
  setLog: "setLogs",
  sessionFeedback: "sessionFeedback",
  recommendation: "recommendations",
  scheduleEntry: "scheduleEntries",
  achievement: "achievements",
} as const;

type EntityType = keyof typeof tableMap;
type SyncedTable = (typeof tableMap)[EntityType];

const RESERVED_PAYLOAD_KEYS = new Set([
  "userId",
  "localId",
  "_id",
  "_creationTime",
]);

export const applyOperations = mutation({
  args: {
    operations: v.array(
      v.object({
        operationId: v.string(),
        entityType: entityTypeValidator,
        entityLocalId: v.string(),
        operation: operationValidator,
        payload: v.record(v.string(), v.any()),
        updatedAt: v.number(),
      }),
    ),
  },
  returns: v.object({
    results: v.array(
      v.object({
        operationId: v.string(),
        status: v.union(
          v.literal("applied"),
          v.literal("duplicate"),
          v.literal("stale"),
        ),
      }),
    ),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("NOT_AUTHENTICATED");
    }
    if (args.operations.length > MAX_OPERATIONS) {
      throw new Error(`TOO_MANY_OPERATIONS: max ${MAX_OPERATIONS}`);
    }

    const results: {
      operationId: string;
      status: "applied" | "duplicate" | "stale";
    }[] = [];

    for (const op of args.operations) {
      const existing = await ctx.db
        .query("syncOperations")
        .withIndex("by_user_operation", (q) =>
          q.eq("userId", userId).eq("operationId", op.operationId),
        )
        .unique();

      if (existing) {
        results.push({ operationId: op.operationId, status: "duplicate" });
        continue;
      }

      const outcome = await upsertEntity(ctx, userId, {
        entityType: op.entityType,
        entityLocalId: op.entityLocalId,
        operation: op.operation,
        payload: op.payload,
        updatedAt: op.updatedAt,
      });

      await ctx.db.insert("syncOperations", {
        userId,
        operationId: op.operationId,
        entityType: op.entityType,
        entityLocalId: op.entityLocalId,
        operation: op.operation,
        appliedAt: Date.now(),
      });

      results.push({ operationId: op.operationId, status: outcome });
    }

    return { results };
  },
});

export const listPendingRecommendations = query({
  args: {},
  returns: v.array(schema.doc("recommendations")),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return [];
    }
    return await ctx.db
      .query("recommendations")
      .withIndex("by_user_status", (q) =>
        q.eq("userId", userId).eq("status", "pending"),
      )
      .take(50);
  },
});

async function upsertEntity(
  ctx: MutationCtx,
  userId: Id<"users">,
  op: {
    entityType: EntityType;
    entityLocalId: string;
    operation: "upsert" | "delete";
    payload: Record<string, unknown>;
    updatedAt: number;
  },
): Promise<"applied" | "stale"> {
  const table = tableMap[op.entityType];

  if (op.operation === "delete") {
    const existing = await findByLocalId(ctx, table, userId, op.entityLocalId);
    if (existing) {
      await ctx.db.delete(existing._id);
    }
    return "applied";
  }

  const existing = await findByLocalId(ctx, table, userId, op.entityLocalId);
  if (existing && isStaleWrite(existing, op.entityType, op.updatedAt, op.payload)) {
    return "stale";
  }

  // Client SQLite uses null for unset optionals. Convex `v.optional()` rejects
  // null — the field must be omitted. Explicit nulls clear fields on replace.
  const { values: safePayload, clearedKeys } = normalizePayload(op.payload);
  // Feedback is written once and stores createdAt. Every other table stores updatedAt.
  const stamp =
    op.entityType === "sessionFeedback"
      ? {
          createdAt:
            typeof safePayload.createdAt === "number"
              ? safePayload.createdAt
              : op.updatedAt,
        }
      : { updatedAt: op.updatedAt };

  // Server ownership fields always win over anything in the client payload.
  if (existing) {
    const { _id: _existingId, _creationTime: _ct, ...current } = existing;
    const next: Record<string, unknown> = {
      ...current,
      ...safePayload,
      userId,
      localId: op.entityLocalId,
      ...stamp,
    };
    for (const key of clearedKeys) {
      delete next[key];
    }
    // Payload shape is validated loosely at the boundary; table schemas enforce at write time.
    await ctx.db.replace(existing._id, next as never);
  } else {
    await ctx.db.insert(table, {
      ...safePayload,
      userId,
      localId: op.entityLocalId,
      ...stamp,
    } as never);
  }
  return "applied";
}

/** Drop reserved keys; omit nulls (Convex optional ≠ nullable). */
function normalizePayload(payload: Record<string, unknown>) {
  const values: Record<string, unknown> = {};
  const clearedKeys: string[] = [];
  for (const [key, value] of Object.entries(payload)) {
    if (RESERVED_PAYLOAD_KEYS.has(key)) continue;
    if (value === null) {
      clearedKeys.push(key);
      continue;
    }
    values[key] = value;
  }
  return { values, clearedKeys };
}

function isStaleWrite(
  existing: { updatedAt?: number; createdAt?: number },
  entityType: EntityType,
  incomingUpdatedAt: number,
  payload: Record<string, unknown>,
) {
  if (entityType === "sessionFeedback") {
    const existingCreatedAt =
      typeof existing.createdAt === "number" ? existing.createdAt : null;
    const incomingCreatedAt =
      typeof payload.createdAt === "number" ? payload.createdAt : incomingUpdatedAt;
    return (
      existingCreatedAt != null && existingCreatedAt > incomingCreatedAt
    );
  }
  return (
    typeof existing.updatedAt === "number" &&
    existing.updatedAt > incomingUpdatedAt
  );
}

async function findByLocalId(
  ctx: MutationCtx,
  table: SyncedTable,
  userId: Id<"users">,
  localId: string,
) {
  switch (table) {
    case "programs":
      return await ctx.db
        .query("programs")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "sessionTemplates":
      return await ctx.db
        .query("sessionTemplates")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "exercises":
      return await ctx.db
        .query("exercises")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "workoutExercises":
      return await ctx.db
        .query("workoutExercises")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "workoutLogs":
      return await ctx.db
        .query("workoutLogs")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "setLogs":
      return await ctx.db
        .query("setLogs")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "sessionFeedback":
      return await ctx.db
        .query("sessionFeedback")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "recommendations":
      return await ctx.db
        .query("recommendations")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "scheduleEntries":
      return await ctx.db
        .query("scheduleEntries")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    case "achievements":
      return await ctx.db
        .query("achievements")
        .withIndex("by_user_local", (q) =>
          q.eq("userId", userId).eq("localId", localId),
        )
        .unique();
    default: {
      const _exhaustive: never = table;
      throw new Error(`Unknown table: ${_exhaustive}`);
    }
  }
}
