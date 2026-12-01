import { icons } from "@/components/icon";
import { showDialog } from "@/lib/dialog";
import {
  discardSession,
  type ActiveSetState,
} from "@/domain/session/runtime";

export function confirmDiscard(state: ActiveSetState, onDone: () => void) {
  showDialog({
    title: "Discard this session?",
    message:
      "Sets you already finished stay in history. The session is marked interrupted.",
    icon: icons.warning,
    iconTone: "warning",
    actions: [
      { label: "Keep training", variant: "primary" },
      {
        label: "Discard session",
        variant: "destructive",
        onPress: () => {
          void discardSession(state).then(onDone);
        },
      },
    ],
  });
}
