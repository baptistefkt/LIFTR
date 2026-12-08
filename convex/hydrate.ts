import { paginationOptsValidator, paginationResultValidator } from "convex/server";
import { query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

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

const remoteEntityValidator = v.object({
  localId: v.string(),
  updatedAt: v.optional(v.number()),
  createdAt: v.optional(v.number()),
  fields: v.record(v.string(), v.any()),
});

/**
 * Paginated pull of one entity type for the signed-in user.
 * Client walks every entity type and merges with local SQLite (LWW).
 */
export const pullEntities = query({
  args: {
    entityType: entityTypeValidator,
    paginationOpts: paginationOptsValidator,
  },
  returns: paginationResultValidator(remoteEntityValidator),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return {
        page: [],
        isDone: true,
        continueCursor: "",
      };
    }

    const table = tableMap[args.entityType];
    const result = await ctx.db
      .query(table)
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .paginate(args.paginationOpts);

    return {
      ...result,
      page: result.page.map((doc) => {
        const {
          _id: _unusedId,
          _creationTime: _unusedCreation,
          userId: _unusedUser,
          localId,
          updatedAt,
          createdAt,
          ...fields
        } = doc as typeof doc & {
          localId: string;
          updatedAt?: number;
          createdAt?: number;
        };
        return {
          localId,
          updatedAt:
            typeof updatedAt === "number"
              ? updatedAt
              : typeof createdAt === "number"
                ? createdAt
                : undefined,
          createdAt: typeof createdAt === "number" ? createdAt : undefined,
          fields: fields as Record<string, unknown>,
        };
      }),
    };
  },
});
