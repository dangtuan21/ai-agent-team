import { Session, AgentStatus, LogEntry } from '../types/index.js';
import { TeamDiscovery } from '../services/teamDiscovery.js';

export class SessionTracker {
  private sessions: Map<string, Session> = new Map();
  private teamDiscovery: TeamDiscovery;

  constructor(teamDiscovery: TeamDiscovery) {
    this.teamDiscovery = teamDiscovery;
  }

  /**
   * Process a log entry and update session state
   */
  async processLogEntry(entry: LogEntry): Promise<void> {
    const { session_id, team, agent, status, message, query, tokenInput, tokenOutput, tokenCost } = entry;

    // Skip entries with unknown session_id
    if (session_id === 'unknown' || !session_id) {
      return;
    }

    // Get or create session
    let session = this.sessions.get(session_id);
    if (!session) {
      session = {
        session_id,
        team,
        startedAt: new Date(entry.timestamp),
        status: 'processing',
        agents: {},
        message: query || message,
        tokenMetrics: {
          totalInputTokens: 0,
          totalOutputTokens: 0,
          totalCost: 0,
          agentBreakdown: {},
        },
      };
      this.sessions.set(session_id, session);
    } else if (query && !session.message) {
      // Update session message if query is available
      session.message = query;
    }

    // Accumulate token metrics if present
    if (tokenInput !== undefined && tokenOutput !== undefined) {
      if (!session.tokenMetrics) {
        session.tokenMetrics = {
          totalInputTokens: 0,
          totalOutputTokens: 0,
          totalCost: 0,
          agentBreakdown: {},
        };
      }

      // Update totals
      session.tokenMetrics.totalInputTokens += tokenInput;
      session.tokenMetrics.totalOutputTokens += tokenOutput;

      // If agent is known, update agent breakdown and agent status
      if (agent) {
        if (!session.tokenMetrics.agentBreakdown[agent]) {
          session.tokenMetrics.agentBreakdown[agent] = { input: 0, output: 0, cost: 0 };
        }
        session.tokenMetrics.agentBreakdown[agent].input += tokenInput;
        session.tokenMetrics.agentBreakdown[agent].output += tokenOutput;
        if (tokenCost) {
          session.tokenMetrics.agentBreakdown[agent].cost += parseFloat(tokenCost.replace('$', ''));
        }

        // Update agent status with token metrics
        if (!session.agents[agent]) {
          session.agents[agent] = {
            agent,
            status: 'pending',
          };
        }
        if (!session.agents[agent].tokenInput) {
          session.agents[agent].tokenInput = 0;
        }
        if (!session.agents[agent].tokenOutput) {
          session.agents[agent].tokenOutput = 0;
        }
        session.agents[agent].tokenInput += tokenInput;
        session.agents[agent].tokenOutput += tokenOutput;
      }

      // Update total cost if provided
      if (tokenCost) {
        session.tokenMetrics.totalCost += parseFloat(tokenCost.replace('$', ''));
      }
    }

    // Update agent status
    if (agent) {
      // Initialize agent if not exists
      if (!session.agents[agent]) {
        session.agents[agent] = {
          agent,
          status: 'pending',
          startedAt: undefined,
          elapsed: undefined,
        };
      }

      // Status priority: error > done > timeout > running > pending
      const statusPriority = {
        'error': 5,
        'done': 4,
        'timeout': 3,
        'running': 2,
        'pending': 1,
      };

      const currentPriority = statusPriority[session.agents[agent].status] || 0;
      const newPriority = statusPriority[status] || 0;

      if (newPriority >= currentPriority) {
        session.agents[agent].status = status;
        if (status === 'running') {
          if (!session.agents[agent].startedAt) {
            session.agents[agent].startedAt = new Date(entry.timestamp);
          }
        } else if (status === 'done' || status === 'error' || status === 'timeout') {
          if (session.agents[agent].startedAt) {
            const started = new Date(session.agents[agent].startedAt).getTime();
            const now = new Date(entry.timestamp).getTime();
            session.agents[agent].elapsed = (now - started) / 1000;
          }
        }
      }
    }

    // Update session status based on agent statuses
    session.status = this.calculateSessionStatus(session);

    // Check if session is complete
    if (session.status === 'completed' || session.status === 'error') {
      session.endedAt = new Date(entry.timestamp);
      session.totalDuration = (session.endedAt.getTime() - session.startedAt.getTime()) / 1000;
    }
  }

  /**
   * Calculate session status from agent statuses
   */
  private calculateSessionStatus(session: Session): 'processing' | 'waiting' | 'completed' | 'error' {
    const agentStatuses = Object.values(session.agents).map(a => a.status);

    if (agentStatuses.some(s => s === 'error')) {
      return 'error';
    }
    if (agentStatuses.some(s => s === 'running')) {
      return 'processing';
    }
    if (agentStatuses.some(s => s === 'pending')) {
      return 'waiting';
    }
    if (agentStatuses.every(s => s === 'done')) {
      return 'completed';
    }
    return 'waiting';
  }

  /**
   * Get session by ID
   */
  getSession(session_id: string): Session | undefined {
    const session = this.sessions.get(session_id);
    if (session) {
      return {
        ...session,
        agents: this.filterAgents(session.agents),
      };
    }
    return undefined;
  }

  /**
   * Get all sessions for a team
   */
  getTeamSessions(team: string): Session[] {
    return Array.from(this.sessions.values())
      .filter(s => s.team === team && !s.session_id.startsWith('2026-'))
      .map(session => ({
        ...session,
        agents: this.filterAgents(session.agents),
      }))
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  }

  /**
   * Get all sessions
   */
  getAllSessions(): Session[] {
    return Array.from(this.sessions.values())
      .filter(s => !s.session_id.startsWith('2026-'))
      .map(session => ({
        ...session,
        agents: this.filterAgents(session.agents),
      }))
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  }

  /**
   * Filter out unknown agents
   */
  private filterAgents(agents: Record<string, AgentStatus>): Record<string, AgentStatus> {
    const filtered: Record<string, AgentStatus> = {};
    for (const [key, agent] of Object.entries(agents)) {
      if (key !== 'unknown' && !key.startsWith('_')) {
        filtered[key] = agent;
      }
    }
    return filtered;
  }

  /**
   * Prune old sessions from memory (keep last 100)
   */
  pruneOldSessions(): void {
    if (this.sessions.size > 100) {
      const sessions = Array.from(this.sessions.entries())
        .sort((a, b) => b[1].startedAt.getTime() - a[1].startedAt.getTime());
      
      for (let i = 100; i < sessions.length; i++) {
        this.sessions.delete(sessions[i][0]);
      }
    }
  }
}
