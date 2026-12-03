/** Stable slug for library exercise name / muscle / equipment tags. */
export function librarySlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    // Straight, curly, and modifier apostrophes (Farmer’s → farmers).
    .replace(/['\u2018\u2019\u02bc\u2032]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}
