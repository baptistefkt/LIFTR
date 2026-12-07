import { t } from "@/i18n";

export type ScheduleMode = "weekly" | "rotation";

export const SCHEDULE_MODE_VALUES = ["rotation", "weekly"] as const satisfies readonly ScheduleMode[];

export function scheduleModeOptions(): {
  value: ScheduleMode;
  label: string;
}[] {
  return [
    { value: "rotation", label: t("schedule.rotation") },
    { value: "weekly", label: t("schedule.weekly") },
  ];
}

/** @deprecated Prefer scheduleModeOptions() for localized labels. */
export const SCHEDULE_MODE_OPTIONS = [
  { value: "rotation", label: "Rotation" },
  { value: "weekly", label: "Weekly" },
] as const satisfies readonly { value: ScheduleMode; label: string }[];

export function normalizeScheduleMode(value: unknown): ScheduleMode {
  return value === "weekly" ? "weekly" : "rotation";
}

export function scheduleModeLabel(mode: ScheduleMode): string {
  return mode === "weekly" ? t("schedule.weeklySchedule") : t("schedule.rotation");
}
