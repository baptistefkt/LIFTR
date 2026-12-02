import { getDb } from "@/db/client";

const TIMER_SOUND_KEY = "timer_sound_enabled";

/** Device-local preference; default on when unset. */
export async function getTimerSoundEnabled(): Promise<boolean> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = ?",
    TIMER_SOUND_KEY,
  );
  if (!row) return true;
  return row.value !== "0";
}

export async function setTimerSoundEnabled(enabled: boolean): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)",
    TIMER_SOUND_KEY,
    enabled ? "1" : "0",
  );
}
