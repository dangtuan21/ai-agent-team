import { Session, AgentStatus, LogEntry } from '../types/index.js';
import { TeamDiscovery } from './teamDiscovery.js';
import mongodb from '../db/mongodb.js';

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
    const { session_id, team, agent, status } = entry;

    // Get or create session
    let session = this.sessions.get(session_id);
    if (!session) {
      session = {
        session_id,
        team,
        startedAt: new Date(entry.timestamp),
        status: 'waiting',
        agents: {},
      };
      
      // Initialize agents from team config
      const teamAgents = this.teamDiscovery.getTeamAgents(team);
      for (const agentName of teamAgents) {
        session.agents[agentName] = {
          agent: agentName,
          status: 'pending',
        };
      }
      
      this.sessions.set(session_id, session);
      await this.saveSession(session);
    }

    // Update agent status
    if (session.agents[agent]) {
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

    await this.saveSession(session);
    await this.saveAgentEvent(entry);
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
    return this.sessions.get(session_id);
  }

  /**
   * Get all sessions for a team
   */
  getTeamSessions(team: string): Session[] {
    return Array.from(this.sessions.values())
      .filter(s => s.team === team && !s.session_id.startsWith('2026-'))
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  }

  /**
   * Get all sessions
   */
  getAllSessions(): Session[] {
    return Array.from(this.sessions.values())
      .filter(s => !s.session_id.startsWith('2026-'))
      .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
  }

  /**
   * Save session to MongoDB
   */
  private async saveSession(session: Session): Promise<void> {
    try {
      const { Session: SessionModel } = mongodb.models;
      await SessionModel.findOneAndUpdate(
        { session_id: session.session_id },
        session,
        { upsert: true, new: true }
      );
    } catch (error) {
      console.error('Error saving session to MongoDB:', error);
    }
  }

  /**
   * Save agent event to MongoDB
   */
  private async saveAgentEvent(entry: LogEntry): Promise<void> {
    try {
      const { AgentEvent } = mongodb.models;
      await AgentEvent.create({
        session_id: entry.session_id,
        team: entry.team,
        agent: entry.agent,
        status: entry.status,
        timestamp: new Date(entry.timestamp),
        detail: entry.message,
      });
    } catch (error) {
      console.error('Error saving agent event to MongoDB:', error);
    }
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
