export interface AgentStatus {
  agent: string;
  status: 'pending' | 'running' | 'done' | 'timeout' | 'error';
  startedAt?: string;
  elapsed?: number;
  detail?: string;
}

export interface Session {
  session_id: string;
  team: string;
  startedAt: string;
  status: 'processing' | 'waiting' | 'completed' | 'error';
  agents: Record<string, AgentStatus>;
  message?: string;
  endedAt?: string;
  totalDuration?: number;
}

export interface Team {
  name: string;
  orchestrator: string;
  agents: Array<{ name: string; type?: string }>;
}
