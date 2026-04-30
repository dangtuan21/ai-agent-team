import { useQueryDetail } from "../hooks/useQueries"
import type { AgentRunRow, ToolCallRow, LLMCallRow } from "../types"

function fmtDur(ms: number | null | undefined) {
  if (ms == null) return "—"
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms}ms`
}

function fmtTime(ts: number) {
  return new Date(ts).toLocaleTimeString([], {
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  })
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === "done" || status === "ok"  ? "text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-400/10" :
    status === "error"                    ? "text-red-600 bg-red-50 dark:text-red-400 dark:bg-red-400/10" :
    status === "running"                  ? "text-yellow-600 bg-yellow-50 dark:text-yellow-400 dark:bg-yellow-400/10" :
                                            "text-gray-500 bg-gray-100 dark:text-gray-400 dark:bg-gray-800"
  return (
    <span className={`text-xs px-2 py-0.5 rounded font-medium ${color}`}>
      {status}
    </span>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-xs uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-3 border-b border-gray-200 dark:border-gray-800 pb-2">
      {children}
    </h3>
  )
}

function AgentTable({ agents }: { agents: AgentRunRow[] }) {
  return (
    <section className="mb-8">
      <SectionTitle>Agents</SectionTitle>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-gray-400 dark:text-gray-600 border-b border-gray-200 dark:border-gray-800">
            <th className="text-left py-1.5 pr-3 font-normal">Agent</th>
            <th className="text-left py-1.5 pr-3 font-normal">Status</th>
            <th className="text-right py-1.5 pr-3 font-normal">Duration</th>
            <th className="text-right py-1.5 pr-3 font-normal">Iters</th>
            <th className="text-right py-1.5 pr-3 font-normal">Tokens in</th>
            <th className="text-right py-1.5 font-normal">Tokens out</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800/40">
          {agents.map((a) => (
            <tr key={a.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/40">
              <td className="py-1.5 pr-3 text-gray-800 dark:text-gray-200">{a.agent_name}</td>
              <td className="py-1.5 pr-3"><StatusBadge status={a.status} /></td>
              <td className="py-1.5 pr-3 text-right text-gray-500 dark:text-gray-400">{fmtDur(a.duration_ms)}</td>
              <td className="py-1.5 pr-3 text-right text-gray-400 dark:text-gray-500">{a.llm_iters}</td>
              <td className="py-1.5 pr-3 text-right text-gray-500 dark:text-gray-400">{a.input_tokens?.toLocaleString() ?? "—"}</td>
              <td className="py-1.5 text-right text-gray-500 dark:text-gray-400">{a.output_tokens?.toLocaleString() ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function ToolTable({ toolCalls }: { toolCalls: ToolCallRow[] }) {
  return (
    <section className="mb-8">
      <SectionTitle>Tool Calls</SectionTitle>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-gray-400 dark:text-gray-600 border-b border-gray-200 dark:border-gray-800">
            <th className="text-left py-1.5 pr-3 font-normal">Agent</th>
            <th className="text-left py-1.5 pr-3 font-normal">Tool</th>
            <th className="text-right py-1.5 pr-3 font-normal">Duration</th>
            <th className="text-right py-1.5 font-normal">Result</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800/40">
          {toolCalls.map((t, i) => (
            <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-900/40">
              <td className="py-1.5 pr-3 text-gray-400 dark:text-gray-500">{t.agent_name}</td>
              <td className="py-1.5 pr-3 text-gray-800 dark:text-gray-200 font-mono">{t.tool_name}</td>
              <td className="py-1.5 pr-3 text-right text-gray-500 dark:text-gray-400">{fmtDur(t.duration_ms)}</td>
              <td className="py-1.5 text-right">
                <span className={t.success ? "text-emerald-500 dark:text-emerald-400" : "text-red-500 dark:text-red-400"}>
                  {t.success ? "✓" : "✗"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

function LLMTable({ llmCalls }: { llmCalls: LLMCallRow[] }) {
  return (
    <section>
      <SectionTitle>LLM Calls</SectionTitle>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-gray-400 dark:text-gray-600 border-b border-gray-200 dark:border-gray-800">
            <th className="text-left py-1.5 pr-3 font-normal">Agent</th>
            <th className="text-left py-1.5 pr-3 font-normal">Model</th>
            <th className="text-right py-1.5 pr-3 font-normal">Iter</th>
            <th className="text-right py-1.5 pr-3 font-normal">In</th>
            <th className="text-right py-1.5 pr-3 font-normal">Out</th>
            <th className="text-right py-1.5 pr-3 font-normal">Dur</th>
            <th className="text-right py-1.5 font-normal">Finish</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 dark:divide-gray-800/40">
          {llmCalls.map((l, i) => (
            <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-900/40">
              <td className="py-1.5 pr-3 text-gray-400 dark:text-gray-500">{l.agent_name}</td>
              <td className="py-1.5 pr-3 text-gray-500 dark:text-gray-400 font-mono truncate max-w-[120px]">{l.model}</td>
              <td className="py-1.5 pr-3 text-right text-gray-400 dark:text-gray-600">{l.iteration}</td>
              <td className="py-1.5 pr-3 text-right text-gray-500 dark:text-gray-400">{l.input_tokens?.toLocaleString() ?? "—"}</td>
              <td className="py-1.5 pr-3 text-right text-gray-500 dark:text-gray-400">{l.output_tokens?.toLocaleString() ?? "—"}</td>
              <td className="py-1.5 pr-3 text-right text-gray-500 dark:text-gray-400">{fmtDur(l.duration_ms)}</td>
              <td className="py-1.5 text-right text-gray-400 dark:text-gray-600">{l.finish_reason ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

interface Props {
  queryId: string | null
}

export default function DetailPanel({ queryId }: Props) {
  const { data, isLoading, error } = useQueryDetail(queryId ?? "")

  if (!queryId) {
    return (
      <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-700 text-sm">
        Select a query to see details
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="p-6 space-y-3 animate-pulse">
        <div className="h-5 w-2/3 bg-gray-100 dark:bg-gray-900 rounded" />
        <div className="h-3 w-1/3 bg-gray-100 dark:bg-gray-900 rounded" />
        <div className="h-32 bg-gray-100 dark:bg-gray-900 rounded mt-6" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="p-6 text-red-500 dark:text-red-400 text-sm">
        Failed to load query details.
      </div>
    )
  }

  return (
    <div className="p-6 overflow-y-auto h-full">
      {/* Summary */}
      <div className="mb-6">
        <div className="flex items-center gap-2 flex-wrap mb-2">
          <StatusBadge status={data.status} />
          {data.symbol && (
            <span className="text-xs text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
              {data.symbol}
            </span>
          )}
          <span className="text-gray-400 dark:text-gray-600 text-xs">{fmtTime(data.started_at)}</span>
          <span className="text-gray-400 dark:text-gray-600 text-xs ml-auto">{fmtDur(data.duration_ms)}</span>
        </div>
        <p className="text-gray-700 dark:text-gray-200 text-sm leading-relaxed">
          &ldquo;{data.query_text}&rdquo;
        </p>
      </div>

      <AgentTable agents={data.agents} />
      {data.toolCalls?.length > 0 && <ToolTable toolCalls={data.toolCalls} />}
      {data.llmCalls?.length > 0 && <LLMTable llmCalls={data.llmCalls} />}
    </div>
  )
}
