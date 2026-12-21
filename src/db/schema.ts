export const SQLITE_SCHEMA_VERSION = 9;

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
  {
    // Every hot query joins or filters on these columns; without indexes they
    // were full table scans that grow with training history.
    version: 3,
    sql: `
  CREATE INDEX IF NOT EXISTS idx_set_logs_workout_log ON set_logs(workout_log_id);
  CREATE INDEX IF NOT EXISTS idx_set_logs_exercise ON set_logs(exercise_id, status);
  CREATE INDEX IF NOT EXISTS idx_workout_exercises_session ON workout_exercises(session_id, sort_order);
  CREATE INDEX IF NOT EXISTS idx_workout_exercises_exercise ON workout_exercises(exercise_id);
  CREATE INDEX IF NOT EXISTS idx_session_templates_program ON session_templates(program_id, sort_order);
  CREATE INDEX IF NOT EXISTS idx_workout_logs_status_started ON workout_logs(status, started_at);
  CREATE INDEX IF NOT EXISTS idx_workout_logs_status_completed ON workout_logs(status, completed_at);
  CREATE INDEX IF NOT EXISTS idx_recommendations_status ON recommendations(status, exercise_id);
  CREATE INDEX IF NOT EXISTS idx_session_feedback_log ON session_feedback(workout_log_id);
  CREATE INDEX IF NOT EXISTS idx_sync_queue_entity ON sync_queue(entity_type, entity_local_id);
  `,
  },
  {
    // Program-level weekly vs rotation; infer from existing session weekdays.
    version: 4,
    sql: `
  ALTER TABLE programs ADD COLUMN schedule_mode TEXT NOT NULL DEFAULT 'rotation';

  UPDATE programs
  SET schedule_mode = 'weekly'
  WHERE id IN (
    SELECT DISTINCT program_id FROM session_templates
    WHERE schedule_weekdays IS NOT NULL
      AND schedule_weekdays != ''
      AND schedule_weekdays != '[]'
  );

  UPDATE session_templates
  SET schedule_weekdays = NULL
  WHERE program_id IN (
    SELECT id FROM programs WHERE schedule_mode = 'rotation'
  );
  `,
  },
  {
    version: 5,
    sql: `
  CREATE TABLE IF NOT EXISTS schedule_entries (
    id TEXT PRIMARY KEY NOT NULL,
    session_template_id TEXT NOT NULL,
    planned_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'planned',
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (session_template_id) REFERENCES session_templates(id) ON DELETE CASCADE
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_schedule_entries_session_date
    ON schedule_entries(session_template_id, planned_date);
  CREATE INDEX IF NOT EXISTS idx_schedule_entries_date_status
    ON schedule_entries(planned_date, status);
  `,
  },
  {
    // Unlocked badges only; XP, levels and mastery are derived from set history.
    version: 6,
    sql: `
  CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY NOT NULL,
    unlocked_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1
  );
  `,
  },
  {
    // Repair: some dev databases were stamped version 5 without ever getting
    // schedule_entries. Everything here is idempotent.
    version: 7,
    sql: `
  CREATE TABLE IF NOT EXISTS schedule_entries (
    id TEXT PRIMARY KEY NOT NULL,
    session_template_id TEXT NOT NULL,
    planned_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'planned',
    updated_at INTEGER NOT NULL,
    dirty INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (session_template_id) REFERENCES session_templates(id) ON DELETE CASCADE
  );

  CREATE UNIQUE INDEX IF NOT EXISTS idx_schedule_entries_session_date
    ON schedule_entries(session_template_id, planned_date);
  CREATE INDEX IF NOT EXISTS idx_schedule_entries_date_status
    ON schedule_entries(planned_date, status);
  `,
  },
  {
    // Session warm-up section: workout exercises + denormalized set logs.
    version: 8,
    sql: `
  ALTER TABLE workout_exercises ADD COLUMN section TEXT NOT NULL DEFAULT 'main';
  ALTER TABLE set_logs ADD COLUMN section TEXT NOT NULL DEFAULT 'main';
  `,
  },
  {
    // Warm-up is configured on the session; moves are generated at start.
    version: 9,
    sql: `
  ALTER TABLE session_templates ADD COLUMN warmup_enabled INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE session_templates ADD COLUMN warmup_duration_min INTEGER NOT NULL DEFAULT 5;
  ALTER TABLE session_templates ADD COLUMN warmup_type TEXT NOT NULL DEFAULT 'full';
  ALTER TABLE session_templates ADD COLUMN warmup_band INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE session_templates ADD COLUMN warmup_rope INTEGER NOT NULL DEFAULT 0;
  `,
  },
];
