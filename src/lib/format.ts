import type { Recommendation, WorkoutExercise } from "@/db/repositories";

const FIELD_LABEL: Record<Recommendation["field"], string> = {
  loadKg: "Load",
  targetReps: "Reps",
  targetDurationSec: "Duration",
  sets: "Sets",
};

function unit(field: Recommendation["field"]) {
  if (field === "loadKg") return " kg";
  if (field === "targetDurationSec") return " s";
  return "";
}

function formatNumber(value: number) {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
}

export function recommendationTitle(
  rec: Pick<
    Recommendation,
    "field" | "current_value" | "proposed_value" | "exercise_name"
  >,
) {
  const suffix = unit(rec.field);
  const change = `${formatNumber(rec.current_value)}${suffix} → ${formatNumber(rec.proposed_value)}${suffix}`;
  const label = FIELD_LABEL[rec.field];
  return rec.exercise_name
    ? `${rec.exercise_name} · ${label} ${change}`
    : `${label} ${change}`;
}

export function workoutStatusLabel(status: string) {
  switch (status) {
    case "completed":
      return "Completed";
    case "interrupted":
      return "Interrupted";
    case "in_progress":
      return "In progress";
    default:
      return status;
  }
}

export function formatWhen(timestamp: number) {
  return new Date(timestamp).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatWorkoutLength(
  startedAt: number,
  completedAt?: number | null,
) {
  if (!completedAt) return undefined;
  const minutes = Math.round((completedAt - startedAt) / 60000);
  if (minutes < 1) return "<1 min";
  return `${minutes} min`;
}

/** "3 × 8 reps · 40 kg" or "3 × 30s" — the work prescription of an exercise. */
export function formatPrescription(
  item: Pick<
    WorkoutExercise,
    "tracking_mode" | "sets" | "target_reps" | "target_duration_sec" | "load_kg"
  >,
) {
  const load = item.load_kg ? ` · ${item.load_kg} kg` : "";
  if (item.tracking_mode === "reps") {
    return `${item.sets} × ${item.target_reps ?? "?"} reps${load}`;
  }
  return `${item.sets} × ${item.target_duration_sec ?? "?"}s${load}`;
}

/** "90s rest" / "No rest". */
export function formatRest(restSec: number) {
  return restSec > 0 ? `${restSec}s rest` : "No rest";
}

/** "Good morning" / "Good afternoon" / "Good evening". */
export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return "Good evening";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** "Tuesday, 1 December" in the device locale. */
export function formatToday(date = new Date()) {
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

/** "42 min" / "1 h 05" for a duration in milliseconds. */
export function formatDuration(ms: number) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = String(minutes % 60).padStart(2, "0");
  return `${hours} h ${rest}`;
}

/** Per-set target: "8 reps · 40 kg" or "30s". */
export function formatTarget(
  item: Pick<
    WorkoutExercise,
    "tracking_mode" | "target_reps" | "target_duration_sec" | "load_kg"
  >,
) {
  const load = item.load_kg ? ` · ${item.load_kg} kg` : "";
  if (item.tracking_mode === "reps") {
    return `${item.target_reps ?? "?"} reps${load}`;
  }
  return `${item.target_duration_sec ?? "?"}s${load}`;
}
