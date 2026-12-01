import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

const RETENTION_MS = 14 * 24 * 60 * 60 * 1000;
const BATCH_SIZE = 200;

/** Delete old sync idempotency rows in batches; reschedule if more remain. */
export const pruneSyncOperations = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const cutoff = Date.now() - RETENTION_MS;
    const rows = await ctx.db
      .query("syncOperations")
      .withIndex("by_appliedAt", (q) => q.lt("appliedAt", cutoff))
      .take(BATCH_SIZE);

    for (const row of rows) {
      await ctx.db.delete(row._id);
    }

    if (rows.length === BATCH_SIZE) {
      await ctx.scheduler.runAfter(0, internal.crons.pruneSyncOperations, {});
    }
    return null;
  },
});

const crons = cronJobs();
crons.interval(
  "prune sync operations",
  { hours: 24 },
  internal.crons.pruneSyncOperations,
  {},
);

export default crons;
