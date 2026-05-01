export interface LogEntry {
  timestamp: string;
  level: string;
  team: string;
  session_id?: string;
  agent?: string;
  status: 'pending' | 'running' | 'done' | 'timeout' | 'error';
  message: string;
  query?: string;
  [key: string]: any; // Allow additional fields
}

export interface AgentStatus {
  agent: string;
  status: 'pending' | 'running' | 'done' | 'timeout' | 'error';
  startedAt?: Date;
  elapsed?: number;
  detail?: string;
}

export interface Session {
  session_id: string;
  team: string;
  startedAt: Date;
  status: 'processing' | 'waiting' | 'completed' | 'error';
  agents: Record<string, AgentStatus>;
  message?: string;
  endedAt?: Date;
  totalDuration?: number;
}

export interface LogPattern {
  name: string;
  pattern: string;
  agentGroup?: number;
  statusGroup?: number;
  sessionGroup?: number;
  queryGroup?: number;
  statusMapping?: Record<string, string>;
}

export interface TeamConfig {
  name: string;
  orchestrator: string;
  agents: Array<{ name: string; type?: string }>;
  logPatterns?: LogPattern[];
}

export interface AgentTeamsConfig {
  agent_teams: Record<string, TeamConfig>;
}

export interface SSEEvent {
  type: 'session_update' | 'agent_status' | 'team_discovered' | 'connection';
  data: any;
}
