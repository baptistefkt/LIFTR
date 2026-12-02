import { useEffect } from "react";
import { scheduleCountdownFeedback } from "@/lib/timer-sound";

/**
 * Schedule 3 / 2 / 1 / 0 feedback on the countdown deadline.
 * Absolute timers — not derived from digit step detection.
 */
export function useCountdownBeeps(
  endsAt: number | null,
  active: boolean,
) {
  useEffect(() => {
    if (!active || endsAt == null) return;
    return scheduleCountdownFeedback(endsAt);
  }, [endsAt, active]);
}
