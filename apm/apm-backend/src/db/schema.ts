import type { Database } from "better-sqlite3";

export function applySchema(db: Database): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS queries (
      id          TEXT PRIMARY KEY,
      query_text  TEXT NOT NULL,
      symbol      TEXT,
      status      TEXT NOT NULL DEFAULT 'running',
      started_at  INTEGER NOT NULL,
      ended_at    INTEGER,
      duration_ms INTEGER
    );

    CREATE TABLE IF NOT EXISTS agent_runs (
      id            TEXT PRIMARY KEY,
      query_id      TEXT NOT NULL REFERENCES queries(id),
      agent_name    TEXT NOT NULL,
      status        TEXT NOT NULL DEFAULT 'pending',
      started_at    INTEGER,
      ended_at      INTEGER,
      duration_ms   INTEGER,
      llm_iters     INTEGER NOT NULL DEFAULT 0,
      input_tokens  INTEGER NOT NULL DEFAULT 0,
      output_tokens INTEGER NOT NULL DEFAULT 0,
      error_msg     TEXT
    );

    CREATE TABLE IF NOT EXISTS tool_calls (
      id          TEXT PRIMARY KEY,
      query_id    TEXT NOT NULL REFERENCES queries(id),
      agent_name  TEXT NOT NULL,
      tool_name   TEXT NOT NULL,
      duration_ms INTEGER,
      success     INTEGER NOT NULL,
      error_msg   TEXT,
      called_at   INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS llm_calls (
      id            TEXT PRIMARY KEY,
      query_id      TEXT NOT NULL,
      agent_name    TEXT NOT NULL,
      model         TEXT NOT NULL,
      iteration     INTEGER,
      input_tokens  INTEGER,
      output_tokens INTEGER,
      duration_ms   INTEGER,
      finish_reason TEXT,
      called_at     INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_agent_runs_query ON agent_runs(query_id);
    CREATE INDEX IF NOT EXISTS idx_tool_calls_query ON tool_calls(query_id);
    CREATE INDEX IF NOT EXISTS idx_llm_calls_query  ON llm_calls(query_id);
    CREATE INDEX IF NOT EXISTS idx_queries_started  ON queries(started_at DESC);
  `);
}
