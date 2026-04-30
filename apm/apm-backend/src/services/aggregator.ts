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
    totalQueries: totalQueries,
    successful,
    failed,
    running,
    avgDurationMs: avgDuration,
    totalInputTokens: totalInputTokens,
    totalOutputTokens: totalOutputTokens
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
      agentName: agent,
      totalRuns: rows.length,
      avgDurationMs: avg,
      p95DurationMs: p95(durations),
      successRate: rows.length ? Math.round((successful / rows.length) * 1000) / 10 : 0,
      avgTokens: rows.length ? Math.round(totalTokens / rows.length) : 0,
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
      toolName: toolName,
      totalCalls: totalCalls,
      successful,
      avgDurationMs: avgDuration,
      errorRate: totalCalls ? Math.round(((totalCalls - successful) / totalCalls) * 1000) / 10 : 0,
      p95DurationMs: p95(durations),
    };
  })).then((stats) => stats.sort((a: any, b: any) => b.totalCalls - a.totalCalls));
}
