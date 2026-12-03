import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import {
  deleteSession,
  pauseSession,
  type ActiveSetState,
} from "@/domain/session/runtime";
import { t } from "@/i18n";

/** Discard confirm — used from Home when clearing an unfinished occurrence. */
export function confirmDiscardSession(state: ActiveSetState, onDone: () => void) {
  showDialog({
    title: t("dialog.discardTitle"),
    message: t("dialog.discardMessage"),
    icon: icons.warning,
    iconTone: "warning",
    actions: [
      { label: t("dialog.keepTraining"), variant: "primary" },
      {
        label: t("dialog.discardSession"),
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
    title: t("dialog.unfinishedTitle"),
    message: t("dialog.unfinishedMessage"),
    icon: icons.timer,
    iconTone: "warning",
    actions: [
      {
        label: t("common.resume"),
        variant: "primary",
        onPress: options.onResume,
      },
      {
        label: t("dialog.discardSession"),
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
    title: t("dialog.leaveTitle"),
    message: t("dialog.leaveMessage"),
    icon: icons.timer,
    iconTone: "warning",
    actions: [
      { label: t("dialog.keepTraining"), variant: "primary" },
      {
        label: t("dialog.quitForNow"),
        variant: "secondary",
        onPress: () => {
          void pauseSession(state).then(onLeft);
        },
      },
      {
        label: t("dialog.discardSession"),
        variant: "destructive",
        onPress: () => {
          void deleteSession(state).then(onLeft);
        },
      },
    ],
  });
}
