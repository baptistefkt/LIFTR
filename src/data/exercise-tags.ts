import type { WarmupProfile } from "@/data/warmup-moves";

export const EXERCISE_TAGS = [
  "strength",
  "mobility",
  "cardio",
  "core",
] as const;

export type ExerciseTag = (typeof EXERCISE_TAGS)[number];

const TAG_ORDER = new Map(EXERCISE_TAGS.map((tag, index) => [tag, index]));

/** Manual corrections when derivation would mis-label a move. */
const TAG_OVERRIDES: Record<string, readonly ExerciseTag[]> = {
  superman: ["strength", "core"],
};

function sortTags(tags: Iterable<ExerciseTag>): ExerciseTag[] {
  return [...new Set(tags)].sort(
    (a, b) => (TAG_ORDER.get(a) ?? 0) - (TAG_ORDER.get(b) ?? 0),
  );
}

function hasCoreMuscle(muscleGroups: readonly string[]): boolean {
  return muscleGroups.includes("abdominals");
}

/**
 * Browse tags for a catalog move: what the move is.
 * A warm-up profile's `types` only say which warm-ups it suits, so they are
 * ignored here (Jump Rope fits a mobility warm-up but is not mobility work).
 */
export function deriveExerciseTags(input: {
  name: string;
  muscleGroups: readonly string[];
  warmupProfile?: WarmupProfile | null;
  fromStrengthLibrary: boolean;
}): ExerciseTag[] {
  const override = TAG_OVERRIDES[input.name.toLowerCase()];
  if (override) return sortTags(override);

  const tags = new Set<ExerciseTag>();
  if (input.fromStrengthLibrary) tags.add("strength");

  const phase = input.warmupProfile?.phase;
  if (phase === "pulse") tags.add("cardio");
  if (phase === "mobility") tags.add("mobility");
  if (phase === "activation") tags.add("strength");

  if (hasCoreMuscle(input.muscleGroups)) tags.add("core");

  if (tags.size === 0) tags.add("strength");
  return sortTags(tags);
}

/** Custom / unknown names default to strength. */
export function defaultCustomTags(): ExerciseTag[] {
  return ["strength"];
}

export function matchesExerciseTag(
  tags: readonly ExerciseTag[],
  filter: ExerciseTag | null,
): boolean {
  if (!filter) return true;
  return tags.includes(filter);
}
