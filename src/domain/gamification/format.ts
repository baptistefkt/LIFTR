import { t } from "@/i18n";
import type { PrMetric } from "@/domain/gamification/pr";
import { badgeById } from "@/domain/gamification/achievements";

function trimNumber(value: number) {
  return String(Math.round(value * 100) / 100);
}

export function badgeTitle(id: string): string {
  const badge = badgeById(id);
  if (!badge) return id;
  return t(`gamification.badge.${badge.group}`, {
    count: badge.threshold,
    value: badge.threshold.toLocaleString(),
  });
}

export function formatPrValue(metric: PrMetric, value: number): string {
  if (metric === "load") {
    return t("gamification.valueLoad", { value: trimNumber(value) });
  }
  if (metric === "reps") {
    return t("format.targetReps", { reps: Math.round(value) });
  }
  return t("format.targetDuration", { sec: Math.round(value) });
}
