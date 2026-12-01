/** Tokens that usually mark a more specific / advanced variant. */
const VARIANT_TOKENS = new Set([
  "alternate",
  "alternating",
  "assisted",
  "band",
  "bands",
  "bent",
  "box",
  "cable",
  "chains",
  "chair",
  "close",
  "decline",
  "drag",
  "floor",
  "frankenstein",
  "front",
  "grip",
  "hammer",
  "incline",
  "jefferson",
  "jerk",
  "kneeling",
  "leverage",
  "lying",
  "machine",
  "medium",
  "neutral",
  "olympic",
  "one",
  "overhead",
  "powerlifting",
  "preacher",
  "pulley",
  "rear",
  "reverse",
  "seated",
  "shotgun",
  "single",
  "sled",
  "smith",
  "spider",
  "standing",
  "suspended",
  "upright",
  "wide",
  "with",
  "zottman",
]);

/** Common primary lift nouns — prefer these over stretches, hops, etc. */
const MOVEMENT_TOKENS = new Set([
  "clean",
  "crunch",
  "curl",
  "deadlift",
  "dip",
  "extension",
  "fly",
  "flye",
  "flyes",
  "hinge",
  "lunge",
  "press",
  "pull",
  "pulldown",
  "raise",
  "row",
  "shrug",
  "squat",
  "thrust",
]);

/** Non-lift activities that share adjectives like "lateral". */
const NON_LIFT_TOKENS = new Set([
  "bike",
  "bound",
  "circle",
  "circles",
  "hop",
  "hops",
  "jump",
  "roller",
  "rowing",
  "smr",
  "sprint",
  "stretch",
  "throw",
  "walk",
  "walking",
]);

const EQUIPMENT_BOOST: Record<string, number> = {
  dumbbell: 28,
  barbell: 26,
  kettlebell: 12,
  cable: 8,
  bodyweight: 4,
  machine: 2,
  band: 0,
};

function tokens(value: string) {
  return value
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function tokenMatches(hay: string, needle: string) {
  return hay === needle || hay.startsWith(needle) || needle.startsWith(hay);
}

/**
 * Higher = more basic / relevant for the query.
 * Prefers short names, few variant modifiers, and common free-weight gear.
 */
export function scoreExerciseMatch(
  name: string,
  equipment: string | null | undefined,
  query: string,
) {
  const needle = query.trim().toLowerCase();
  if (!needle) return 0;

  const nameTokens = tokens(name);
  const queryTokens = tokens(needle);
  if (nameTokens.length === 0 || queryTokens.length === 0) return 0;

  const normalized = nameTokens.join(" ");
  let score = 0;

  if (normalized === needle) score += 1000;

  const allQueryPresent = queryTokens.every((qt) =>
    nameTokens.some((nt) => tokenMatches(nt, qt)),
  );
  if (!allQueryPresent) return Number.NEGATIVE_INFINITY;

  // How much of the name is "explained" by the query — basics score higher.
  const covered = nameTokens.filter((nt) =>
    queryTokens.some((qt) => tokenMatches(nt, qt)),
  ).length;
  score += Math.round((covered / nameTokens.length) * 300);

  // Shorter names tend to be the canonical movement.
  score += Math.max(0, 110 - nameTokens.length * 14);

  const joined = name.toLowerCase();
  const phraseAt = joined.indexOf(needle);
  if (phraseAt === 0) score += 100;
  else if (phraseAt > 0) score += 35;
  else if (
    nameTokens[0] &&
    queryTokens.some((qt) => tokenMatches(nameTokens[0], qt))
  ) {
    score += 55;
  }

  let hasMovement = false;
  let hasNonLift = false;
  for (const token of nameTokens) {
    if (VARIANT_TOKENS.has(token)) score -= 20;
    if (MOVEMENT_TOKENS.has(token)) {
      hasMovement = true;
      score += 55;
    }
    if (NON_LIFT_TOKENS.has(token)) {
      hasNonLift = true;
      score -= 90;
    }
  }

  // Bare adjective queries ("lateral") should surface raises/presses, not hops.
  if (queryTokens.length === 1 && hasMovement && !hasNonLift) score += 50;
  if (queryTokens.length === 1 && hasNonLift) score -= 40;

  // This library's basic lateral raise is named "Side Lateral Raise".
  if (
    nameTokens.includes("side") &&
    nameTokens.includes("lateral") &&
    nameTokens.includes("raise") &&
    nameTokens.length <= 4
  ) {
    score += 55;
  }

  score += EQUIPMENT_BOOST[equipment ?? ""] ?? 0;

  // Prefer names that end on the queried movement ("Barbell Squat" > "Squat Jerk").
  const last = nameTokens[nameTokens.length - 1];
  if (last && queryTokens.some((qt) => tokenMatches(last, qt))) score += 70;
  else if (last && MOVEMENT_TOKENS.has(last)) score += 15;

  // Leading equipment word is redundant with the equipment field.
  if (equipment && nameTokens[0] === equipment) score -= 6;

  return score;
}

export function compareExerciseMatches(
  a: { name: string; equipment?: string | null },
  b: { name: string; equipment?: string | null },
  query: string,
) {
  const diff =
    scoreExerciseMatch(b.name, b.equipment, query) -
    scoreExerciseMatch(a.name, a.equipment, query);
  if (diff !== 0) return diff;
  return a.name.localeCompare(b.name);
}
