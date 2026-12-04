/** Shared athlete / library equipment taxonomy (excludes free-form `other`). */
export const AVAILABLE_EQUIPMENT = [
  "bodyweight",
  "dumbbell",
  "barbell",
  "bench",
  "kettlebell",
  "cable",
  "machine",
  "ez bar",
] as const;

export type AvailableEquipment = (typeof AVAILABLE_EQUIPMENT)[number];

/** Horizontal filter chips in the exercise library (omit `ez bar` for width). */
export const LIBRARY_EQUIPMENT_FILTERS = [
  "dumbbell",
  "barbell",
  "bench",
  "bodyweight",
  "cable",
  "kettlebell",
  "machine",
] as const satisfies readonly AvailableEquipment[];

export type LibraryEquipmentFilter = (typeof LIBRARY_EQUIPMENT_FILTERS)[number];

const ALLOWED = new Set<string>(AVAILABLE_EQUIPMENT);
const ORDER = new Map(
  AVAILABLE_EQUIPMENT.map((value, index) => [value, index]),
);

export function isAvailableEquipment(
  value: string,
): value is AvailableEquipment {
  return ALLOWED.has(value);
}

/** Dedupe, drop unknowns, stable taxonomy order. */
export function normalizeAvailableEquipment(
  items: readonly string[] | null | undefined,
): AvailableEquipment[] {
  if (!items || items.length === 0) return [];
  return [
    ...new Set(
      items.filter((item): item is AvailableEquipment => ALLOWED.has(item)),
    ),
  ].sort((a, b) => (ORDER.get(a) ?? 0) - (ORDER.get(b) ?? 0));
}
