import { ListRow } from "@/components/list-row";
import { icons } from "@/components/icon";
import {
  formatWhen,
  formatWorkoutLength,
  workoutStatusLabel,
} from "@/lib/format";
import { useT } from "@/providers/i18n-provider";

type Log = {
  id: string;
  session_name?: string | null;
  status: string;
  started_at: number;
  completed_at?: number | null;
};

type Props = {
  log: Log;
  last?: boolean;
  /** Shown when the row is unfinished — typically Resume / Delete. */
  onPressUnfinished?: () => void;
  /** Opens planned-vs-actual detail for a completed workout. */
  onPressCompleted?: () => void;
};

/** One completed or unfinished workout in a history list. */
export function WorkoutLogRow({
  log,
  last,
  onPressUnfinished,
  onPressCompleted,
}: Props) {
  const t = useT();
  const completed = log.status === "completed";
  const unfinished = log.status === "in_progress";
  const when = formatWhen(log.started_at);
  const onPress = unfinished
    ? onPressUnfinished
    : completed
      ? onPressCompleted
      : undefined;

  return (
    <ListRow
      title={log.session_name ?? t("common.workout")}
      subtitle={completed ? when : `${workoutStatusLabel(log.status)} · ${when}`}
      icon={completed ? icons.checkmark : unfinished ? icons.timer : icons.pending}
      iconTone={unfinished ? "warning" : completed ? "accent" : "neutral"}
      right={formatWorkoutLength(log.started_at, log.completed_at)}
      onPress={onPress}
      showChevron={!!onPress}
      last={last}
    />
  );
}
