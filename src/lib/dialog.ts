import type { IconName } from "@/components/icon";

export type DialogAction = {
  label: string;
  /** `primary` is the lime pill, `destructive` a soft red pill, `tertiary` a quiet text button. */
  variant?: "primary" | "secondary" | "destructive" | "tertiary";
  onPress?: () => void;
};

export type DialogOptions = {
  title: string;
  message?: string;
  icon?: IconName;
  iconTone?: "neutral" | "accent" | "warning" | "danger";
  /** Rendered top to bottom. Defaults to a single "Got it" button. */
  actions?: DialogAction[];
  /** Run when dismissed by tapping outside or the Android back button. */
  onDismiss?: () => void;
};

type Listener = () => void;

let queue: DialogOptions[] = [];
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

/** Show a custom dialog. Dialogs queue if one is already open. */
export function showDialog(options: DialogOptions) {
  queue = [...queue, options];
  emit();
}

/** Close the dialog that is currently on screen. */
export function closeDialog() {
  queue = queue.slice(1);
  emit();
}

export function subscribeDialog(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getCurrentDialog(): DialogOptions | null {
  return queue[0] ?? null;
}

/** Info dialog with a single acknowledge button. */
export function showMessage(title: string, message?: string) {
  showDialog({ title, message });
}
