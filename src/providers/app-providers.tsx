import { type ReactNode, useEffect, useMemo, useState } from "react";
import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { api } from "../../convex/_generated/api";
import { secureStorage } from "@/lib/secure-storage";
import { getDb } from "@/db/client";
import { seedLibraryExercises } from "@/db/repositories";
import { flushSyncQueue } from "@/domain/sync/queue";
import { Text } from "@/components/text";
import { Screen } from "@/components/screen";
import { SkeletonRows } from "@/components/skeleton";
import { colors } from "@/theme";

const convexUrl = process.env.EXPO_PUBLIC_CONVEX_URL;

function SyncWhenSignedIn({ client }: { client: ConvexReactClient }) {
  const { isAuthenticated, isLoading } = useConvexAuth();

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    const flush = () => {
      flushSyncQueue(client).catch(() => {
        // Offline — the queue keeps these operations for the next attempt.
      });
    };
    flush();
    const id = setInterval(flush, 15000);
    return () => clearInterval(id);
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
        await seedLibraryExercises();
        if (!cancelled) setReady(true);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to init local DB");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!convexUrl || !client) {
    return (
      <Screen>
        <Text>Missing EXPO_PUBLIC_CONVEX_URL. Run `npx convex dev`.</Text>
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <Text style={{ color: colors.danger }}>{error}</Text>
      </Screen>
    );
  }

  if (!ready) {
    return (
      <Screen>
        <SkeletonRows count={4} />
      </Screen>
    );
  }

  return (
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
      <SyncWhenSignedIn client={client} />
      {children}
    </ConvexAuthProvider>
  );
}
