import { useEffect, useState } from "react";
import { useAppActive } from "@/hooks/use-app-active";

/**
 * Wall clock for a countdown display. Ticks once per second, aligned to
 * `alignTo` when given, and freezes while paused or backgrounded.
 */
export function useDeadlineNow(
  enabled: boolean,
  pausedAt: number | null | undefined,
  alignTo?: number | null,
) {
  const appActive = useAppActive();
  const live = enabled && pausedAt == null && appActive;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!live) return;

    let intervalId: ReturnType<typeof setInterval> | undefined;
    let alignId: ReturnType<typeof setTimeout> | undefined;

    const kickId = setTimeout(() => {
      setNow(Date.now());
      const anchor = alignTo ?? Date.now();
      const elapsed = Math.abs(Date.now() - anchor);
      const wait = 1000 - (elapsed % 1000) || 1000;
      alignId = setTimeout(() => {
        setNow(Date.now());
        intervalId = setInterval(() => setNow(Date.now()), 1000);
      }, wait);
    }, 0);

    return () => {
      clearTimeout(kickId);
      if (alignId) clearTimeout(alignId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [alignTo, live]);

  return pausedAt ?? now;
}
