import { type ReactNode, useEffect, useMemo, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { api } from "../../convex/_generated/api";
import { secureStorage } from "@/lib/secure-storage";
import { getDb } from "@/db/client";
import {
  migrateCatalogExerciseIds,
  seedCatalogExercises,
} from "@/db/repositories";
import { convertLegacyWarmups } from "@/db/convert-legacy-warmups";
import { flushSyncQueue } from "@/domain/sync/queue";
import { hydrateFromServer } from "@/domain/sync/hydrate";
import { initHaptics } from "@/lib/haptics";
import { initTimerSounds } from "@/lib/timer-sound";
import { resyncSessionReminders } from "@/lib/session-reminders";
import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { I18nProvider } from "@/providers/i18n-provider";
import { ImmersiveProvider } from "@/providers/immersive-provider";
import { ThemeProvider, useColors } from "@/providers/theme-provider";
import { t } from "@/i18n";

function BootError({ message }: { message: string }) {
  const colors = useColors();
  return (
    <Screen safe>
      <Text style={{ color: colors.danger }}>{message}</Text>
    </Screen>
  );
}

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;

function SyncWhenSignedIn({ client }: { client: ConvexReactClient }) {
  const { isAuthenticated, isLoading } = useConvexAuth();

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const flush = () => {
      flushSyncQueue(client).catch(() => {
        // Offline — the queue keeps these operations for the next attempt.
      });
    };

    (async () => {
      try {
        // Push local first so cloud LWW sees freshest device writes, then pull.
        await flushSyncQueue(client);
        if (cancelled) return;
        await hydrateFromServer(client);
        await convertLegacyWarmups();
      } catch {
        // Offline or first-run — keep using local data; retry on next sign-in.
      }
      if (cancelled) return;
      flush();
      intervalId = setInterval(flush, 15000);
    })();

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [client, isAuthenticated, isLoading]);

  return null;
}

type Props = {
  children: ReactNode;
};

export function AppProviders({ children }: Props) {
  const client = useMemo(() => {
    if (!convexUrl) {
      return null;
    }
    return new ConvexReactClient(convexUrl);
  }, []);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await getDb();
        await migrateCatalogExerciseIds();
        await seedCatalogExercises();
        await convertLegacyWarmups();
        await initHaptics();
        // Decode countdown samples at launch; play() must stay sync later.
        await initTimerSounds();
        void resyncSessionReminders();
        if (!cancelled) setReady(true);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : t("errors.initDb"));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onChange = (status: AppStateStatus) => {
      if (status === "active") void resyncSessionReminders();
    };
    const sub = AppState.addEventListener("change", onChange);
    return () => sub.remove();
  }, []);

  if (!convexUrl || !client) {
    return (
      <ThemeProvider>
        <ImmersiveProvider>
          <Screen safe>
            <Text>{t("errors.missingConvexUrl")}</Text>
          </Screen>
        </ImmersiveProvider>
      </ThemeProvider>
    );
  }

  if (error) {
    return (
      <ThemeProvider>
        <ImmersiveProvider>
          <BootError message={error} />
        </ImmersiveProvider>
      </ThemeProvider>
    );
  }

  if (!ready) {
    return (
      <ThemeProvider>
        <ImmersiveProvider>
          <Screen safe>
            <SkeletonRows count={4} />
          </Screen>
        </ImmersiveProvider>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <ImmersiveProvider>
        <ConvexAuthProvider
          client={client}
          storage={secureStorage}
          storageNamespace="liftr"
          ambientSignIns={[]}
          api={{
            refreshSession: api.auth.refreshSession,
            signOut: api.auth.signOut,
            isAuthenticated: api.auth.isAuthenticated,
          }}
        >
          <I18nProvider>
            <SyncWhenSignedIn client={client} />
            {children}
          </I18nProvider>
        </ConvexAuthProvider>
      </ImmersiveProvider>
    </ThemeProvider>
  );
}
