import * as SQLite from "expo-sqlite";
import { SQLITE_MIGRATIONS, SQLITE_SCHEMA_VERSION } from "@/db/schema";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDb() {
  if (!dbPromise) {
    dbPromise = openAndMigrate();
  }
  return dbPromise;
}

/** Start opening SQLite as soon as JS loads, overlapping font and auth work. */
export function warmupDb() {
  void getDb().catch(() => {
    // AppProviders surfaces the boot error.
  });
}

async function openAndMigrate() {
  const db = await SQLite.openDatabaseAsync("liftr.db");
  await db.execAsync("PRAGMA foreign_keys = ON;");

  const row = await db
    .getFirstAsync<{ value: string }>(
      "SELECT value FROM meta WHERE key = 'schema_version'",
    )
    .catch(() => null);

  let current = row ? Number(row.value) : 0;
  for (const migration of SQLITE_MIGRATIONS) {
    if (migration.version <= current) continue;
    await db.execAsync(migration.sql);
    await db.runAsync(
      "INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)",
      String(migration.version),
    );
    current = migration.version;
  }

  if (current !== SQLITE_SCHEMA_VERSION && SQLITE_MIGRATIONS.length > 0) {
    // Keep the exported constant as the source of truth for "latest".
    const latest = SQLITE_MIGRATIONS[SQLITE_MIGRATIONS.length - 1]!.version;
    if (latest !== SQLITE_SCHEMA_VERSION) {
      throw new Error(
        `SQLITE_SCHEMA_VERSION (${SQLITE_SCHEMA_VERSION}) does not match last migration (${latest})`,
      );
    }
  }

  return db;
}
