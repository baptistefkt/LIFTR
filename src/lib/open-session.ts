import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import { router } from "expo-router";
import {
  listPendingRecommendations,
  listWorkoutExercises,
  loadActiveSession,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";

export async function openSession(sessionId: string, programId?: string | null) {
  const exercises = await listWorkoutExercises(sessionId);
  if (exercises.length === 0) {
    showDialog({
      title: "Add exercises first",
      message:
        "This session has no exercises yet. Open it from Programs and add at least one.",
      icon: icons.dumbbell,
    });
    return;
  }

  const active = await loadActiveSession<ActiveSetState>();
  if (active && active.phase !== "done") {
    showDialog({
      title: "Session already in progress",
      message:
        "Resume or delete the unfinished session from Recent (or Today if you quit it today) before starting another.",
      icon: icons.timer,
      iconTone: "warning",
    });
    return;
  }

  const ids = new Set(exercises.map((exercise) => exercise.exercise_id));
  const pending = await listPendingRecommendations();
  const relevant = pending.some((rec) => ids.has(rec.exercise_id));
  const params = { sessionId, programId: programId ?? undefined };

  if (relevant) {
    router.push({ pathname: "/(app)/pre-start", params });
    return;
  }
  router.push({ pathname: "/(app)/session", params });
}
