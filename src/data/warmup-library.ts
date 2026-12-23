import { LIBRARY_EXERCISES } from "@/data/library";
import {
  WARMUP_REST_SEC,
  WARMUP_TO_MAIN_REST_SEC,
  type WarmupArea,
  type WarmupEquipment,
  type WarmupPhase,
  type WarmupProfile,
} from "@/data/warmup-moves";

export type { WarmupArea, WarmupEquipment, WarmupPhase, WarmupProfile };
export { WARMUP_REST_SEC, WARMUP_TO_MAIN_REST_SEC };

export type WarmupExercise = WarmupProfile & {
  name: string;
};

function toWarmupExercise(
  name: string,
  profile: WarmupProfile,
): WarmupExercise {
  return { name, ...profile };
}

/** Derived view: every catalog move the warm-up generator may pick. */
export const WARMUP_EXERCISES: WarmupExercise[] = LIBRARY_EXERCISES.flatMap(
  (item) =>
    item.warmupProfile ? [toWarmupExercise(item.name, item.warmupProfile)] : [],
);

const BY_NAME = new Map(
  WARMUP_EXERCISES.map((item) => [item.name.toLowerCase(), item]),
);

export function getWarmupExercise(name: string): WarmupExercise | undefined {
  return BY_NAME.get(name.toLowerCase());
}

/** Near-identical moves. One warm-up takes at most one from each group. */
export const WARMUP_VARIANT_GROUPS: readonly (readonly string[])[] = [
  ["Jumping Jacks", "Jumping Jacks to Squat", "Seal Jacks"],
  ["Jump Rope", "Jump Rope Easy Bounce"],
  ["March in Place", "Standing March Brace"],
  ["Inchworm Walk", "Inchworms"],
  ["Bodyweight Squat", "Bodyweight Squat Pulse", "Band Squat", "Deep Squat Hold"],
  [
    "Glute Bridge",
    "Single-Leg Glute Bridge",
    "Band Glute Bridge",
    "Glute Bridge March",
  ],
  [
    "Dead Bug",
    "Dead Bug Heel Tap",
    "Dead Bug March",
    "Dead Bug Press",
    "Dead Bug Cross",
    "Band Dead Bug",
  ],
  ["Bird Dog", "Bird Dog Hold"],
  ["Side Plank", "Side Plank Reach"],
  ["Hollow Body Hold", "Hollow Rock"],
  ["Pelvic Tilt", "Pelvic Clock"],
  ["Scapular Push-Up", "Push-Up Plus"],
  ["Band Dislocates", "Band Pass-Through"],
  ["Open Books", "Side-Lying Windmill"],
];

const VARIANT_KEYS = new Map(
  WARMUP_VARIANT_GROUPS.flatMap((group) =>
    group.map((name) => [name, group[0]!] as const),
  ),
);

export function warmupVariantKey(name: string): string {
  return VARIANT_KEYS.get(name) ?? name;
}

/** Moves that work one side at a time, so the athlete has to swap. */
const ONE_SIDED = new Set([
  "Open Books",
  "Thread the Needle",
  "Thoracic Rotations",
  "Cross-Body Shoulder Stretch",
  "Wrist Flexor Stretch",
  "Wrist Extensor Stretch",
  "Shoulder CARs",
  "Cat Stretch Reach",
  "Neck Side Stretch",
  "Band Lat Stretch",
  "Leg Swings",
  "World's Greatest Stretch",
  "Ankle Circles",
  "Ankle Alphabet",
  "Ankle Rocks",
  "Band Ankle Dorsiflexion",
  "Hip Flexor Stretch",
  "Reverse Lunge Pulse",
  "Lateral Lunge",
  "Standing Quad Stretch",
  "Calf Stretch",
  "Figure-4 Stretch",
  "Hamstring Sweep",
  "Hip Airplane Prep",
  "Fire Hydrant",
  "Single-Leg Glute Bridge",
  "Side Plank",
  "Side Plank Reach",
  "Side-Lying Windmill",
  "Side-Lying Leg Raise",
  "Copenhagen Prep",
  "Kneeling Side Reach",
  "Band Side Bend",
  "Band Woodchop",
  "Band Pallof Press",
]);

export function warmupSwitchesSides(name: string): boolean {
  return ONE_SIDED.has(name);
}

/** Old freeform presets, kept only to recognize converted sessions. */
export const LEGACY_WARMUP_PRESET_NAMES: Record<
  "upper" | "lower" | "full",
  readonly string[]
> = {
  upper: [
    "Jumping Jacks",
    "Arm Circles",
    "Shoulder Rolls",
    "Thoracic Rotations",
    "Cat-Cow",
    "World's Greatest Stretch",
    "Dead Bug",
    "Inchworms",
  ],
  lower: [
    "Jumping Jacks",
    "Hip Circles",
    "Leg Swings",
    "Bodyweight Squat",
    "Reverse Lunge Pulse",
    "Glute Bridge",
    "World's Greatest Stretch",
    "Inchworms",
  ],
  full: [
    "Jumping Jacks",
    "Arm Circles",
    "Hip Circles",
    "Leg Swings",
    "Thoracic Rotations",
    "Bodyweight Squat",
    "Cat-Cow",
    "World's Greatest Stretch",
    "Glute Bridge",
    "Inchworms",
  ],
};
