import { librarySlug } from "@/i18n/slug";
import type { WarmupType } from "@/domain/warmup/config";

export type WarmupEquipment = "bodyweight" | "mat" | "rope" | "band";

export type WarmupPhase = "pulse" | "mobility" | "activation";

/** Joints and muscle groups a warm-up move prepares. */
export type WarmupArea =
  | "neck"
  | "shoulders"
  | "shoulder_blades"
  | "upper_back"
  | "elbows"
  | "wrists"
  | "trunk"
  | "trunk_bracing"
  | "rotation"
  | "side_bending"
  | "lower_back"
  | "pelvis"
  | "hips"
  | "knees"
  | "ankles"
  | "glutes"
  | "hamstrings"
  | "quads";

export type WarmupExercise = {
  name: string;
  defaultDurationSec: number;
  restSec: number;
  equipment: WarmupEquipment;
  muscleGroups: string[];
  types: readonly WarmupType[];
  areas: readonly WarmupArea[];
  phase: WarmupPhase;
};

/** Rest between warmup moves (seconds). */
export const WARMUP_REST_SEC = 5;

/** Transition after the last warmup move before the first main exercise. */
export const WARMUP_TO_MAIN_REST_SEC = 30;

/** Stable local id so warm-up history resolves on every device. */
export function warmupExerciseId(name: string): string {
  return `ex_warmup_${librarySlug(name)}`;
}

function move(
  name: string,
  defaultDurationSec: number,
  equipment: WarmupEquipment,
  phase: WarmupPhase,
  types: readonly WarmupType[],
  areas: readonly WarmupArea[],
  muscleGroups: string[],
): WarmupExercise {
  return {
    name,
    defaultDurationSec,
    restSec: WARMUP_REST_SEC,
    equipment,
    muscleGroups,
    types,
    areas,
    phase,
  };
}

export const WARMUP_EXERCISES: WarmupExercise[] = [
  // Pulse
  move("Jumping Jacks", 45, "bodyweight", "pulse", ["upper", "lower", "full"], ["shoulders", "hips", "ankles"], ["full_body"]),
  move("High Knees", 30, "bodyweight", "pulse", ["lower", "full"], ["hips", "knees"], ["quadriceps", "hip_flexors"]),
  move("Butt Kicks", 30, "bodyweight", "pulse", ["lower", "full"], ["knees", "hamstrings"], ["hamstrings"]),
  move("Jump Rope", 45, "rope", "pulse", ["upper", "lower", "full", "core", "mobility"], ["ankles", "knees"], ["calves", "full_body"]),
  move("March in Place", 40, "bodyweight", "pulse", ["lower", "full", "mobility"], ["hips", "knees"], ["hip_flexors"]),
  move("Seal Jacks", 40, "bodyweight", "pulse", ["upper", "full"], ["shoulders", "shoulder_blades"], ["shoulders"]),
  move("Lateral Shuffle", 30, "bodyweight", "pulse", ["lower", "full"], ["hips", "knees", "ankles"], ["glutes", "quadriceps"]),
  move("Skater Hops", 30, "bodyweight", "pulse", ["lower", "full"], ["hips", "knees", "ankles"], ["glutes"]),
  move("Inchworm Walk", 30, "mat", "pulse", ["upper", "full", "mobility"], ["hamstrings", "shoulders", "wrists"], ["hamstrings", "shoulders"]),
  move("Arm Swings", 30, "bodyweight", "pulse", ["upper", "full", "mobility"], ["shoulders", "upper_back"], ["shoulders"]),
  move("Bodyweight Squat Pulse", 30, "bodyweight", "pulse", ["lower", "full"], ["knees", "quads", "glutes"], ["quadriceps", "glutes"]),
  move("Jumping Jacks to Squat", 40, "bodyweight", "pulse", ["lower", "full"], ["hips", "knees", "ankles"], ["full_body"]),

  // Upper / mobility
  move("Arm Circles", 30, "bodyweight", "mobility", ["upper", "full", "mobility"], ["shoulders"], ["shoulders"]),
  move("Shoulder Rolls", 30, "bodyweight", "mobility", ["upper", "full", "mobility"], ["shoulders", "neck"], ["shoulders"]),
  move("Neck Circles", 20, "bodyweight", "mobility", ["upper", "mobility"], ["neck"], ["neck"]),
  move("Chin Tucks", 20, "bodyweight", "mobility", ["upper", "mobility"], ["neck"], ["neck"]),
  move("Wrist Circles", 20, "bodyweight", "mobility", ["upper", "mobility"], ["wrists"], ["forearms"]),
  move("Wrist Flexor Stretch", 20, "bodyweight", "mobility", ["upper", "mobility"], ["wrists", "elbows"], ["forearms"]),
  move("Wrist Extensor Stretch", 20, "bodyweight", "mobility", ["upper", "mobility"], ["wrists"], ["forearms"]),
  move("Elbow Circles", 20, "bodyweight", "mobility", ["upper"], ["elbows"], ["arms"]),
  move("Scapular Squeezes", 25, "bodyweight", "activation", ["upper", "full"], ["shoulder_blades", "upper_back"], ["back"]),
  move("Thoracic Rotations", 30, "mat", "mobility", ["upper", "full", "core", "mobility"], ["upper_back", "rotation"], ["back", "abdominals"]),
  move("Open Books", 30, "mat", "mobility", ["upper", "full", "mobility"], ["upper_back", "shoulders"], ["back"]),
  move("Cat-Cow", 30, "mat", "mobility", ["upper", "full", "core", "mobility"], ["upper_back", "lower_back"], ["back"]),
  move("Thread the Needle", 30, "mat", "mobility", ["upper", "mobility"], ["upper_back", "shoulders"], ["back", "shoulders"]),
  move("Wall Angels", 30, "bodyweight", "mobility", ["upper", "full"], ["shoulders", "shoulder_blades", "upper_back"], ["shoulders", "back"]),
  move("Cross-Body Shoulder Stretch", 20, "bodyweight", "mobility", ["upper", "mobility"], ["shoulders"], ["shoulders"]),
  move("Scapular Push-Up", 30, "mat", "activation", ["upper", "full"], ["shoulder_blades", "wrists"], ["back", "chest"]),
  move("Prone Y Raise", 30, "mat", "activation", ["upper", "full"], ["shoulder_blades", "upper_back"], ["back", "shoulders"]),
  move("Push-Up Plus", 30, "mat", "activation", ["upper", "full"], ["shoulder_blades", "wrists", "elbows"], ["chest", "shoulders"]),
  move("Band Pull-Aparts", 30, "band", "activation", ["upper", "full"], ["shoulder_blades", "upper_back"], ["shoulders", "back"]),
  move("Band Dislocates", 30, "band", "mobility", ["upper", "full", "mobility"], ["shoulders"], ["shoulders"]),
  move("Band Face Pull", 30, "band", "activation", ["upper", "full"], ["shoulder_blades", "upper_back"], ["shoulders", "back"]),
  move("Band External Rotation", 30, "band", "activation", ["upper"], ["shoulders", "elbows"], ["shoulders"]),
  move("Band Pass-Through", 30, "band", "mobility", ["upper", "mobility"], ["shoulders", "wrists"], ["shoulders"]),
  move("Band Lat Stretch", 30, "band", "mobility", ["upper", "mobility"], ["upper_back", "shoulders"], ["back"]),

  // Lower
  move("Hip Circles", 30, "bodyweight", "mobility", ["lower", "full", "core", "mobility"], ["hips"], ["glutes", "hip_flexors"]),
  move("Leg Swings", 30, "bodyweight", "mobility", ["lower", "full", "mobility"], ["hips", "hamstrings"], ["hamstrings", "hip_flexors"]),
  move("World's Greatest Stretch", 40, "mat", "mobility", ["lower", "full", "mobility"], ["hips", "hamstrings", "upper_back"], ["hip_flexors", "hamstrings", "back"]),
  move("Ankle Circles", 20, "bodyweight", "mobility", ["lower", "mobility"], ["ankles"], ["calves"]),
  move("Ankle Rocks", 25, "bodyweight", "mobility", ["lower", "full", "mobility"], ["ankles", "knees"], ["calves"]),
  move("Knee Hugs", 25, "bodyweight", "mobility", ["lower", "full", "mobility"], ["hips", "knees"], ["glutes", "hip_flexors"]),
  move("Hip Flexor Stretch", 30, "mat", "mobility", ["lower", "full", "mobility"], ["hips"], ["hip_flexors"]),
  move("Standing Quad Stretch", 25, "bodyweight", "mobility", ["lower"], ["quads", "knees"], ["quadriceps"]),
  move("Calf Stretch", 25, "bodyweight", "mobility", ["lower", "mobility"], ["ankles"], ["calves"]),
  move("Deep Squat Hold", 30, "bodyweight", "mobility", ["lower", "full", "mobility"], ["hips", "knees", "ankles"], ["quadriceps", "glutes"]),
  move("Lateral Lunge", 30, "bodyweight", "activation", ["lower", "full"], ["hips", "glutes", "quads"], ["glutes", "adductors"]),
  move("Cossack Squat", 30, "bodyweight", "mobility", ["lower", "mobility"], ["hips", "knees"], ["adductors", "glutes"]),
  move("Fire Hydrant", 30, "mat", "activation", ["lower", "full", "core"], ["hips", "glutes"], ["glutes"]),
  move("Bodyweight Good Morning", 30, "bodyweight", "activation", ["lower", "full"], ["hamstrings", "hips"], ["hamstrings", "glutes"]),
  move("Calf Raise", 30, "bodyweight", "activation", ["lower", "full"], ["ankles"], ["calves"]),
  move("90/90 Hip Switch", 30, "mat", "mobility", ["lower", "full", "mobility"], ["hips"], ["glutes", "hip_flexors"]),
  move("Hamstring Sweep", 25, "bodyweight", "mobility", ["lower", "full"], ["hamstrings", "hips"], ["hamstrings"]),
  move("Bodyweight Squat", 30, "bodyweight", "activation", ["lower", "full"], ["quads", "glutes", "knees"], ["quadriceps", "glutes"]),
  move("Reverse Lunge Pulse", 30, "bodyweight", "activation", ["lower", "full"], ["quads", "glutes", "hips"], ["quadriceps", "glutes"]),
  move("Glute Bridge", 30, "mat", "activation", ["lower", "full", "core"], ["glutes", "hips", "pelvis"], ["glutes", "hamstrings"]),
  move("Single-Leg Glute Bridge", 30, "mat", "activation", ["lower"], ["glutes", "hamstrings"], ["glutes"]),
  move("Inchworms", 30, "mat", "mobility", ["lower", "full", "mobility"], ["hamstrings", "shoulders"], ["hamstrings", "shoulders", "abdominals"]),
  move("Figure-4 Stretch", 30, "mat", "mobility", ["lower", "mobility"], ["hips", "glutes"], ["glutes"]),
  move("Band Lateral Walk", 30, "band", "activation", ["lower", "full"], ["hips", "glutes", "knees"], ["glutes"]),
  move("Band Monster Walk", 30, "band", "activation", ["lower", "full"], ["hips", "glutes"], ["glutes"]),
  move("Band Glute Bridge", 30, "band", "activation", ["lower", "full", "core"], ["glutes", "hips"], ["glutes"]),
  move("Band Squat", 30, "band", "activation", ["lower", "full"], ["quads", "glutes", "knees"], ["quadriceps", "glutes"]),
  move("Band Ankle Dorsiflexion", 25, "band", "mobility", ["lower", "mobility"], ["ankles"], ["calves"]),
  move("Jump Rope Easy Bounce", 40, "rope", "pulse", ["upper", "lower", "full", "core", "mobility"], ["ankles"], ["calves"]),

  // Core
  move("Dead Bug", 30, "mat", "activation", ["core", "full"], ["trunk_bracing", "trunk"], ["abdominals"]),
  move("Bird Dog", 30, "mat", "activation", ["core", "full"], ["trunk_bracing", "lower_back", "hips"], ["abdominals", "back", "glutes"]),
  move("Hollow Body Hold", 25, "mat", "activation", ["core"], ["trunk_bracing"], ["abdominals"]),
  move("Side Plank", 30, "mat", "activation", ["core"], ["side_bending", "trunk_bracing"], ["abdominals"]),
  move("Bear Plank", 25, "mat", "activation", ["core", "full"], ["trunk_bracing", "shoulders"], ["abdominals", "shoulders"]),
  move("Pelvic Tilt", 25, "mat", "mobility", ["core"], ["pelvis", "lower_back"], ["abdominals"]),
  move("Standing Side Bend", 25, "bodyweight", "mobility", ["core", "mobility"], ["side_bending", "trunk"], ["abdominals"]),
  move("Standing Trunk Rotation", 25, "bodyweight", "mobility", ["core", "upper", "mobility"], ["rotation", "trunk"], ["abdominals"]),
  move("Superman", 25, "mat", "activation", ["core"], ["lower_back", "glutes"], ["back", "glutes"]),
  move("Plank Shoulder Tap", 30, "mat", "activation", ["core", "upper"], ["trunk_bracing", "shoulders", "wrists"], ["abdominals", "shoulders"]),
  move("Bicycle Crunch", 30, "mat", "activation", ["core"], ["rotation", "trunk"], ["abdominals"]),
  move("Glute Bridge March", 30, "mat", "activation", ["core", "lower"], ["pelvis", "hips", "glutes"], ["glutes", "abdominals"]),
  move("Side-Lying Windmill", 30, "mat", "mobility", ["core", "mobility"], ["rotation", "upper_back"], ["abdominals", "back"]),
  move("Dead Bug Heel Tap", 30, "mat", "activation", ["core"], ["trunk_bracing", "pelvis"], ["abdominals"]),
  move("Band Pallof Press", 30, "band", "activation", ["core", "full"], ["trunk_bracing", "rotation"], ["abdominals"]),
  move("Band Woodchop", 30, "band", "activation", ["core", "full"], ["rotation", "trunk"], ["abdominals"]),
  move("Band Side Bend", 25, "band", "activation", ["core"], ["side_bending"], ["abdominals"]),
  move("Band Dead Bug", 30, "band", "activation", ["core"], ["trunk_bracing"], ["abdominals"]),
  move("Mountain Climbers", 30, "mat", "pulse", ["core", "full"], ["trunk_bracing", "hips"], ["abdominals", "hip_flexors"]),
  move("Knee to Elbow", 30, "bodyweight", "activation", ["core"], ["rotation", "side_bending"], ["abdominals"]),
  move("Dead Bug Cross", 30, "mat", "activation", ["core"], ["trunk_bracing", "rotation"], ["abdominals"]),
  move("Side Plank Reach", 30, "mat", "activation", ["core"], ["side_bending", "trunk_bracing"], ["abdominals"]),
  move("Hollow Rock", 25, "mat", "activation", ["core"], ["trunk_bracing", "pelvis"], ["abdominals"]),
  move("Dead Bug March", 30, "mat", "activation", ["core"], ["trunk_bracing", "hips"], ["abdominals", "hip_flexors"]),
  move("Reverse Crunch", 30, "mat", "activation", ["core"], ["pelvis", "trunk_bracing"], ["abdominals"]),
  move("Heel Taps", 30, "mat", "activation", ["core"], ["side_bending", "trunk"], ["abdominals"]),
  move("Side-Lying Leg Raise", 25, "mat", "activation", ["core", "lower"], ["hips", "side_bending"], ["glutes", "abdominals"]),
  move("Quadruped Rock Back", 25, "mat", "mobility", ["core", "mobility"], ["hips", "lower_back"], ["hip_flexors", "back"]),
  move("Seated Spinal Twist", 25, "bodyweight", "mobility", ["core", "mobility"], ["rotation", "trunk"], ["abdominals", "back"]),
  move("Standing March Brace", 30, "bodyweight", "pulse", ["core"], ["trunk_bracing", "hips"], ["abdominals", "hip_flexors"]),
  move("Pelvic Clock", 25, "mat", "mobility", ["core"], ["pelvis", "lower_back"], ["abdominals"]),
  move("Kneeling Side Reach", 25, "mat", "mobility", ["core"], ["side_bending", "trunk"], ["abdominals"]),
  move("Supine Knee Circles", 25, "mat", "mobility", ["core"], ["hips", "lower_back"], ["hip_flexors"]),
  move("Bird Dog Hold", 25, "mat", "activation", ["core", "full"], ["trunk_bracing", "lower_back"], ["abdominals", "back"]),
  move("Dead Bug Press", 30, "mat", "activation", ["core"], ["trunk_bracing", "rotation"], ["abdominals"]),
  move("Copenhagen Prep", 25, "mat", "activation", ["core"], ["side_bending", "hips"], ["adductors", "abdominals"]),

  // Mobility extras
  move("Scorpion Stretch", 30, "mat", "mobility", ["mobility", "full"], ["hips", "upper_back"], ["hip_flexors", "back"]),
  move("Child's Pose", 30, "mat", "mobility", ["mobility", "full"], ["hips", "upper_back", "ankles"], ["back"]),
  move("Downward Dog", 30, "mat", "mobility", ["mobility", "upper", "full"], ["shoulders", "hamstrings", "ankles", "wrists"], ["shoulders", "hamstrings"]),
  move("Neck Side Stretch", 20, "bodyweight", "mobility", ["mobility", "upper"], ["neck"], ["neck"]),
  move("Wrist Rocks", 20, "mat", "mobility", ["mobility", "upper"], ["wrists"], ["forearms"]),
  move("Hip Airplane Prep", 30, "bodyweight", "mobility", ["mobility", "lower"], ["hips", "ankles"], ["glutes"]),
  move("Ankle Alphabet", 20, "bodyweight", "mobility", ["mobility", "lower"], ["ankles"], ["calves"]),
  move("Shoulder CARs", 30, "bodyweight", "mobility", ["mobility", "upper"], ["shoulders"], ["shoulders"]),
  move("Cat Stretch Reach", 25, "mat", "mobility", ["mobility", "core"], ["upper_back", "trunk"], ["back"]),
  move("Lunge with Rotation", 30, "bodyweight", "mobility", ["mobility", "full", "lower"], ["hips", "upper_back", "rotation"], ["hip_flexors", "back"]),
];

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
