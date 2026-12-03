import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { components } from "./_generated/api";

export const createUser = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
  },
  returns: v.id("users"),
  handler: async (ctx) => {
    // Username/email is attached after createUser by the auth method
    // (setUsername) and synced via onSignIn / rememberEmail.
    const now = Date.now();
    const userId = await ctx.db.insert("users", {
      locale: "en",
      units: "metric",
      createdAt: now,
    });
    await ctx.db.insert("athleteProfiles", {
      userId,
      onboardingStatus: "pending",
      updatedAt: now,
    });
    return userId;
  },
});

export const onSignIn = internalMutation({
  args: {
    method: v.object({
      name: v.literal("usernamePassword"),
      profile: v.object({}),
    }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, { userId }) => {
    const username = await ctx.runQuery(
      components.authUsername.public.getUsername,
      { userId },
    );
    if (typeof username !== "string" || !username.includes("@")) {
      return null;
    }
    const email = username.trim().toLowerCase();
    if (!email || email.length > 100) return null;

    const conflict = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();
    if (conflict && conflict._id !== userId) {
      // Username component already owns uniqueness for login; skip email stamp.
      return null;
    }

    const user = await ctx.db.get(userId);
    if (user && user.email !== email) {
      await ctx.db.patch(userId, { email });
    }
    return null;
  },
});

export const rememberEmail = mutation({
  args: { email: v.string() },
  returns: v.null(),
  handler: async (ctx, { email }) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("NOT_AUTHENTICATED");
    }
    const address = email.trim().toLowerCase();
    if (!address.includes("@") || address.length > 100) {
      throw new Error("INVALID_EMAIL");
    }

    const conflict = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", address))
      .unique();
    if (conflict && conflict._id !== userId) {
      throw new Error("EMAIL_TAKEN");
    }

    await ctx.db.patch(userId, { email: address });
    return null;
  },
});

export const currentUser = query({
  args: {},
  returns: v.union(
    v.object({
      id: v.id("users"),
      email: v.union(v.string(), v.null()),
      locale: v.union(v.literal("en"), v.literal("fr")),
      units: v.union(v.literal("metric"), v.literal("imperial")),
    }),
    v.null(),
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    const user = await ctx.db.get(userId);
    if (!user) {
      return null;
    }
    return {
      id: user._id,
      email: user.email ?? null,
      locale: user.locale ?? "en",
      units: user.units ?? "metric",
    };
  },
});

export const updatePreferences = mutation({
  args: {
    locale: v.optional(v.union(v.literal("en"), v.literal("fr"))),
    units: v.optional(v.union(v.literal("metric"), v.literal("imperial"))),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new Error("NOT_AUTHENTICATED");
    }
    const patch: {
      locale?: "en" | "fr";
      units?: "metric" | "imperial";
    } = {};
    if (args.locale !== undefined) patch.locale = args.locale;
    if (args.units !== undefined) patch.units = args.units;
    if (Object.keys(patch).length === 0) return null;
    await ctx.db.patch(userId, patch);
    return null;
  },
});
