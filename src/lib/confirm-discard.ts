import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import {
  deleteSession,
  pauseSession,
  type ActiveSetState,
} from "@/domain/session/runtime";

/** Discard confirm — used from Home when clearing an unfinished occurrence. */
export function confirmDiscardSession(state: ActiveSetState, onDone: () => void) {
  showDialog({
    title: "Discard this session?",
    message:
      "This drops today’s progress and any sets logged so far. Your session template stays intact.",
    icon: icons.warning,
    iconTone: "warning",
    actions: [
      { label: "Keep training", variant: "primary" },
      {
        label: "Discard session",
        variant: "destructive",
        onPress: () => {
          void deleteSession(state).then(onDone);
        },
      },
    ],
  });
}

/** Resume or discard an unfinished session from Recent / History. */
export function confirmUnfinishedSession(
  state: ActiveSetState,
  options: { onResume: () => void; onDeleted: () => void },
) {
  showDialog({
    title: "Unfinished session",
    message:
      "Pick up where you left off, or discard today’s progress. Your session template stays intact.",
    icon: icons.timer,
    iconTone: "warning",
    actions: [
      {
        label: "Resume",
        variant: "primary",
        onPress: options.onResume,
      },
      {
        label: "Discard session",
        variant: "destructive",
        onPress: () => {
          void deleteSession(state).then(options.onDeleted);
        },
      },
    ],
  });
}

/**
 * Leave-session sheet from the active session X control:
 * stay, quit (keep unfinished + resume later), or discard the occurrence.
 */
export function confirmLeaveSession(
  state: ActiveSetState,
  onLeft: () => void,
) {
  showDialog({
    title: "Leave session?",
    message:
      "Quit to resume later from Home, or discard today’s progress. Your session template stays intact.",
    icon: icons.timer,
    iconTone: "warning",
    actions: [
      { label: "Keep training", variant: "primary" },
      {
        label: "Quit for now",
        variant: "secondary",
        onPress: () => {
          void pauseSession(state).then(onLeft);
        },
      },
      {
        label: "Discard session",
        variant: "destructive",
        onPress: () => {
          void deleteSession(state).then(onLeft);
        },
      },
    ],
  });
}
