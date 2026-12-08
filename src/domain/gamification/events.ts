import type { PrHit } from "@/domain/gamification/pr";

export type PersonalRecordEvent = PrHit & {
  exerciseId: string;
  exerciseName: string;
};

type Listener = (event: PersonalRecordEvent) => void;

const listeners = new Set<Listener>();

/** Subscribe to PRs detected while logging sets. Returns an unsubscribe. */
export function subscribePersonalRecord(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitPersonalRecord(event: PersonalRecordEvent) {
  listeners.forEach((listener) => listener(event));
}
