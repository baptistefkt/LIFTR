import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import { router } from "expo-router";
import {
  listPendingRecommendations,
  listWorkoutExercises,
  loadActiveSession,
} from "@/db/repositories";
import type { ActiveSetState } from "@/domain/session/runtime";
import { t } from "@/i18n";

export async function openSession(sessionId: string, programId?: string | null) {
  const exercises = (await listWorkoutExercises(sessionId)).filter(
    (exercise) => exercise.section !== "warmup",
  );
  if (exercises.length === 0) {
    showDialog({
      title: t("openSession.noExercisesTitle"),
      message: t("openSession.noExercisesMessage"),
      icon: icons.dumbbell,
    });
    return;
  }

  const active = await loadActiveSession<ActiveSetState>();
  if (active && active.phase !== "done") {
    showDialog({
      title: t("openSession.inProgressTitle"),
      message: t("openSession.inProgressMessage"),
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
