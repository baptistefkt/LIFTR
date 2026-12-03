import { t } from "@/i18n";
import { librarySlug } from "@/i18n/slug";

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

const REASON_CODES = [
  "load_increase",
  "add_rep",
  "add_duration",
  "load_reduction",
] as const;

export type ProgressionReasonCode = (typeof REASON_CODES)[number];

const LEGACY_REASON_TO_CODE: Record<string, ProgressionReasonCode> = {
  "Hit targets on recent sessions — gradual load increase.": "load_increase",
  "Hit rep targets consistently — add one rep.": "add_rep",
  "Exceeded duration targets repeatedly — add 5 seconds.": "add_duration",
  "Missed reps — consider a slight load reduction.": "load_reduction",
};

export function isProgressionReasonCode(
  value: string,
): value is ProgressionReasonCode {
  return (REASON_CODES as readonly string[]).includes(value);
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
