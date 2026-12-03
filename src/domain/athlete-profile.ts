export const TRAINING_LEVELS = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export type TrainingLevel = (typeof TRAINING_LEVELS)[number];

export const TRAINING_GOALS = [
  "hypertrophy",
  "strength",
  "endurance",
  "fat_loss",
  "general_fitness",
] as const;

export type TrainingGoal = (typeof TRAINING_GOALS)[number];

export const TRAINING_LEVEL_OPTIONS: {
  value: TrainingLevel;
  label: string;
  description: string;
}[] = [
  {
    value: "beginner",
    label: "Beginner",
    description: "New to structured training or returning after a long break",
  },
  {
    value: "intermediate",
    label: "Intermediate",
    description: "Comfortable with the basics and training consistently",
  },
  {
    value: "advanced",
    label: "Advanced",
    description: "Years of progressive training with solid technique",
  },
];

export const TRAINING_GOAL_OPTIONS: {
  value: TrainingGoal;
  label: string;
}[] = [
  { value: "hypertrophy", label: "Hypertrophy" },
  { value: "strength", label: "Strength" },
  { value: "endurance", label: "Muscular endurance" },
  { value: "fat_loss", label: "Fat loss" },
  { value: "general_fitness", label: "General fitness" },
];

export const ONBOARDING_STEPS = [
  "welcome",
  "experience",
  "goals",
  "availability",
  "limitations",
  "measurements",
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const TRAINING_PROFILE_SECTIONS = [
  "experience",
  "goals",
  "availability",
  "limitations",
  "measurements",
] as const;

export type TrainingProfileSection = (typeof TRAINING_PROFILE_SECTIONS)[number];

export const TRAINING_PROFILE_SECTION_TITLES: Record<
  TrainingProfileSection,
  string
> = {
  experience: "Experience",
  goals: "Goals",
  availability: "Availability",
  limitations: "Limitations",
  measurements: "Measurements",
};

export function parseTrainingProfileSection(
  value: string | string[] | undefined,
): TrainingProfileSection | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (
    raw === "experience" ||
    raw === "goals" ||
    raw === "availability" ||
    raw === "limitations" ||
    raw === "measurements"
  ) {
    return raw;
  }
  return null;
}

export function goalLabel(goal: TrainingGoal): string {
  return (
    TRAINING_GOAL_OPTIONS.find((option) => option.value === goal)?.label ??
    goal
  );
}

export function levelLabel(level: TrainingLevel): string {
  return (
    TRAINING_LEVEL_OPTIONS.find((option) => option.value === level)?.label ??
    level
  );
}

/** True when at least one athletic field has been saved (wizard no longer needed). */
export function hasTrainingProfileData(profile: {
  level: TrainingLevel | null;
  primaryGoal: TrainingGoal | null;
  secondaryGoals: TrainingGoal[];
  customGoal: string | null;
  availableWeekdays: number[];
  sessionsPerWeek: number | null;
  limitations: string | null;
  birthYear: number | null;
  weightKg: number | null;
  heightCm: number | null;
} | null | undefined): boolean {
  if (!profile) return false;
  return (
    profile.level != null ||
    profile.primaryGoal != null ||
    profile.secondaryGoals.length > 0 ||
    (profile.customGoal != null && profile.customGoal.length > 0) ||
    profile.availableWeekdays.length > 0 ||
    profile.sessionsPerWeek != null ||
    (profile.limitations != null && profile.limitations.length > 0) ||
    profile.birthYear != null ||
    profile.weightKg != null ||
    profile.heightCm != null
  );
}
