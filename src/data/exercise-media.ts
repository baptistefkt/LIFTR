import type { ImageSource } from "expo-image";
import { librarySlug } from "@/i18n/slug";

type ExerciseMedia = {
  /** Looping 2-pose (or similar) demo for the live session. */
  demo: ImageSource;
  /**
   * Still for list / card thumbnails.
   * Of the two demo poses, use the less neutral one: the position with the
   * most pronounced joint angles (usually the bottom or contracted pose).
   */
  thumb: ImageSource;
};

/**
 * Bundled exercise media keyed by `librarySlug(canonical English name)`.
 * Only curated library exercises — customs have no entry.
 */
const EXERCISE_MEDIA: Record<string, ExerciseMedia> = {
  incline_dumbbell_press: {
    demo: require("../../assets/exercises/incline-dumbbell-press-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/incline-db-press-dark-lime-thumb.webp"),
  },
  chest_supported_db_row: {
    demo: require("../../assets/exercises/chest-supported-db-row-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/chest-supported-db-row-dark-lime-thumb.webp"),
  },
  dumbbell_lateral_raise: {
    demo: require("../../assets/exercises/dumbbell-lateral-raise-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-lateral-raise-dark-lime-thumb.webp"),
  },
  dumbbell_squat: {
    demo: require("../../assets/exercises/dumbbell-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-squat-dark-lime-thumb.webp"),
  },
  goblet_squat: {
    demo: require("../../assets/exercises/goblet-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/goblet-squat-dark-lime-thumb.webp"),
  },
  reverse_lunge: {
    demo: require("../../assets/exercises/reverse-lunge-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/reverse-lunge-dark-lime-thumb.webp"),
  },
  dumbbell_skull_crushers: {
    demo: require("../../assets/exercises/dumbbell-skull-crushers-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/dumbbell-skull-crushers-dark-lime-thumb.webp"),
  },
  // Deep squat: hips and knees are flexed, which is the exercise. Standing is neutral.
  barbell_back_squat: {
    demo: require("../../assets/exercises/barbell-back-squat-dark-lime-2pose.webp"),
    thumb: require("../../assets/exercises/barbell-back-squat-dark-lime-thumb.webp"),
  },
};

/** Animated demo for a library exercise, or null if none yet. */
export function exerciseMediaSource(
  name: string | null | undefined,
): ImageSource | null {
  if (!name) return null;
  return EXERCISE_MEDIA[librarySlug(name)]?.demo ?? null;
}

/** Representative-pose thumbnail for cards / lists, or null if none yet. */
export function exerciseThumbSource(
  name: string | null | undefined,
): ImageSource | null {
  if (!name) return null;
  return EXERCISE_MEDIA[librarySlug(name)]?.thumb ?? null;
}
