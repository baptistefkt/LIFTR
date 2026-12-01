import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id, TableNames } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

const tableMap = {
  program: "programs",
  sessionTemplate: "sessionTemplates",
  exercise: "exercises",
  workoutExercise: "workoutExercises",
  workoutLog: "workoutLogs",
  setLog: "setLogs",
  sessionFeedback: "sessionFeedback",
  recommendation: "recommendations",
} as const;

type EntityType = keyof typeof tableMap;

export const applyOperations = mutation({
  args: {
    operations: v.array(
      v.object({
        operationId: v.string(),
        entityType: v.string(),
        entityLocalId: v.string(),
        operation: v.string(),
        payload: v.any(),
        updatedAt: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("NOT_AUTHENTICATED");
    }

    const results: { operationId: string; status: "applied" | "duplicate" }[] =
      [];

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

      await upsertEntity(ctx, userId, {
        entityType: op.entityType as EntityType,
        entityLocalId: op.entityLocalId,
        operation: op.operation,
        payload: op.payload as Record<string, unknown>,
        updatedAt: op.updatedAt,
      });

      await ctx.db.insert("syncOperations", {
        userId,
        operationId: op.operationId,
        entityType: op.entityType,
        entityLocalId: op.entityLocalId,
        operation: op.operation,
        payload: op.payload,
        appliedAt: Date.now(),
      });

      results.push({ operationId: op.operationId, status: "applied" });
    }

    return { results };
  },
});

export const listPendingRecommendations = query({
  args: {},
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
    operation: string;
    payload: Record<string, unknown>;
    updatedAt: number;
  },
) {
  const table = tableMap[op.entityType];
  if (!table) {
    throw new Error(`Unknown entityType: ${op.entityType}`);
  }

  if (op.operation === "delete") {
    const existing = await findByLocalId(ctx, table, userId, op.entityLocalId);
    if (existing) {
      await ctx.db.delete(existing._id);
    }
    return;
  }

  const existing = await findByLocalId(ctx, table, userId, op.entityLocalId);
  // Feedback is written once and stores createdAt. Every other table stores updatedAt.
  const stamp =
    op.entityType === "sessionFeedback"
      ? {
          createdAt:
            typeof op.payload.createdAt === "number"
              ? op.payload.createdAt
              : op.updatedAt,
        }
      : { updatedAt: op.updatedAt };
  const doc = {
    userId,
    localId: op.entityLocalId,
    ...op.payload,
    ...stamp,
  };

  if (existing) {
    await ctx.db.patch(existing._id, doc as never);
  } else {
    await ctx.db.insert(table, doc as never);
  }
}

async function findByLocalId(
  ctx: MutationCtx,
  table: (typeof tableMap)[EntityType],
  userId: Id<"users">,
  localId: string,
) {
  // Each synced table exposes by_user_local; cast keeps this helper generic.
  return await (ctx.db as any)
    .query(table as TableNames)
    .withIndex("by_user_local", (q: any) =>
      q.eq("userId", userId).eq("localId", localId),
    )
    .unique();
}
