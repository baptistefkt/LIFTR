export const SQLITE_SCHEMA_VERSION = 2;

export type SqliteMigration = {
  version: number;
  sql: string;
};

export const SQLITE_MIGRATIONS: SqliteMigration[] = [
  {
    version: 1,
    sql: `
  PRAGMA journal_mode = WAL;

  CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS programs (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS session_templates (
    id TEXT PRIMARY KEY NOT NULL,
    program_id TEXT NOT NULL,
    name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    schedule_day INTEGER,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (program_id) REFERENCES programs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS exercises (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    muscle_groups TEXT,
    equipment TEXT,
    origin TEXT NOT NULL,
    tracking_mode TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS workout_exercises (
    id TEXT PRIMARY KEY NOT NULL,
    session_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    tracking_mode TEXT NOT NULL,
    sets INTEGER NOT NULL,
    target_reps INTEGER,
    target_duration_sec INTEGER,
    load_kg REAL,
    rest_sec INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (session_id) REFERENCES session_templates(id) ON DELETE CASCADE,
    FOREIGN KEY (exercise_id) REFERENCES exercises(id)
  );

  CREATE TABLE IF NOT EXISTS workout_logs (
    id TEXT PRIMARY KEY NOT NULL,
    session_template_id TEXT,
    program_id TEXT,
    started_at INTEGER NOT NULL,
    completed_at INTEGER,
    status TEXT NOT NULL,
    duration_sec INTEGER,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS set_logs (
    id TEXT PRIMARY KEY NOT NULL,
    workout_log_id TEXT NOT NULL,
    workout_exercise_id TEXT NOT NULL,
    exercise_id TEXT NOT NULL,
    set_number INTEGER NOT NULL,
    status TEXT NOT NULL,
    target_reps INTEGER,
    actual_reps INTEGER,
    reps_delta INTEGER,
    target_duration_sec INTEGER,
    actual_duration_sec INTEGER,
    load_kg REAL,
    rest_extra_sec INTEGER,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (workout_log_id) REFERENCES workout_logs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS session_feedback (
    id TEXT PRIMARY KEY NOT NULL,
    workout_log_id TEXT NOT NULL,
    feel TEXT,
    pain INTEGER,
    pain_exercise_id TEXT,
    comment TEXT,
    skip_reason TEXT,
    created_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (workout_log_id) REFERENCES workout_logs(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS recommendations (
    id TEXT PRIMARY KEY NOT NULL,
    exercise_id TEXT NOT NULL,
    workout_exercise_id TEXT,
    field TEXT NOT NULL,
    current_value REAL NOT NULL,
    proposed_value REAL NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL,
    rule_version TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS sync_queue (
    id TEXT PRIMARY KEY NOT NULL,
    entity_type TEXT NOT NULL,
    entity_local_id TEXT NOT NULL,
    operation TEXT NOT NULL,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT
  );

  CREATE TABLE IF NOT EXISTS active_session (
    id TEXT PRIMARY KEY NOT NULL,
    payload TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );
  `,
  },
  {
    version: 2,
    sql: `
  ALTER TABLE session_templates ADD COLUMN schedule_weekdays TEXT;
  `,
  },
];
