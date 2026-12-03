import { getDb } from "@/db/client";

const TIMER_SOUND_KEY = "timer_sound_enabled";
const HAPTICS_KEY = "haptics_enabled";

async function getBoolMeta(key: string, defaultValue = true): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    key,
  );
  if (!row) return defaultValue;
  return row.value !== "0";
}

async function setBoolMeta(key: string, enabled: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    key,
    enabled ? "1" : "0",
  );
}

/** Device-local preference; default on when unset. */
export async function getTimerSoundEnabled(): Promise<boolean> {
  return getBoolMeta(TIMER_SOUND_KEY);
}

export async function setTimerSoundEnabled(enabled: boolean): Promise<void> {
  await setBoolMeta(TIMER_SOUND_KEY, enabled);
}

/** Device-local preference; default on when unset. */
export async function getHapticsEnabled(): Promise<boolean> {
  return getBoolMeta(HAPTICS_KEY);
}

export async function setHapticsEnabled(enabled: boolean): Promise<void> {
  await setBoolMeta(HAPTICS_KEY, enabled);
}
