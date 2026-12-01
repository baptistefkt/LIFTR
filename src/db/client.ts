import * as SQLite from "expo-sqlite";
import { SQLITE_MIGRATIONS, SQLITE_SCHEMA_VERSION } from "@/db/schema";

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export async function getDb() {
  if (!dbPromise) {
    dbPromise = openAndMigrate();
  }
  return dbPromise;
}

async function openAndMigrate() {
  const db = await SQLite.openDatabaseAsync("liftr.db");
  await db.execAsync("PRAGMA foreign_keys = ON;");

  const row = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM meta WHERE key = 'schema_version'",
  ).catch(() => null);

  const current = row ? Number(row.value) : 0;
  if (current < SQLITE_SCHEMA_VERSION) {
    for (const migration of SQLITE_MIGRATIONS) {
      await db.execAsync(migration);
    }
    await db.runAsync(
      "INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)",
      String(SQLITE_SCHEMA_VERSION),
    );
  }

  return db;
}
