import { t } from "@/i18n";
import type { AvailableEquipment } from "@/domain/equipment";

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
}[] = TRAINING_LEVELS.map((value) => ({ value }));

export const TRAINING_GOAL_OPTIONS: {
  value: TrainingGoal;
}[] = TRAINING_GOALS.map((value) => ({ value }));

export const ONBOARDING_STEPS = [
  "welcome",
  "experience",
  "goals",
  "availability",
  "equipment",
  "limitations",
  "measurements",
] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const TRAINING_PROFILE_SECTIONS = [
  "experience",
  "goals",
  "availability",
  "equipment",
  "limitations",
  "measurements",
] as const;

export type TrainingProfileSection = (typeof TRAINING_PROFILE_SECTIONS)[number];

export function trainingProfileSectionTitle(
  section: TrainingProfileSection,
): string {
  return t(`trainingProfile.${section}`);
}

export function parseTrainingProfileSection(
  value: string | string[] | undefined,
): TrainingProfileSection | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (
    raw === "experience" ||
    raw === "goals" ||
    raw === "availability" ||
    raw === "equipment" ||
    raw === "limitations" ||
    raw === "measurements"
  ) {
    return raw;
  }
  return null;
}

export function goalLabel(goal: TrainingGoal): string {
  return t(`athleteProfile.goal.${goal}`);
}

export function levelLabel(level: TrainingLevel): string {
  return t(`athleteProfile.level.${level}`);
}

export function levelDescription(level: TrainingLevel): string {
  return t(`athleteProfile.level.${level}Desc`);
}

/** Soft caution for progression when the athlete recorded free-text limitations. */
export function hasLimitationsText(
  limitations: string | null | undefined,
): boolean {
  return typeof limitations === "string" && limitations.trim().length > 0;
}

/** True when at least one athletic field has been saved (wizard no longer needed). */
export function hasTrainingProfileData(profile: {
  level: TrainingLevel | null;
  primaryGoal: TrainingGoal | null;
  secondaryGoals: TrainingGoal[];
  customGoal: string | null;
  availableWeekdays: number[];
  sessionsPerWeek: number | null;
  availableEquipment?: AvailableEquipment[];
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
    (profile.availableEquipment != null &&
      profile.availableEquipment.length > 0) ||
    (profile.limitations != null && profile.limitations.length > 0) ||
    profile.birthYear != null ||
    profile.weightKg != null ||
    profile.heightCm != null
  );
}
