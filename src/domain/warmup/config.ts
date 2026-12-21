export const WARMUP_TYPES = [
  "upper",
  "lower",
  "full",
  "core",
  "mobility",
] as const;

export type WarmupType = (typeof WARMUP_TYPES)[number];

export type WarmupConfig = {
  enabled: boolean;
  /** Whole minutes, 3–10. */
  durationMin: number;
  type: WarmupType;
  band: boolean;
  rope: boolean;
};

export const DEFAULT_WARMUP_CONFIG: WarmupConfig = {
  enabled: false,
  durationMin: 5,
  type: "full",
  band: false,
  rope: false,
};

export const WARMUP_DURATION_MIN = 3;
export const WARMUP_DURATION_MAX = 10;

export function isWarmupType(value: unknown): value is WarmupType {
  return (
    typeof value === "string" &&
    (WARMUP_TYPES as readonly string[]).includes(value)
  );
}

export function clampWarmupDurationMin(value: number): number {
  const rounded = Math.round(value);
  return Math.min(
    WARMUP_DURATION_MAX,
    Math.max(WARMUP_DURATION_MIN, Number.isFinite(rounded) ? rounded : 5),
  );
}

export function normalizeWarmupConfig(
  input?: Partial<WarmupConfig> | null,
): WarmupConfig {
  return {
    enabled: input?.enabled === true,
    durationMin: clampWarmupDurationMin(
      input?.durationMin ?? DEFAULT_WARMUP_CONFIG.durationMin,
    ),
    type: isWarmupType(input?.type) ? input.type : DEFAULT_WARMUP_CONFIG.type,
    band: input?.band === true,
    rope: input?.rope === true,
  };
}

export function warmupConfigFromRow(row: {
  warmup_enabled?: number | null;
  warmup_duration_min?: number | null;
  warmup_type?: string | null;
  warmup_band?: number | null;
  warmup_rope?: number | null;
}): WarmupConfig {
  return normalizeWarmupConfig({
    enabled: row.warmup_enabled === 1,
    durationMin: row.warmup_duration_min ?? DEFAULT_WARMUP_CONFIG.durationMin,
    type: isWarmupType(row.warmup_type)
      ? row.warmup_type
      : DEFAULT_WARMUP_CONFIG.type,
    band: row.warmup_band === 1,
    rope: row.warmup_rope === 1,
  });
}
