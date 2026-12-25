import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type ImmersiveContextValue = {
  immersive: boolean;
  setImmersive: (next: boolean) => void;
};

const ImmersiveContext = createContext<ImmersiveContextValue | null>(null);

/** Tracks whether the active workout is hiding the Android navigation bar. */
export function ImmersiveProvider({ children }: { children: ReactNode }) {
  const [immersive, setImmersiveState] = useState(false);
  const setImmersive = useCallback((next: boolean) => {
    setImmersiveState(next);
  }, []);
  const value = useMemo(
    () => ({ immersive, setImmersive }),
    [immersive, setImmersive],
  );
  return (
    <ImmersiveContext.Provider value={value}>
      {children}
    </ImmersiveContext.Provider>
  );
}

export function useImmersiveChrome(): boolean {
  return useContext(ImmersiveContext)?.immersive ?? false;
}

export function useSetImmersiveChrome(): (next: boolean) => void {
  const ctx = useContext(ImmersiveContext);
  return ctx?.setImmersive ?? (() => {});
}
