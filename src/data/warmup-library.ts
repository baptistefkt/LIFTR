export type WarmupEquipment = "bodyweight" | "mat" | "rope" | "band";

export type WarmupExercise = {
  name: string;
  defaultDurationSec: number;
  restSec: number;
  equipment: WarmupEquipment;
  muscleGroups: string[];
};

export type WarmupPresetId = "upper" | "lower" | "full";

export type WarmupPresetStep = {
  name: string;
  targetDurationSec: number;
};

export type WarmupPreset = {
  id: WarmupPresetId;
  /** Ordered steps; duration may override catalog default. */
  steps: readonly WarmupPresetStep[];
};

/** Rest between warmup moves (seconds). */
export const WARMUP_REST_SEC = 5;

/** Transition after the last warmup move before the first main exercise. */
export const WARMUP_TO_MAIN_REST_SEC = 30;

export const WARMUP_EXERCISES: WarmupExercise[] = [
  {
    name: "Arm Circles",
    defaultDurationSec: 20,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["shoulders"],
  },
  {
    name: "Shoulder Rolls",
    defaultDurationSec: 20,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["shoulders"],
  },
  {
    name: "Hip Circles",
    defaultDurationSec: 20,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["glutes", "hip_flexors"],
  },
  {
    name: "Leg Swings",
    defaultDurationSec: 20,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["hamstrings", "hip_flexors"],
  },
  {
    name: "Thoracic Rotations",
    defaultDurationSec: 20,
    restSec: WARMUP_REST_SEC,
    equipment: "mat",
    muscleGroups: ["back", "abdominals"],
  },
  {
    name: "World's Greatest Stretch",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "mat",
    muscleGroups: ["hip_flexors", "hamstrings", "back"],
  },
  {
    name: "Cat-Cow",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "mat",
    muscleGroups: ["back"],
  },
  {
    name: "Glute Bridge",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "mat",
    muscleGroups: ["glutes", "hamstrings"],
  },
  {
    name: "Dead Bug",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "mat",
    muscleGroups: ["abdominals"],
  },
  {
    name: "Bodyweight Squat",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["quadriceps", "glutes"],
  },
  {
    name: "Reverse Lunge Pulse",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["quadriceps", "glutes"],
  },
  {
    name: "Inchworms",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "mat",
    muscleGroups: ["hamstrings", "shoulders", "abdominals"],
  },
  {
    name: "High Knees",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["quadriceps", "hip_flexors"],
  },
  {
    name: "Butt Kicks",
    defaultDurationSec: 30,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["hamstrings"],
  },
  {
    name: "Jumping Jacks",
    defaultDurationSec: 45,
    restSec: WARMUP_REST_SEC,
    equipment: "bodyweight",
    muscleGroups: ["full_body"],
  },
  {
    name: "Jump Rope",
    defaultDurationSec: 45,
    restSec: WARMUP_REST_SEC,
    equipment: "rope",
    muscleGroups: ["calves", "full_body"],
  },
  {
    name: "Band Pull-Aparts",
    defaultDurationSec: 20,
    restSec: WARMUP_REST_SEC,
    equipment: "band",
    muscleGroups: ["shoulders", "back"],
  },
];

const BY_NAME = new Map(
  WARMUP_EXERCISES.map((item) => [item.name.toLowerCase(), item]),
);

export function getWarmupExercise(name: string): WarmupExercise | undefined {
  return BY_NAME.get(name.toLowerCase());
}

export const WARMUP_PRESETS: readonly WarmupPreset[] = [
  {
    id: "upper",
    steps: [
      { name: "Jumping Jacks", targetDurationSec: 45 },
      { name: "Arm Circles", targetDurationSec: 30 },
      { name: "Shoulder Rolls", targetDurationSec: 30 },
      { name: "Thoracic Rotations", targetDurationSec: 30 },
      { name: "Cat-Cow", targetDurationSec: 45 },
      { name: "World's Greatest Stretch", targetDurationSec: 45 },
      { name: "Dead Bug", targetDurationSec: 30 },
      { name: "Inchworms", targetDurationSec: 30 },
    ],
  },
  {
    id: "lower",
    steps: [
      { name: "Jumping Jacks", targetDurationSec: 45 },
      { name: "Hip Circles", targetDurationSec: 30 },
      { name: "Leg Swings", targetDurationSec: 30 },
      { name: "Bodyweight Squat", targetDurationSec: 45 },
      { name: "Reverse Lunge Pulse", targetDurationSec: 45 },
      { name: "Glute Bridge", targetDurationSec: 45 },
      { name: "World's Greatest Stretch", targetDurationSec: 45 },
      { name: "Inchworms", targetDurationSec: 30 },
    ],
  },
  {
    id: "full",
    steps: [
      { name: "Jumping Jacks", targetDurationSec: 45 },
      { name: "Arm Circles", targetDurationSec: 30 },
      { name: "Hip Circles", targetDurationSec: 30 },
      { name: "Leg Swings", targetDurationSec: 30 },
      { name: "Thoracic Rotations", targetDurationSec: 30 },
      { name: "Bodyweight Squat", targetDurationSec: 45 },
      { name: "Cat-Cow", targetDurationSec: 30 },
      { name: "World's Greatest Stretch", targetDurationSec: 45 },
      { name: "Glute Bridge", targetDurationSec: 30 },
      { name: "Inchworms", targetDurationSec: 30 },
    ],
  },
] as const;

export function getWarmupPreset(id: WarmupPresetId): WarmupPreset | undefined {
  return WARMUP_PRESETS.find((preset) => preset.id === id);
}

/** Total seconds for a preset: work + inter-move rest (no trailing rest). */
export function estimateWarmupPresetDurationSec(preset: WarmupPreset): number {
  if (preset.steps.length === 0) return 0;
  let work = 0;
  for (const step of preset.steps) {
    work += step.targetDurationSec;
  }
  const rest = Math.max(0, preset.steps.length - 1) * WARMUP_REST_SEC;
  return work + rest;
}
