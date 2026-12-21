import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    email: v.optional(v.string()),
    locale: v.optional(v.union(v.literal("en"), v.literal("fr"))),
    units: v.optional(v.union(v.literal("metric"), v.literal("imperial"))),
    createdAt: v.optional(v.number()),
  }).index("by_email", ["email"]),

  athleteProfiles: defineTable({
    userId: v.id("users"),
    onboardingStatus: v.union(
      v.literal("pending"),
      v.literal("skipped"),
      v.literal("completed"),
    ),
    level: v.optional(
      v.union(
        v.literal("beginner"),
        v.literal("intermediate"),
        v.literal("advanced"),
      ),
    ),
    primaryGoal: v.optional(
      v.union(
        v.literal("hypertrophy"),
        v.literal("strength"),
        v.literal("endurance"),
        v.literal("fat_loss"),
        v.literal("general_fitness"),
      ),
    ),
    secondaryGoals: v.optional(
      v.array(
        v.union(
          v.literal("hypertrophy"),
          v.literal("strength"),
          v.literal("endurance"),
          v.literal("fat_loss"),
          v.literal("general_fitness"),
        ),
      ),
    ),
    customGoal: v.optional(v.string()),
    availableWeekdays: v.optional(v.array(v.number())),
    sessionsPerWeek: v.optional(v.number()),
    /** Equipment the athlete has access to (library taxonomy). */
    availableEquipment: v.optional(
      v.array(
        v.union(
          v.literal("bodyweight"),
          v.literal("dumbbell"),
          v.literal("barbell"),
          v.literal("bench"),
          v.literal("kettlebell"),
          v.literal("cable"),
          v.literal("machine"),
          v.literal("ez bar"),
        ),
      ),
    ),
    limitations: v.optional(v.string()),
    birthYear: v.optional(v.number()),
    weightKg: v.optional(v.number()),
    heightCm: v.optional(v.number()),
    updatedAt: v.number(),
  }).index("by_user", ["userId"]),

  programs: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    name: v.string(),
    status: v.union(v.literal("active"), v.literal("archived")),
    description: v.optional(v.string()),
    sortOrder: v.number(),
    /** Weekly calendar vs ordered rotation. Optional for docs written before the field existed. */
    scheduleMode: v.optional(
      v.union(v.literal("weekly"), v.literal("rotation")),
    ),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  sessionTemplates: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    programLocalId: v.string(),
    name: v.string(),
    sortOrder: v.number(),
    /** Monday-first weekday indexes (0=Mon … 6=Sun). Used only when the parent program is weekly. */
    scheduleWeekdays: v.optional(v.array(v.number())),
    /** Warm-up settings. Optional for docs written before the warm-up engine. */
    warmupEnabled: v.optional(v.boolean()),
    warmupDurationMin: v.optional(v.number()),
    warmupType: v.optional(
      v.union(
        v.literal("upper"),
        v.literal("lower"),
        v.literal("full"),
        v.literal("core"),
        v.literal("mobility"),
      ),
    ),
    warmupBand: v.optional(v.boolean()),
    warmupRope: v.optional(v.boolean()),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  exercises: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    muscleGroups: v.optional(v.array(v.string())),
    equipment: v.optional(v.string()),
    origin: v.union(
      v.literal("library"),
      v.literal("custom"),
      v.literal("warmup"),
    ),
    trackingMode: v.union(v.literal("reps"), v.literal("duration")),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  workoutExercises: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    sessionLocalId: v.string(),
    exerciseLocalId: v.string(),
    sortOrder: v.number(),
    trackingMode: v.union(v.literal("reps"), v.literal("duration")),
    sets: v.number(),
    targetReps: v.optional(v.number()),
    targetDurationSec: v.optional(v.number()),
    loadKg: v.optional(v.number()),
    restSec: v.number(),
    /** Session block: warm-up vs working exercises. Optional for older clients. */
    section: v.optional(v.union(v.literal("warmup"), v.literal("main"))),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  workoutLogs: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    sessionTemplateLocalId: v.optional(v.string()),
    programLocalId: v.optional(v.string()),
    startedAt: v.number(),
    completedAt: v.optional(v.number()),
    status: v.union(
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("interrupted"),
    ),
    durationSec: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  setLogs: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    workoutLogLocalId: v.string(),
    workoutExerciseLocalId: v.string(),
    exerciseLocalId: v.string(),
    setNumber: v.number(),
    status: v.union(v.literal("completed"), v.literal("skipped")),
    targetReps: v.optional(v.number()),
    actualReps: v.optional(v.number()),
    repsDelta: v.optional(v.number()),
    targetDurationSec: v.optional(v.number()),
    actualDurationSec: v.optional(v.number()),
    loadKg: v.optional(v.number()),
    restExtraSec: v.optional(v.number()),
    /** Copied from workout exercise at log time for analytics filtering. */
    section: v.optional(v.union(v.literal("warmup"), v.literal("main"))),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  sessionFeedback: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    workoutLogLocalId: v.string(),
    feel: v.optional(v.string()),
    pain: v.optional(v.boolean()),
    painExerciseLocalId: v.optional(v.string()),
    comment: v.optional(v.string()),
    skipReason: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  recommendations: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    exerciseLocalId: v.string(),
    workoutExerciseLocalId: v.optional(v.string()),
    field: v.union(
      v.literal("loadKg"),
      v.literal("targetReps"),
      v.literal("targetDurationSec"),
      v.literal("sets"),
    ),
    currentValue: v.number(),
    proposedValue: v.number(),
    reason: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("accepted"),
      v.literal("rejected"),
      v.literal("edited"),
    ),
    ruleVersion: v.string(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"])
    .index("by_user_status", ["userId", "status"]),

  scheduleEntries: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    sessionTemplateLocalId: v.string(),
    /** Local calendar date `YYYY-MM-DD`. */
    plannedDate: v.string(),
    status: v.union(
      v.literal("planned"),
      v.literal("cancelled"),
      v.literal("completed"),
    ),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"])
    .index("by_user_date", ["userId", "plannedDate"]),

  /** Unlocked badges. `localId` is the badge id; XP and levels are derived. */
  achievements: defineTable({
    userId: v.id("users"),
    localId: v.string(),
    unlockedAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_local", ["userId", "localId"]),

  // Idempotency log only — payloads live on the entity tables, not here.
  // `payload` is optional for docs written before we stopped storing it.
  syncOperations: defineTable({
    userId: v.id("users"),
    operationId: v.string(),
    entityType: v.string(),
    entityLocalId: v.string(),
    operation: v.string(),
    payload: v.optional(v.any()),
    appliedAt: v.number(),
  })
    .index("by_user_operation", ["userId", "operationId"])
    .index("by_user", ["userId"])
    .index("by_appliedAt", ["appliedAt"]),
});
