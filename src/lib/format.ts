import type { WorkoutExercise } from "@/db/repositories";
import { getLocale, t } from "@/i18n";

export function workoutStatusLabel(status: string) {
  switch (status) {
    case "completed":
      return t("format.statusCompleted");
    case "in_progress":
      return t("format.statusInProgress");
    default:
      return status;
  }
}

export function formatWhen(timestamp: number) {
  return new Date(timestamp).toLocaleString(getLocale(), {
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
  if (minutes < 1) return t("format.lessThanOneMin");
  return t("format.minutes", { count: minutes });
}

/** "3 × 8 reps · 40 kg" or "3 × 30s" — the work prescription of an exercise. */
export function formatPrescription(
  item: Pick<
    WorkoutExercise,
    "tracking_mode" | "sets" | "target_reps" | "target_duration_sec" | "load_kg"
  >,
) {
  const load = item.load_kg
    ? t("format.loadSuffix", { load: item.load_kg })
    : "";
  if (item.tracking_mode === "reps") {
    return (
      t("format.prescriptionReps", {
        sets: item.sets,
        reps: item.target_reps ?? "?",
      }) + load
    );
  }
  return (
    t("format.prescriptionDuration", {
      sets: item.sets,
      sec: item.target_duration_sec ?? "?",
    }) + load
  );
}

/** "90s rest" / "No rest". */
export function formatRest(restSec: number) {
  return restSec > 0
    ? t("format.rest", { sec: restSec })
    : t("format.noRest");
}

/** "Good morning" / "Good afternoon" / "Good evening". */
export function greeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 5) return t("format.greetingEvening");
  if (hour < 12) return t("format.greetingMorning");
  if (hour < 18) return t("format.greetingAfternoon");
  return t("format.greetingEvening");
}

/** "Tuesday, 1 December" in the app locale. */
export function formatToday(date = new Date()) {
  return date.toLocaleDateString(getLocale(), {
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
  if (dayDiff <= 0) return t("format.relativeToday");
  if (dayDiff === 1) return t("format.relativeYesterday");
  if (dayDiff < 7) return t("format.relativeDaysAgo", { count: dayDiff });
  return new Date(timestamp).toLocaleDateString(getLocale(), {
    day: "numeric",
    month: "short",
  });
}

/** "42 min" / "1 h 05" for a duration in milliseconds. */
export function formatDuration(ms: number) {
  const minutes = Math.max(0, Math.round(ms / 60000));
  if (minutes < 60) return t("format.minutes", { count: minutes });
  const hours = Math.floor(minutes / 60);
  const rest = String(minutes % 60).padStart(2, "0");
  return t("format.durationHours", { hours, minutes: rest });
}

/** "~42 min" for a planned/estimated duration in seconds. */
export function formatEstimatedDuration(sec: number) {
  if (sec <= 0) return undefined;
  // Round to whole minutes, but never show "~0 min" for a non-empty estimate.
  const minutes = Math.max(1, Math.round(sec / 60));
  const duration =
    minutes < 60
      ? t("format.minutes", { count: minutes })
      : t("format.durationHours", {
          hours: Math.floor(minutes / 60),
          minutes: String(minutes % 60).padStart(2, "0"),
        });
  return t("format.estimatedDuration", { duration });
}

/** Per-set target: "8 reps · 40 kg" or "30s". */
export function formatTarget(
  item: Pick<
    WorkoutExercise,
    "tracking_mode" | "target_reps" | "target_duration_sec" | "load_kg"
  >,
) {
  const load = item.load_kg
    ? t("format.loadSuffix", { load: item.load_kg })
    : "";
  if (item.tracking_mode === "reps") {
    return t("format.targetReps", { reps: item.target_reps ?? "?" }) + load;
  }
  return (
    t("format.targetDuration", {
      sec: item.target_duration_sec ?? "?",
    }) + load
  );
}
