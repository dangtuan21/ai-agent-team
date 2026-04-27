import { getDb } from "../db/client";

function p95(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil(sorted.length * 0.95) - 1;
  return sorted[Math.max(0, idx)];
}

export function getOverview() {
  const db = getDb();

  const totals = db.prepare(`
    SELECT
      COUNT(*)                                       AS total_queries,
      COUNT(CASE WHEN status = 'ok'    THEN 1 END)  AS successful,
      COUNT(CASE WHEN status = 'error' THEN 1 END)  AS failed,
      COUNT(CASE WHEN status = 'running' THEN 1 END) AS running,
      ROUND(AVG(CASE WHEN status != 'running' THEN duration_ms END), 0) AS avg_duration_ms
    FROM queries
  `).get() as Record<string, number>;

  const tokens = db.prepare(`
    SELECT
      COALESCE(SUM(input_tokens), 0)  AS total_input_tokens,
      COALESCE(SUM(output_tokens), 0) AS total_output_tokens
    FROM agent_runs
  `).get() as Record<string, number>;

  return { ...totals, ...tokens };
}

export function getAgentStats() {
  const db = getDb();

  const agents = ["market_data", "technical", "fundamental", "sentiment", "risk"];

  return agents.map((agent) => {
    const rows = db.prepare(`
      SELECT duration_ms, status, input_tokens, output_tokens
      FROM agent_runs
      WHERE agent_name = ? AND status != 'pending'
    `).all(agent) as Array<{
      duration_ms: number | null;
      status: string;
      input_tokens: number;
      output_tokens: number;
    }>;

    const finished = rows.filter((r) => r.duration_ms !== null);
    const durations = finished.map((r) => r.duration_ms as number);
    const successful = rows.filter((r) => r.status === "done").length;
    const totalTokens = rows.reduce((s, r) => s + r.input_tokens + r.output_tokens, 0);

    const avg = durations.length
      ? Math.round(durations.reduce((s, v) => s + v, 0) / durations.length)
      : 0;

    return {
      agent_name: agent,
      total_runs: rows.length,
      avg_duration_ms: avg,
      p95_duration_ms: p95(durations),
      success_rate: rows.length ? Math.round((successful / rows.length) * 1000) / 10 : 0,
      avg_tokens: rows.length ? Math.round(totalTokens / rows.length) : 0,
    };
  });
}

export function getToolStats() {
  const db = getDb();

  const rows = db.prepare(`
    SELECT
      tool_name,
      COUNT(*)                                      AS total_calls,
      COUNT(CASE WHEN success = 1 THEN 1 END)       AS successful,
      ROUND(AVG(duration_ms), 0)                    AS avg_duration_ms
    FROM tool_calls
    GROUP BY tool_name
    ORDER BY total_calls DESC
  `).all() as Array<{
    tool_name: string;
    total_calls: number;
    successful: number;
    avg_duration_ms: number;
  }>;

  // Compute p95 per tool in JS
  return rows.map((row) => {
    const durations = (db.prepare(
      `SELECT duration_ms FROM tool_calls WHERE tool_name = ? AND duration_ms IS NOT NULL`
    ).all(row.tool_name) as Array<{ duration_ms: number }>).map((r) => r.duration_ms);

    return {
      ...row,
      error_rate: row.total_calls
        ? Math.round(((row.total_calls - row.successful) / row.total_calls) * 1000) / 10
        : 0,
      p95_duration_ms: p95(durations),
    };
  });
}
