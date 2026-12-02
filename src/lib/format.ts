import type { WorkoutExercise } from "@/db/repositories";

export function workoutStatusLabel(status: string) {
  switch (status) {
    case "completed":
      return "Completed";
    case "in_progress":
      return "Unfinished";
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

/** "Today" / "Yesterday" / "3 days ago" / "12 Nov" for a past timestamp. */
export function formatRelativeDay(timestamp: number, now = Date.now()) {
  const startToday = new Date();
  startToday.setHours(0, 0, 0, 0);
  const startThen = new Date(timestamp);
  startThen.setHours(0, 0, 0, 0);
  const dayDiff = Math.round(
    (startToday.getTime() - startThen.getTime()) / (24 * 60 * 60 * 1000),
  );
  if (dayDiff <= 0) return "Today";
  if (dayDiff === 1) return "Yesterday";
  if (dayDiff < 7) return `${dayDiff} days ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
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
