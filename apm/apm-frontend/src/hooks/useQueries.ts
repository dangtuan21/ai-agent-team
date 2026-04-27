import { useQuery } from "@tanstack/react-query"
import { api } from "../api/client"

export function useOverviewStats() {
  return useQuery({
    queryKey: ["stats", "overview"],
    queryFn: api.statsOverview,
    refetchInterval: 30_000,
  })
}

export function useRecentQueries() {
  return useQuery({
    queryKey: ["queries", "recent"],
    queryFn: () => api.queries(1, 20),
  })
}

export function useQueryDetail(id: string) {
  return useQuery({
    queryKey: ["queries", id],
    queryFn: () => api.queryDetail(id),
    enabled: !!id,
  })
}

export function useAgentStats() {
  return useQuery({
    queryKey: ["stats", "agents"],
    queryFn: api.statsAgents,
    refetchInterval: 30_000,
  })
}
