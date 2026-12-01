import { ListRow } from "@/components/list-row";
import { icons } from "@/components/icon";
import {
  formatWhen,
  formatWorkoutLength,
  workoutStatusLabel,
} from "@/lib/format";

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
};

/** One finished (or interrupted) workout in a history list. */
export function WorkoutLogRow({ log, last }: Props) {
  const completed = log.status === "completed";
  const interrupted = log.status === "interrupted";
  const when = formatWhen(log.started_at);

  return (
    <ListRow
      title={log.session_name ?? "Workout"}
      subtitle={completed ? when : `${workoutStatusLabel(log.status)} · ${when}`}
      icon={
        completed ? icons.checkmark : interrupted ? icons.warning : icons.pending
      }
      iconTone={interrupted ? "warning" : "neutral"}
      right={formatWorkoutLength(log.started_at, log.completed_at)}
      showChevron={false}
      last={last}
    />
  );
}
