import { useEffect, useState } from "react";
import { AppState } from "react-native";

/** True while the app is in the foreground. */
export function useAppActive() {
  const [active, setActive] = useState(AppState.currentState === "active");

  useEffect(() => {
    const sub = AppState.addEventListener("change", (status) => {
      setActive(status === "active");
    });
    return () => sub.remove();
  }, []);

  return active;
}
