import { useNavigate, useParams } from "react-router-dom"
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
    status === "done" || status === "ok"   ? "text-emerald-400 bg-emerald-400/10" :
    status === "error"                     ? "text-red-400 bg-red-400/10" :
    status === "running"                   ? "text-yellow-400 bg-yellow-400/10" :
                                             "text-gray-400 bg-gray-800"
  return (
    <span className={`text-xs px-2 py-0.5 rounded font-medium ${color}`}>
      {status}
    </span>
  )
}

function AgentTable({ agents }: { agents: AgentRunRow[] }) {
  return (
    <section className="mb-8">
      <h2 className="text-xs uppercase tracking-widest text-gray-500 mb-3 border-b border-gray-800 pb-2">
        Agents
      </h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-500 text-xs border-b border-gray-800">
            <th className="text-left py-2 pr-4 font-normal">Agent</th>
            <th className="text-left py-2 pr-4 font-normal">Status</th>
            <th className="text-right py-2 pr-4 font-normal">Duration</th>
            <th className="text-right py-2 pr-4 font-normal">Iters</th>
            <th className="text-right py-2 pr-4 font-normal">Tokens in</th>
            <th className="text-right py-2 font-normal">Tokens out</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {agents.map((a) => (
            <tr key={a.id} className="hover:bg-gray-900/50">
              <td className="py-2 pr-4 text-gray-200">{a.agent_name}</td>
              <td className="py-2 pr-4"><StatusBadge status={a.status} /></td>
              <td className="py-2 pr-4 text-right text-gray-400">{fmtDur(a.duration_ms)}</td>
              <td className="py-2 pr-4 text-right text-gray-400">{a.llm_iters}</td>
              <td className="py-2 pr-4 text-right text-gray-400">{a.input_tokens?.toLocaleString() ?? "—"}</td>
              <td className="py-2 text-right text-gray-400">{a.output_tokens?.toLocaleString() ?? "—"}</td>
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
      <h2 className="text-xs uppercase tracking-widest text-gray-500 mb-3 border-b border-gray-800 pb-2">
        Tool Calls
      </h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-500 text-xs border-b border-gray-800">
            <th className="text-left py-2 pr-4 font-normal">Agent</th>
            <th className="text-left py-2 pr-4 font-normal">Tool</th>
            <th className="text-right py-2 pr-4 font-normal">Duration</th>
            <th className="text-right py-2 font-normal">Result</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {toolCalls.map((t, i) => (
            <tr key={i} className="hover:bg-gray-900/50">
              <td className="py-2 pr-4 text-gray-400">{t.agent_name}</td>
              <td className="py-2 pr-4 text-gray-200 font-mono">{t.tool_name}</td>
              <td className="py-2 pr-4 text-right text-gray-400">{fmtDur(t.duration_ms)}</td>
              <td className="py-2 text-right">
                <span className={t.success ? "text-emerald-400" : "text-red-400"}>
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
      <h2 className="text-xs uppercase tracking-widest text-gray-500 mb-3 border-b border-gray-800 pb-2">
        LLM Calls
      </h2>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-gray-500 text-xs border-b border-gray-800">
            <th className="text-left py-2 pr-4 font-normal">Agent</th>
            <th className="text-left py-2 pr-4 font-normal">Model</th>
            <th className="text-right py-2 pr-4 font-normal">Iter</th>
            <th className="text-right py-2 pr-4 font-normal">In</th>
            <th className="text-right py-2 pr-4 font-normal">Out</th>
            <th className="text-right py-2 pr-4 font-normal">Duration</th>
            <th className="text-right py-2 font-normal">Finish</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {llmCalls.map((l, i) => (
            <tr key={i} className="hover:bg-gray-900/50">
              <td className="py-2 pr-4 text-gray-400">{l.agent_name}</td>
              <td className="py-2 pr-4 text-gray-300 font-mono text-xs">{l.model}</td>
              <td className="py-2 pr-4 text-right text-gray-500">{l.iteration}</td>
              <td className="py-2 pr-4 text-right text-gray-400">{l.input_tokens?.toLocaleString() ?? "—"}</td>
              <td className="py-2 pr-4 text-right text-gray-400">{l.output_tokens?.toLocaleString() ?? "—"}</td>
              <td className="py-2 pr-4 text-right text-gray-400">{fmtDur(l.duration_ms)}</td>
              <td className="py-2 text-right text-gray-500 text-xs">{l.finish_reason ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default function QueryDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data, isLoading, error } = useQueryDetail(id ?? "")

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-3 flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="text-gray-500 hover:text-gray-300 transition-colors text-sm"
        >
          ← Back
        </button>
        <span className="text-gray-600">|</span>
        <span className="text-gray-400 text-sm font-mono truncate">{id}</span>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-6">
        {isLoading && (
          <div className="space-y-2 animate-pulse">
            <div className="h-8 w-2/3 bg-gray-900 rounded" />
            <div className="h-4 w-1/3 bg-gray-900 rounded" />
          </div>
        )}

        {error && (
          <div className="text-red-400">Failed to load query: {String(error)}</div>
        )}

        {data && (
          <>
            {/* Query summary */}
            <div className="mb-8">
              <div className="flex items-start gap-3 mb-2">
                <StatusBadge status={data.status} />
                {data.symbol && (
                  <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">
                    {data.symbol}
                  </span>
                )}
                <span className="text-gray-500 text-xs">{fmtTime(data.started_at)}</span>
                <span className="text-gray-500 text-xs ml-auto">{fmtDur(data.duration_ms)}</span>
              </div>
              <p className="text-gray-200 text-base leading-relaxed">
                &ldquo;{data.query_text}&rdquo;
              </p>
            </div>

            <AgentTable agents={data.agents} />
            {data.toolCalls?.length > 0 && <ToolTable toolCalls={data.toolCalls} />}
            {data.llmCalls?.length > 0 && <LLMTable llmCalls={data.llmCalls} />}
          </>
        )}
      </main>
    </div>
  )
}
