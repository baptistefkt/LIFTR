import { warmupSwitchesSides } from "@/data/warmup-library";
import { librarySlug } from "@/i18n/slug";
import { t } from "@/i18n/instance";
import {
  PROGRESSION_REASON_CODES,
  type ProgressionReasonCode,
} from "@/domain/progression/decide";

export type { ProgressionReasonCode };

/** One-line how-to for a generated warm-up move. */
export function warmupCue(name: string): string | null {
  const value = t(`warmupCues.${librarySlug(name)}`, {
    defaultValue: "",
  }).trim();
  if (!value || value.startsWith("[missing")) return null;
  return warmupSwitchesSides(name)
    ? `${value} ${t("session.switchSides")}`
    : value;
}

/**
 * Localized display name for a library exercise.
 * Custom / unknown names pass through when no catalog entry exists.
 * Pass `origin: "custom"` to skip lookup.
 *
 * Uses `defaultValue` — i18n-js otherwise returns
 * `[missing "fr.library.exercises…" translation]`, which showed up on
 * Progress strength chips for unmatched names.
 */
export function exerciseDisplayName(
  name: string,
  origin?: "library" | "custom" | string | null,
): string {
  if (origin === "custom") return name;
  return t(`library.exercises.${librarySlug(name)}`, { defaultValue: name });
}

export type ExerciseGuide = {
  description: string;
  execution: string;
};

/**
 * Localized description and execution cues for a library exercise.
 * Missing copy (and custom exercises) returns null so the detail sheet can hide it.
 */
export function exerciseGuide(
  name: string,
  origin?: "library" | "custom" | string | null,
): ExerciseGuide | null {
  if (!name || origin === "custom") return null;
  const slug = librarySlug(name);
  const description = guideField(slug, "description");
  const execution = guideField(slug, "execution");
  if (!description && !execution) return null;
  return { description, execution };
}

function guideField(slug: string, field: "description" | "execution"): string {
  const value = t(`library.exerciseGuides.${slug}.${field}`, {
    defaultValue: "",
  }).trim();
  if (!value || value.startsWith("[missing")) return "";
  return value;
}

export function muscleDisplayName(muscle: string): string {
  return t(`library.muscle.${librarySlug(muscle)}`, {
    defaultValue: muscle,
  });
}

export function equipmentDisplayName(equipment: string): string {
  return t(`library.equipment.${librarySlug(equipment)}`, {
    defaultValue: equipment,
  });
}

export function tagDisplayName(tag: string): string {
  return t(`library.tags.${librarySlug(tag)}`, {
    defaultValue: tag,
  });
}

const LEGACY_REASON_TO_CODE: Record<string, ProgressionReasonCode> = {
  "Hit targets on recent sessions — gradual load increase.": "load_increase",
  "Hit rep targets consistently — add one rep.": "add_rep",
  "Exceeded duration targets repeatedly — add 5 seconds.": "add_duration",
  "Missed reps — consider a slight load reduction.": "load_reduction",
};

export function isProgressionReasonCode(
  value: string,
): value is ProgressionReasonCode {
  return (PROGRESSION_REASON_CODES as readonly string[]).includes(value);
}

export function progressionReasonCode(
  reason: string | null | undefined,
): ProgressionReasonCode | null {
  if (!reason) return null;
  if (isProgressionReasonCode(reason)) return reason;
  return LEGACY_REASON_TO_CODE[reason] ?? null;
}

export function progressionReasonText(
  reason: string | null | undefined,
): string {
  const code = progressionReasonCode(reason);
  if (code) return t(`progression.reasons.${code}`);
  return reason ?? "";
}
