import {
  defaultCustomTags,
  deriveExerciseTags,
  type ExerciseTag,
} from "@/data/exercise-tags";
import {
  WARMUP_MOVES,
  type WarmupEquipment,
  type WarmupProfile,
} from "@/data/warmup-moves";
import { librarySlug } from "@/i18n/slug";

export type { ExerciseTag, WarmupProfile };

export type LibraryExercise = {
  name: string;
  trackingMode: "reps" | "duration";
  muscleGroups: string[];
  /** Primary implement (dumbbell, barbell, …). */
  equipment: string;
  /**
   * Extra gear needed beyond `equipment` (e.g. bench for presses/flies).
   * Soft-ranked the same way: all items must be in the athlete's available list.
   */
  requiredEquipment?: readonly string[];
  tags: ExerciseTag[];
  /** Present when the warm-up generator may pick this move. */
  warmupProfile?: WarmupProfile;
};

const LIBRARY_BY_NAME = new Map<string, LibraryExercise>();

/** Stable catalog id so history resolves on every device. */
export function exerciseCatalogId(name: string): string {
  return `ex_${librarySlug(name)}`;
}

/** Upgrade a pre-merge warm-up id still stored in the cloud. */
export function normalizeCatalogExerciseId(id: string): string {
  return id.replace(/^ex_warmup_/, "ex_");
}

/** Extra equipment required by a curated library exercise (empty for custom/unknown). */
export function libraryRequiredEquipment(name: string): readonly string[] {
  return LIBRARY_BY_NAME.get(name.toLowerCase())?.requiredEquipment ?? [];
}

/** Catalog entry for a curated name, if it exists. */
export function getLibraryExercise(name: string): LibraryExercise | undefined {
  return LIBRARY_BY_NAME.get(name.toLowerCase());
}

/** Browse tags for a catalog or custom exercise. */
export function exerciseTags(
  name: string,
  origin?: string | null,
): ExerciseTag[] {
  if (origin === "custom") return defaultCustomTags();
  return getLibraryExercise(name)?.tags ?? defaultCustomTags();
}

function catalogEquipment(equipment: WarmupEquipment | string): string {
  // Picker taxonomy has no mat/rope/band yet; generator still gates those.
  if (equipment === "mat" || equipment === "rope" || equipment === "band") {
    return "bodyweight";
  }
  return equipment;
}

function warmupProfileFromMove(
  move: (typeof WARMUP_MOVES)[number],
): WarmupProfile {
  return {
    defaultDurationSec: move.defaultDurationSec,
    restSec: move.restSec,
    equipment: move.equipment,
    muscleGroups: move.muscleGroups,
    types: move.types,
    areas: move.areas,
    phase: move.phase,
  };
}

type StrengthDraft = Omit<LibraryExercise, "tags" | "warmupProfile">;

/** Curated ~100 exercises aligned with VisualBody workout library. */
const STRENGTH_EXERCISES: StrengthDraft[] = [
  {
    name: "Barbell Back Squat",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "hamstrings"],
    equipment: "barbell",
  },
  {
    name: "Barbell Front Squat",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "abdominals"],
    equipment: "barbell",
  },
  {
    name: "Goblet Squat",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "abdominals"],
    equipment: "dumbbell",
  },
  {
    name: "Dumbbell Squat",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "hamstrings"],
    equipment: "dumbbell",
  },
  {
    name: "Leg Press",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes"],
    equipment: "machine",
  },
  {
    name: "Bulgarian Split Squat",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "hamstrings"],
    equipment: "dumbbell",
  },
  {
    name: "Walking Lunges",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "hamstrings"],
    equipment: "dumbbell",
  },
  {
    name: "Leg Extension",
    trackingMode: "reps",
    muscleGroups: ["quadriceps"],
    equipment: "machine",
  },
  {
    name: "Conventional Deadlift",
    trackingMode: "reps",
    muscleGroups: ["glutes", "hamstrings", "lower back", "traps", "quadriceps"],
    equipment: "barbell",
  },
  {
    name: "Romanian Deadlift (RDL)",
    trackingMode: "reps",
    muscleGroups: ["hamstrings", "glutes", "lower back"],
    equipment: "barbell",
  },
  {
    name: "Lying Leg Curl",
    trackingMode: "reps",
    muscleGroups: ["hamstrings"],
    equipment: "machine",
  },
  {
    name: "Seated Leg Curl",
    trackingMode: "reps",
    muscleGroups: ["hamstrings"],
    equipment: "machine",
  },
  {
    name: "Barbell Hip Thrust",
    trackingMode: "reps",
    muscleGroups: ["glutes", "hamstrings"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Glute Bridge",
    trackingMode: "reps",
    muscleGroups: ["glutes"],
    equipment: "bodyweight",
  },
  {
    name: "Standing Calf Raise",
    trackingMode: "reps",
    muscleGroups: ["calves"],
    equipment: "machine",
  },
  {
    name: "Seated Calf Raise",
    trackingMode: "reps",
    muscleGroups: ["calves"],
    equipment: "machine",
  },
  {
    name: "Barbell Bench Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "shoulders", "triceps"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Dumbbell Bench Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "shoulders", "triceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Incline Barbell Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "shoulders", "triceps"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Incline Dumbbell Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "shoulders", "triceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Push-Up",
    trackingMode: "reps",
    muscleGroups: ["chest", "shoulders", "triceps"],
    equipment: "bodyweight",
  },
  {
    name: "Chest Dip",
    trackingMode: "reps",
    muscleGroups: ["chest", "triceps", "shoulders"],
    equipment: "bodyweight",
  },
  {
    name: "Cable Crossover",
    trackingMode: "reps",
    muscleGroups: ["chest"],
    equipment: "cable",
  },
  {
    name: "Pec Deck Fly (Machine)",
    trackingMode: "reps",
    muscleGroups: ["chest"],
    equipment: "machine",
  },
  {
    name: "Pull-Up",
    trackingMode: "reps",
    muscleGroups: ["lats", "biceps", "middle back"],
    equipment: "bodyweight",
  },
  {
    name: "Chin-Up",
    trackingMode: "reps",
    muscleGroups: ["lats", "biceps"],
    equipment: "bodyweight",
  },
  {
    name: "Lat Pulldown",
    trackingMode: "reps",
    muscleGroups: ["lats", "biceps"],
    equipment: "cable",
  },
  {
    name: "Barbell Bent-Over Row",
    trackingMode: "reps",
    muscleGroups: ["middle back", "lats", "biceps"],
    equipment: "barbell",
  },
  {
    name: "Single-Arm Dumbbell Row",
    trackingMode: "reps",
    muscleGroups: ["lats", "middle back", "biceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Seated Cable Row",
    trackingMode: "reps",
    muscleGroups: ["middle back", "lats", "biceps"],
    equipment: "cable",
  },
  {
    name: "T-Bar Row",
    trackingMode: "reps",
    muscleGroups: ["middle back", "lats", "biceps"],
    equipment: "other",
  },
  {
    name: "Straight-Arm Cable Pulldown",
    trackingMode: "reps",
    muscleGroups: ["lats"],
    equipment: "cable",
  },
  {
    name: "Overhead Press (OHP)",
    trackingMode: "reps",
    muscleGroups: ["shoulders", "triceps"],
    equipment: "barbell",
  },
  {
    name: "Seated DB Shoulder Press",
    trackingMode: "reps",
    muscleGroups: ["shoulders", "triceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Dumbbell Lateral Raise",
    trackingMode: "reps",
    muscleGroups: ["shoulders"],
    equipment: "dumbbell",
  },
  {
    name: "Cable Lateral Raise",
    trackingMode: "reps",
    muscleGroups: ["shoulders"],
    equipment: "cable",
  },
  {
    name: "Face Pull",
    trackingMode: "reps",
    muscleGroups: ["shoulders", "middle back"],
    equipment: "cable",
  },
  {
    name: "Reverse Pec Deck Fly",
    trackingMode: "reps",
    muscleGroups: ["shoulders"],
    equipment: "machine",
  },
  {
    name: "Barbell Bicep Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "barbell",
  },
  {
    name: "DB Alternate Bicep Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "dumbbell",
  },
  {
    name: "Dumbbell Hammer Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps", "forearms"],
    equipment: "dumbbell",
  },
  {
    name: "EZ-Bar Preacher Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "ez bar",
  },
  {
    name: "Tricep Cable Pushdown",
    trackingMode: "reps",
    muscleGroups: ["triceps"],
    equipment: "cable",
  },
  {
    name: "Overhead Tricep Extension",
    trackingMode: "reps",
    muscleGroups: ["triceps"],
    equipment: "cable",
  },
  {
    name: "Skull Crushers",
    trackingMode: "reps",
    muscleGroups: ["triceps"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Dumbbell Skull Crushers",
    trackingMode: "reps",
    muscleGroups: ["triceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Plank",
    trackingMode: "duration",
    muscleGroups: ["abdominals"],
    equipment: "bodyweight",
  },
  {
    name: "Hanging Leg Raise",
    trackingMode: "reps",
    muscleGroups: ["abdominals"],
    equipment: "bodyweight",
  },
  {
    name: "Cable Crunch",
    trackingMode: "reps",
    muscleGroups: ["abdominals"],
    equipment: "cable",
  },
  {
    name: "Russian Twist",
    trackingMode: "reps",
    muscleGroups: ["abdominals"],
    equipment: "bodyweight",
  },
  {
    name: "Ab Wheel Rollout",
    trackingMode: "reps",
    muscleGroups: ["abdominals", "shoulders"],
    equipment: "other",
  },
  {
    name: "Bicycle Crunch",
    trackingMode: "reps",
    muscleGroups: ["abdominals"],
    equipment: "bodyweight",
  },
  {
    name: "Machine Hack Squat",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes"],
    equipment: "machine",
  },
  {
    name: "Trap Bar Deadlift",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "hamstrings", "traps"],
    equipment: "barbell",
  },
  {
    name: "Sumo Deadlift",
    trackingMode: "reps",
    muscleGroups: ["glutes", "hamstrings", "quadriceps", "lower back"],
    equipment: "barbell",
  },
  {
    name: "Reverse Lunge",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes", "hamstrings"],
    equipment: "dumbbell",
  },
  {
    name: "Dumbbell Step-Up",
    trackingMode: "reps",
    muscleGroups: ["quadriceps", "glutes"],
    equipment: "dumbbell",
  },
  {
    name: "Good Morning",
    trackingMode: "reps",
    muscleGroups: ["hamstrings", "lower back", "glutes"],
    equipment: "barbell",
  },
  {
    name: "Hip Abductor Machine",
    trackingMode: "reps",
    muscleGroups: ["glutes", "abductors"],
    equipment: "machine",
  },
  {
    name: "Hip Adductor Machine",
    trackingMode: "reps",
    muscleGroups: ["adductors"],
    equipment: "machine",
  },
  {
    name: "Cable Pull-Through",
    trackingMode: "reps",
    muscleGroups: ["glutes", "hamstrings"],
    equipment: "cable",
  },
  {
    name: "Tibialis Raise",
    trackingMode: "reps",
    muscleGroups: ["calves"],
    equipment: "bodyweight",
  },
  {
    name: "Decline Barbell Bench Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "triceps", "shoulders"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Dumbbell Chest Fly",
    trackingMode: "reps",
    muscleGroups: ["chest"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Machine Chest Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "shoulders", "triceps"],
    equipment: "machine",
  },
  {
    name: "Floor Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "triceps"],
    equipment: "barbell",
  },
  {
    name: "Spoto Press",
    trackingMode: "reps",
    muscleGroups: ["chest", "triceps"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Pendlay Row",
    trackingMode: "reps",
    muscleGroups: ["lats", "middle back", "biceps"],
    equipment: "barbell",
  },
  {
    name: "Chest-Supported DB Row",
    trackingMode: "reps",
    muscleGroups: ["middle back", "lats", "biceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "V-Bar Pulldown",
    trackingMode: "reps",
    muscleGroups: ["lats", "biceps"],
    equipment: "cable",
  },
  {
    name: "Dumbbell Pullover",
    trackingMode: "reps",
    muscleGroups: ["lats", "chest"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Meadows Row",
    trackingMode: "reps",
    muscleGroups: ["lats", "middle back"],
    equipment: "barbell",
  },
  {
    name: "Barbell Shrug",
    trackingMode: "reps",
    muscleGroups: ["traps"],
    equipment: "barbell",
  },
  {
    name: "Arnold Press",
    trackingMode: "reps",
    muscleGroups: ["shoulders", "triceps"],
    equipment: "dumbbell",
  },
  {
    name: "Push Press",
    trackingMode: "reps",
    muscleGroups: ["shoulders", "triceps", "quadriceps"],
    equipment: "barbell",
  },
  {
    name: "Dumbbell Front Raise",
    trackingMode: "reps",
    muscleGroups: ["shoulders"],
    equipment: "dumbbell",
  },
  {
    name: "Barbell Upright Row",
    trackingMode: "reps",
    muscleGroups: ["shoulders", "traps"],
    equipment: "barbell",
  },
  {
    name: "Machine Shoulder Press",
    trackingMode: "reps",
    muscleGroups: ["shoulders", "triceps"],
    equipment: "machine",
  },
  {
    name: "Egyptian Cable Lateral Raise",
    trackingMode: "reps",
    muscleGroups: ["shoulders"],
    equipment: "cable",
  },
  {
    name: "Incline DB Bicep Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Concentration Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "dumbbell",
  },
  {
    name: "Cable Bicep Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "cable",
  },
  {
    name: "Reverse Barbell Curl",
    trackingMode: "reps",
    muscleGroups: ["forearms"],
    equipment: "barbell",
  },
  {
    name: "Zottman Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "dumbbell",
  },
  {
    name: "Spider Curl",
    trackingMode: "reps",
    muscleGroups: ["biceps"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Close-Grip Bench Press",
    trackingMode: "reps",
    muscleGroups: ["triceps", "chest"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Dumbbell Tricep Kickback",
    trackingMode: "reps",
    muscleGroups: ["triceps"],
    equipment: "dumbbell",
  },
  {
    name: "JM Press",
    trackingMode: "reps",
    muscleGroups: ["triceps", "chest"],
    equipment: "barbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Cable Rope OH Tricep Ext",
    trackingMode: "reps",
    muscleGroups: ["triceps"],
    equipment: "cable",
  },
  {
    name: "Tate Press",
    trackingMode: "reps",
    muscleGroups: ["triceps"],
    equipment: "dumbbell",
    requiredEquipment: ["bench"],
  },
  {
    name: "Barbell Wrist Curl",
    trackingMode: "reps",
    muscleGroups: ["forearms"],
    equipment: "barbell",
  },
  {
    name: "Barbell Reverse Wrist Curl",
    trackingMode: "reps",
    muscleGroups: ["forearms"],
    equipment: "barbell",
  },
  {
    name: "Farmer’s Walk",
    trackingMode: "duration",
    muscleGroups: ["forearms", "traps", "abdominals"],
    equipment: "other",
  },
  {
    name: "Cable Woodchopper",
    trackingMode: "reps",
    muscleGroups: ["abdominals"],
    equipment: "cable",
  },
  {
    name: "Dead Bug",
    trackingMode: "duration",
    muscleGroups: ["abdominals"],
    equipment: "bodyweight",
  },
  {
    name: "V-Up",
    trackingMode: "reps",
    muscleGroups: ["abdominals"],
    equipment: "bodyweight",
  },
  {
    name: "Dragon Flag",
    trackingMode: "reps",
    muscleGroups: ["abdominals"],
    equipment: "bodyweight",
    requiredEquipment: ["bench"],
  },
  {
    name: "Pallof Press",
    trackingMode: "duration",
    muscleGroups: ["abdominals"],
    equipment: "cable",
  },
  {
    name: "Kettlebell Swing",
    trackingMode: "reps",
    muscleGroups: ["glutes", "hamstrings", "abdominals"],
    equipment: "kettlebell",
  },
  {
    name: "Jefferson Curl",
    trackingMode: "reps",
    muscleGroups: ["lower back", "hamstrings"],
    equipment: "barbell",
  },
  {
    name: "Nordic Hamstring Curl",
    trackingMode: "reps",
    muscleGroups: ["hamstrings", "glutes"],
    equipment: "bodyweight",
  },
  {
    name: "Reverse Hyperextension",
    trackingMode: "reps",
    muscleGroups: ["glutes", "lower back"],
    equipment: "machine",
  },
];

const WARMUP_BY_NAME = new Map(
  WARMUP_MOVES.map((item) => [item.name.toLowerCase(), item]),
);

function withCatalogMeta(
  draft: StrengthDraft,
  fromStrengthLibrary: boolean,
): LibraryExercise {
  const warmup = WARMUP_BY_NAME.get(draft.name.toLowerCase());
  const warmupProfile = warmup ? warmupProfileFromMove(warmup) : undefined;
  return {
    ...draft,
    warmupProfile,
    tags: deriveExerciseTags({
      name: draft.name,
      muscleGroups: draft.muscleGroups,
      warmupProfile,
      fromStrengthLibrary,
    }),
  };
}

const STRENGTH_NAMES = new Set(
  STRENGTH_EXERCISES.map((item) => item.name.toLowerCase()),
);

/** Unified catalog: strength library plus former warm-up-only moves. */
export const LIBRARY_EXERCISES: LibraryExercise[] = [
  ...STRENGTH_EXERCISES.map((item) => withCatalogMeta(item, true)),
  ...WARMUP_MOVES.filter(
    (item) => !STRENGTH_NAMES.has(item.name.toLowerCase()),
  ).map((item) =>
    withCatalogMeta(
      {
        name: item.name,
        trackingMode: "duration",
        muscleGroups: item.muscleGroups,
        equipment: catalogEquipment(item.equipment),
      },
      false,
    ),
  ),
];

for (const item of LIBRARY_EXERCISES) {
  LIBRARY_BY_NAME.set(item.name.toLowerCase(), item);
}