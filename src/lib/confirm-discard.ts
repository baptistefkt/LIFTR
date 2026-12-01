import { Alert } from "react-native";
import {
  discardSession,
  type ActiveSetState,
} from "@/domain/session/runtime";

export function confirmDiscard(state: ActiveSetState, onDone: () => void) {
  Alert.alert(
    "Discard this session?",
    "Sets you already finished stay in history. The session is marked interrupted.",
    [
      { text: "Keep training", style: "cancel" },
      {
        text: "Discard",
        style: "destructive",
        onPress: () => {
          void discardSession(state).then(onDone);
        },
      },
    ],
  );
}
