import type { Recommendation } from "@/db/repositories";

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
