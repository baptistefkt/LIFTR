export type ToastTone = "neutral" | "accent" | "warning" | "danger";

export type ToastOptions = {
  message: string;
  tone?: ToastTone;
  /** Auto-dismiss delay. Defaults to 2800ms. */
  durationMs?: number;
};

type Listener = () => void;

const DEFAULT_DURATION_MS = 2800;

let queue: ToastOptions[] = [];
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

/** Show a toast. Toasts queue if one is already visible. */
export function showToast(options: ToastOptions) {
  queue = [...queue, options];
  emit();
}

/** Dismiss the toast currently on screen. */
export function dismissToast() {
  queue = queue.slice(1);
  emit();
}

export function subscribeToast(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentToast(): ToastOptions | null {
  return queue[0] ?? null;
}

export function getDefaultToastDurationMs() {
  return DEFAULT_DURATION_MS;
}
