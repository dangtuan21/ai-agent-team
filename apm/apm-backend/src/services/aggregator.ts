import { Query, AgentRun, ToolCall } from "../db/schema";
import { getDb } from "../db/client";

function p95(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.ceil(sorted.length * 0.95) - 1;
  return sorted[Math.max(0, idx)];
}

export async function getOverview() {
  await getDb();

  const totalQueries = await Query.countDocuments();
  const successful = await Query.countDocuments({ status: "ok" });
  const failed = await Query.countDocuments({ status: "error" });
  const running = await Query.countDocuments({ status: "running" });

  const completedQueries = await Query.find({ status: { $ne: "running" } }).select("durationMs").lean();
  const avgDuration = completedQueries.length > 0
    ? Math.round(completedQueries.reduce((sum: number, q: any) => sum + (q.durationMs || 0), 0) / completedQueries.length)
    : 0;

  const agentRuns = await AgentRun.find().select("inputTokens outputTokens").lean();
  const totalInputTokens = agentRuns.reduce((sum: number, r: any) => sum + (r.inputTokens || 0), 0);
  const totalOutputTokens = agentRuns.reduce((sum: number, r: any) => sum + (r.outputTokens || 0), 0);

  return {
    total_queries: totalQueries,
    successful,
    failed,
    running,
    avg_duration_ms: avgDuration,
    total_input_tokens: totalInputTokens,
    total_output_tokens: totalOutputTokens
  };
}

export async function getAgentStats() {
  await getDb();

  const agents = ["market_data", "technical", "fundamental", "sentiment", "risk"];

  return Promise.all(agents.map(async (agent) => {
    const rows = await AgentRun.find({ agentName: agent, status: { $ne: "pending" } })
      .select("durationMs status inputTokens outputTokens")
      .lean();

    const finished = rows.filter((r: any) => r.durationMs !== null);
    const durations = finished.map((r: any) => r.durationMs as number);
    const successful = rows.filter((r: any) => r.status === "done").length;
    const totalTokens = rows.reduce((s: number, r: any) => s + (r.inputTokens || 0) + (r.outputTokens || 0), 0);

    const avg = durations.length
      ? Math.round(durations.reduce((s: number, v: number) => s + v, 0) / durations.length)
      : 0;

    return {
      agent_name: agent,
      total_runs: rows.length,
      avg_duration_ms: avg,
      p95_duration_ms: p95(durations),
      success_rate: rows.length ? Math.round((successful / rows.length) * 1000) / 10 : 0,
      avg_tokens: rows.length ? Math.round(totalTokens / rows.length) : 0,
    };
  }));
}

export async function getToolStats() {
  await getDb();

  const toolNames = await ToolCall.distinct("toolName");

  return Promise.all(toolNames.map(async (toolName: string) => {
    const toolCalls = await ToolCall.find({ toolName }).select("durationMs success").lean();
    const totalCalls = toolCalls.length;
    const successful = toolCalls.filter((t: any) => t.success).length;
    const durations = toolCalls.filter((t: any) => t.durationMs !== null).map((t: any) => t.durationMs as number);
    const avgDuration = durations.length > 0
      ? Math.round(durations.reduce((sum: number, d: number) => sum + d, 0) / durations.length)
      : 0;

    return {
      tool_name: toolName,
      total_calls: totalCalls,
      successful,
      avg_duration_ms: avgDuration,
      error_rate: totalCalls ? Math.round(((totalCalls - successful) / totalCalls) * 1000) / 10 : 0,
      p95_duration_ms: p95(durations),
    };
  })).then((stats) => stats.sort((a: any, b: any) => b.total_calls - a.total_calls));
}
