type Listener = () => void;

const listeners = new Set<Listener>();

/** Subscribe to local sync-queue writes. */
export function subscribeSyncQueue(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifySyncQueueChanged() {
  for (const listener of listeners) listener();
}
