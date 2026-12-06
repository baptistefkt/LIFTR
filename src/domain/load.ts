/**
 * Load granularity policy (two layers):
 * - Edit/log at LOAD_EDIT_STEP_KG — no per-user plate configuration.
 * - Progression engine proposes PROGRESSION_LOAD_STEP_KG (equipment-aware
 *   defaults can replace this constant later without profile settings).
 */

/** Granularity for logging and editing loads. */
export const LOAD_EDIT_STEP_KG = 0.5;

/** Default step for progression suggestions / deloads. */
export const PROGRESSION_LOAD_STEP_KG = 2.5;

/** Round to the edit step (0.5 kg). */
export function roundLoad(value: number): number {
  return Math.round(value / LOAD_EDIT_STEP_KG) * LOAD_EDIT_STEP_KG;
}

/** Persistable load: empty/zero → null, else rounded to the edit step. */
export function normalizeLoadKg(
  value: number | null | undefined,
): number | null {
  if (value == null || !(value > 0)) return null;
  return roundLoad(value);
}
