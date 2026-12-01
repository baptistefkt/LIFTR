import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import {
  deleteSession,
  pauseSession,
  type ActiveSetState,
} from "@/domain/session/runtime";

/** Hard-delete confirm — used from Home when clearing an unfinished session. */
export function confirmDeleteSession(state: ActiveSetState, onDone: () => void) {
  showDialog({
    title: "Delete this session?",
    message:
      "This removes the session and any sets logged so far. You cannot resume it.",
    icon: icons.warning,
    iconTone: "warning",
    actions: [
      { label: "Keep training", variant: "primary" },
      {
        label: "Delete session",
        variant: "destructive",
        onPress: () => {
          void deleteSession(state).then(onDone);
        },
      },
    ],
  });
}

/** Resume or delete an unfinished session from Recent / History. */
export function confirmUnfinishedSession(
  state: ActiveSetState,
  options: { onResume: () => void; onDeleted: () => void },
) {
  showDialog({
    title: "Unfinished session",
    message: "Pick up where you left off, or delete this session for good.",
    icon: icons.timer,
    iconTone: "warning",
    actions: [
      {
        label: "Resume",
        variant: "primary",
        onPress: options.onResume,
      },
      {
        label: "Delete session",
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
 * stay, quit (keep unfinished + resume later), or hard-delete.
 */
export function confirmLeaveSession(
  state: ActiveSetState,
  onLeft: () => void,
) {
  showDialog({
    title: "Leave session?",
    message:
      "Quit to resume later from Home, or delete to remove this session for good.",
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
        label: "Delete session",
        variant: "destructive",
        onPress: () => {
          void deleteSession(state).then(onLeft);
        },
      },
    ],
  });
}
