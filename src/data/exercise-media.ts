import type { ImageSource } from "expo-image";
import { librarySlug } from "@/i18n/slug";

type ExerciseMedia = {
  /** Looping 2-pose (or similar) demo for the live session. */
  demo: ImageSource;
  /** Start-pose still for list / card thumbnails. */
  thumb: ImageSource;
};

/**
 * Bundled exercise media keyed by `librarySlug(canonical English name)`.
 * Only curated library exercises — customs have no entry.
 */
const EXERCISE_MEDIA: Record<string, ExerciseMedia> = {};

/** Animated demo for a library exercise, or null if none yet. */
export function exerciseMediaSource(
  name: string | null | undefined,
): ImageSource | null {
  if (!name) return null;
  return EXERCISE_MEDIA[librarySlug(name)]?.demo ?? null;
}

/** Start-pose thumbnail for cards / lists, or null if none yet. */
export function exerciseThumbSource(
  name: string | null | undefined,
): ImageSource | null {
  if (!name) return null;
  return EXERCISE_MEDIA[librarySlug(name)]?.thumb ?? null;
}
