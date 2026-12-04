import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";

const goalValidator = v.union(
  v.literal("hypertrophy"),
  v.literal("strength"),
  v.literal("endurance"),
  v.literal("fat_loss"),
  v.literal("general_fitness"),
);

const levelValidator = v.union(
  v.literal("beginner"),
  v.literal("intermediate"),
  v.literal("advanced"),
);

const equipmentValidator = v.union(
  v.literal("bodyweight"),
  v.literal("dumbbell"),
  v.literal("barbell"),
  v.literal("bench"),
  v.literal("kettlebell"),
  v.literal("cable"),
  v.literal("machine"),
  v.literal("ez bar"),
);

const ALLOWED_EQUIPMENT = [
  "bodyweight",
  "dumbbell",
  "barbell",
  "bench",
  "kettlebell",
  "cable",
  "machine",
  "ez bar",
] as const;

type AllowedEquipment = (typeof ALLOWED_EQUIPMENT)[number];

const onboardingStatusValidator = v.union(
  v.literal("pending"),
  v.literal("skipped"),
  v.literal("completed"),
);

const profileReturnValidator = v.object({
  onboardingStatus: onboardingStatusValidator,
  level: v.union(levelValidator, v.null()),
  primaryGoal: v.union(goalValidator, v.null()),
  secondaryGoals: v.array(goalValidator),
  customGoal: v.union(v.string(), v.null()),
  availableWeekdays: v.array(v.number()),
  sessionsPerWeek: v.union(v.number(), v.null()),
  availableEquipment: v.array(equipmentValidator),
  limitations: v.union(v.string(), v.null()),
  birthYear: v.union(v.number(), v.null()),
  weightKg: v.union(v.number(), v.null()),
  heightCm: v.union(v.number(), v.null()),
});

const MAX_CUSTOM_GOAL = 80;
const MAX_LIMITATIONS = 500;
const MIN_BIRTH_YEAR = 1920;
const MAX_SESSIONS_PER_WEEK = 14;

function emptyProfile() {
  return {
    onboardingStatus: "pending" as const,
    level: null,
    primaryGoal: null,
    secondaryGoals: [] as (
      | "hypertrophy"
      | "strength"
      | "endurance"
      | "fat_loss"
      | "general_fitness"
    )[],
    customGoal: null,
    availableWeekdays: [] as number[],
    sessionsPerWeek: null,
    availableEquipment: [] as AllowedEquipment[],
    limitations: null,
    birthYear: null,
    weightKg: null,
    heightCm: null,
  };
}

function shapeProfile(
  doc: {
    onboardingStatus: "pending" | "skipped" | "completed";
    level?: "beginner" | "intermediate" | "advanced";
    primaryGoal?:
      | "hypertrophy"
      | "strength"
      | "endurance"
      | "fat_loss"
      | "general_fitness";
    secondaryGoals?: (
      | "hypertrophy"
      | "strength"
      | "endurance"
      | "fat_loss"
      | "general_fitness"
    )[];
    customGoal?: string;
    availableWeekdays?: number[];
    sessionsPerWeek?: number;
    availableEquipment?: AllowedEquipment[];
    limitations?: string;
    birthYear?: number;
    weightKg?: number;
    heightCm?: number;
  } | null,
) {
  if (!doc) return emptyProfile();
  return {
    onboardingStatus: doc.onboardingStatus,
    level: doc.level ?? null,
    primaryGoal: doc.primaryGoal ?? null,
    secondaryGoals: doc.secondaryGoals ?? [],
    customGoal: doc.customGoal ?? null,
    availableWeekdays: doc.availableWeekdays ?? [],
    sessionsPerWeek: doc.sessionsPerWeek ?? null,
    availableEquipment: normalizeEquipment(doc.availableEquipment) ?? [],
    limitations: doc.limitations ?? null,
    birthYear: doc.birthYear ?? null,
    weightKg: doc.weightKg ?? null,
    heightCm: doc.heightCm ?? null,
  };
}

async function requireUserId(ctx: MutationCtx): Promise<Id<"users">> {
  const userId = await getAuthUserId(ctx);
  if (userId === null) {
    throw new Error("NOT_AUTHENTICATED");
  }
  return userId;
}

async function getProfileDoc(ctx: MutationCtx, userId: Id<"users">) {
  return await ctx.db
    .query("athleteProfiles")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .unique();
}

async function upsertProfile(
  ctx: MutationCtx,
  userId: Id<"users">,
  patch: Record<string, unknown>,
) {
  const existing = await getProfileDoc(ctx, userId);
  const updatedAt = Date.now();
  if (existing) {
    await ctx.db.patch(existing._id, { ...patch, updatedAt });
    return;
  }
  await ctx.db.insert("athleteProfiles", {
    userId,
    onboardingStatus: "pending",
    updatedAt,
    ...patch,
  });
}

function normalizeWeekdays(days: number[] | undefined): number[] | undefined {
  if (days === undefined) return undefined;
  const cleaned = [
    ...new Set(days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
  ].sort((a, b) => a - b);
  return cleaned;
}

function normalizeEquipment(
  items: readonly string[] | undefined,
): AllowedEquipment[] | undefined {
  if (items === undefined) return undefined;
  const allowed = new Set<string>(ALLOWED_EQUIPMENT);
  const order = new Map(
    ALLOWED_EQUIPMENT.map((value, index) => [value, index]),
  );
  const cleaned = [
    ...new Set(items.filter((item): item is AllowedEquipment => allowed.has(item))),
  ].sort(
    (a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0),
  );
  return cleaned;
}

function trimOptional(
  value: string | undefined,
  max: number,
): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim().slice(0, max);
  return trimmed.length > 0 ? trimmed : undefined;
}

export const mine = query({
  args: {},
  returns: v.union(profileReturnValidator, v.null()),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    const doc = await ctx.db
      .query("athleteProfiles")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .unique();
    // Missing row = never onboarded (existing accounts before this feature).
    return shapeProfile(doc);
  },
});

export const saveStep = mutation({
  args: {
    level: v.optional(levelValidator),
    primaryGoal: v.optional(goalValidator),
    secondaryGoals: v.optional(v.array(goalValidator)),
    customGoal: v.optional(v.string()),
    availableWeekdays: v.optional(v.array(v.number())),
    sessionsPerWeek: v.optional(v.number()),
    availableEquipment: v.optional(v.array(v.string())),
    limitations: v.optional(v.string()),
    birthYear: v.optional(v.number()),
    weightKg: v.optional(v.number()),
    heightCm: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await requireUserId(ctx);
    const nowYear = new Date().getFullYear();

    const patch: Record<string, unknown> = {};

    if (args.level !== undefined) patch.level = args.level;
    if (args.primaryGoal !== undefined) patch.primaryGoal = args.primaryGoal;
    if (args.secondaryGoals !== undefined) {
      const primary = args.primaryGoal;
      patch.secondaryGoals = args.secondaryGoals.filter(
        (goal) => goal !== primary,
      );
    }
    if (args.customGoal !== undefined) {
      const custom = trimOptional(args.customGoal, MAX_CUSTOM_GOAL);
      if (custom !== undefined) patch.customGoal = custom;
    }
    if (args.availableWeekdays !== undefined) {
      patch.availableWeekdays = normalizeWeekdays(args.availableWeekdays) ?? [];
    }
    if (args.sessionsPerWeek !== undefined) {
      const n = Math.round(args.sessionsPerWeek);
      if (n < 1 || n > MAX_SESSIONS_PER_WEEK) {
        throw new Error("INVALID_SESSIONS_PER_WEEK");
      }
      patch.sessionsPerWeek = n;
    }
    if (args.availableEquipment !== undefined) {
      patch.availableEquipment = normalizeEquipment(args.availableEquipment) ?? [];
    }
    if (args.limitations !== undefined) {
      const text = trimOptional(args.limitations, MAX_LIMITATIONS);
      if (text !== undefined) patch.limitations = text;
    }
    if (args.birthYear !== undefined) {
      const year = Math.round(args.birthYear);
      if (year < MIN_BIRTH_YEAR || year > nowYear) {
        throw new Error("INVALID_BIRTH_YEAR");
      }
      patch.birthYear = year;
    }
    if (args.weightKg !== undefined) {
      if (!(args.weightKg > 0) || args.weightKg > 500) {
        throw new Error("INVALID_WEIGHT");
      }
      patch.weightKg = args.weightKg;
    }
    if (args.heightCm !== undefined) {
      if (!(args.heightCm > 0) || args.heightCm > 300) {
        throw new Error("INVALID_HEIGHT");
      }
      patch.heightCm = args.heightCm;
    }

    await upsertProfile(ctx, userId, patch);
    return null;
  },
});

export const skipOnboarding = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    await upsertProfile(ctx, userId, { onboardingStatus: "skipped" });
    return null;
  },
});

export const completeOnboarding = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const userId = await requireUserId(ctx);
    await upsertProfile(ctx, userId, { onboardingStatus: "completed" });
    return null;
  },
});
