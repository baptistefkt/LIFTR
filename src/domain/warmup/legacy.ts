import {
  LEGACY_WARMUP_PRESET_NAMES,
  getWarmupExercise,
} from "@/data/warmup-library";
import {
  clampWarmupDurationMin,
  type WarmupConfig,
  type WarmupType,
} from "@/domain/warmup/config";
import { estimateWarmupBlockDurationSec } from "@/lib/session-duration";

export type LegacyWarmupMove = {
  exercise_name: string;
  tracking_mode: "reps" | "duration";
  sets: number;
  target_duration_sec: number | null;
  rest_sec: number;
};

function sameNames(actual: string[], expected: readonly string[]) {
  if (actual.length !== expected.length) return false;
  const left = [...actual].map((name) => name.toLowerCase()).sort();
  const right = [...expected].map((name) => name.toLowerCase()).sort();
  return left.every((name, index) => name === right[index]);
}

function inferType(names: string[]): WarmupType {
  if (sameNames(names, LEGACY_WARMUP_PRESET_NAMES.upper)) return "upper";
  if (sameNames(names, LEGACY_WARMUP_PRESET_NAMES.lower)) return "lower";
  if (sameNames(names, LEGACY_WARMUP_PRESET_NAMES.full)) return "full";
  return "full";
}

/** Settings inferred from a stored warm-up list. Pure, so conversion is repeatable. */
export function configFromLegacyWarmup(
  rows: readonly LegacyWarmupMove[],
): WarmupConfig {
  const names = rows.map((row) => row.exercise_name);
  const durationSec = estimateWarmupBlockDurationSec(
    rows.map((row) => ({
      tracking_mode: row.tracking_mode,
      sets: row.sets,
      target_duration_sec: row.target_duration_sec,
      rest_sec: row.rest_sec,
      section: "warmup" as const,
    })),
  );
  return {
    enabled: true,
    durationMin: clampWarmupDurationMin(Math.round(durationSec / 60)),
    type: inferType(names),
    band: names.some((name) => getWarmupExercise(name)?.equipment === "band"),
    rope: names.some((name) => getWarmupExercise(name)?.equipment === "rope"),
  };
}
