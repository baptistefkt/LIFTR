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
import { flushSyncQueue, getSyncQueueCount } from "@/domain/sync/queue";
import { hydrateFromServer } from "@/domain/sync/hydrate";
import { initHaptics } from "@/lib/haptics";
import { subscribeSyncQueue } from "@/lib/sync-events";
import { resyncSessionReminders } from "@/lib/session-reminders";
import { prefetchHomeLaunchData } from "@/lib/home-launch";
import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { I18nProvider } from "@/providers/i18n-provider";
import { ImmersiveProvider } from "@/providers/immersive-provider";
import { ThemeProvider, useColors } from "@/providers/theme-provider";
import { useLaunch, useMarkLaunchReady } from "@/providers/launch-provider";
import { t } from "@/i18n";

function BootError({ message }: { message: string }) {
  const colors = useColors();
  useMarkLaunchReady(true);
  return (
    <Screen safe>
      <Text style={{ color: colors.danger }}>{message}</Text>
    </Screen>
  );
}

function MissingConvexUrl() {
  useMarkLaunchReady(true);
  return (
    <Screen safe>
      <Text>{t("errors.missingConvexUrl")}</Text>
    </Screen>
  );
}

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;

function SyncWhenSignedIn({ client }: { client: ConvexReactClient }) {
  const { isAuthenticated, isLoading } = useConvexAuth();

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    let cancelled = false;
    let retryId: ReturnType<typeof setTimeout> | undefined;
    let debounceId: ReturnType<typeof setTimeout> | undefined;

    const scheduleRetry = () => {
      if (cancelled || retryId) return;
      retryId = setTimeout(() => {
        retryId = undefined;
        void flush();
      }, 15000);
    };

    const flush = async () => {
      if (cancelled) return;
      if (AppState.currentState !== "active") return;
      try {
        await flushSyncQueue(client);
      } catch {
        // Offline — the queue keeps these operations for the next attempt.
        scheduleRetry();
        return;
      }
      if (cancelled) return;
      const pending = await getSyncQueueCount();
      if (pending > 0) scheduleRetry();
    };

    const requestFlush = () => {
      if (debounceId) clearTimeout(debounceId);
      debounceId = setTimeout(() => {
        debounceId = undefined;
        void flush();
      }, 400);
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
      void flush();
    })();

    const unsubscribe = subscribeSyncQueue(requestFlush);
    const appSub = AppState.addEventListener("change", (status) => {
      if (status === "active") void flush();
    });

    return () => {
      cancelled = true;
      unsubscribe();
      appSub.remove();
      if (retryId) clearTimeout(retryId);
      if (debounceId) clearTimeout(debounceId);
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
  const { setLocalBoot } = useLaunch();

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await getDb();
        await Promise.all([
          initHaptics(),
          (async () => {
            await migrateCatalogExerciseIds();
            await seedCatalogExercises();
            await convertLegacyWarmups();
          })(),
        ]);
        try {
          await prefetchHomeLaunchData();
        } catch {
          // Home can load itself if the warm cache misses.
        }
        void resyncSessionReminders();
        if (!cancelled) {
          setLocalBoot("ready");
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : t("errors.initDb"));
          setLocalBoot("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setLocalBoot]);

  useEffect(() => {
    const onChange = (status: AppStateStatus) => {
      if (status === "active") void resyncSessionReminders();
    };
    const sub = AppState.addEventListener("change", onChange);
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!convexUrl || !client) setLocalBoot("ready");
  }, [client, setLocalBoot]);

  if (!convexUrl || !client) {
    return (
      <ThemeProvider>
        <ImmersiveProvider>
          <MissingConvexUrl />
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
