import type {
  QueryListResponse,
  QueryDetail,
  OverviewStats,
  AgentStat,
} from "../types"

const BASE = import.meta.env.VITE_API_URL ?? ""

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

export const api = {
  queries: (page = 1, limit = 20, symbol?: string, status?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) })
    if (symbol) params.set("symbol", symbol)
    if (status) params.set("status", status)
    return get<QueryListResponse>(`/api/queries?${params}`)
  },

  queryDetail: (id: string) => get<QueryDetail>(`/api/queries/${id}`),

  statsOverview: () => get<OverviewStats>("/api/stats/overview"),

  statsAgents: () => get<AgentStat[]>("/api/stats/agents"),

  streamUrl: () => `${BASE}/api/stream`,
}
