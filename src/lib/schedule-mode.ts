export type ScheduleMode = "weekly" | "rotation";

export const SCHEDULE_MODE_OPTIONS = [
  { value: "rotation", label: "Rotation" },
  { value: "weekly", label: "Weekly" },
] as const satisfies ReadonlyArray<{ value: ScheduleMode; label: string }>;

export function normalizeScheduleMode(value: unknown): ScheduleMode {
  return value === "weekly" ? "weekly" : "rotation";
}

export function scheduleModeLabel(mode: ScheduleMode): string {
  return mode === "weekly" ? "Weekly schedule" : "Rotation";
}
