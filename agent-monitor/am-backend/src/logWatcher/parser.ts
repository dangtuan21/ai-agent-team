import { LogEntry } from '../types/index.js';

export class LogParser {
  private patterns: Record<string, RegExp>;

  constructor() {
    // Default regex patterns for non-JSON logs
    this.patterns = {
      // SA-AI format: [LEVEL] agent.{agent_name} — {status} | ...
      saAiAgent: /\[INFO\] agent\.(\w+) — (\w+)/i,
      saAiAgentDebug: /\[DEBUG\] agent\.(\w+)/i,
      // Generic patterns
      agentStart: /agent (\w+) started/i,
      agentRunning: /agent (\w+) running/i,
      agentDone: /agent (\w+) done/i,
      agentError: /agent (\w+) error/i,
      sessionStart: /session (\w+) started/i,
    };
  }

  /**
   * Parse a log line - attempts JSON first, falls back to regex
   */
  parse(line: string): LogEntry | null {
    line = line.trim();
    if (!line) return null;

    // Try JSON parsing first
    try {
      const json = JSON.parse(line);
      if (this.isValidJsonLog(json)) {
        return {
          timestamp: json.timestamp || new Date().toISOString(),
          level: json.level || 'INFO',
          team: json.team,
          session_id: json.session_id,
          agent: json.agent,
          status: json.status,
          message: json.message || '',
          ...json, // Include any additional fields
        };
      }
    } catch (e) {
      // Not JSON, continue to regex parsing
    }

    // Fallback to regex parsing
    return this.parseWithRegex(line);
  }

  /**
   * Validate that JSON log has required fields
   */
  private isValidJsonLog(json: any): boolean {
    return json.team && json.session_id && json.agent && json.status;
  }

  /**
   * Parse log line using regex patterns
   */
  private parseWithRegex(line: string): LogEntry | null {
    // Try to extract information using regex patterns
    let agent: string | null = null;
    let status: 'pending' | 'running' | 'done' | 'timeout' | 'error' = 'pending';
    let symbol: string | null = null;

    for (const [key, pattern] of Object.entries(this.patterns)) {
      const match = line.match(pattern);
      if (match) {
        if (key === 'saAiAgent') {
          // SA-AI format: [INFO] agent.{agent_name} — {status} | symbol={symbol}
          agent = match[1];
          const statusText = match[2].toLowerCase();
          if (statusText === 'done') status = 'done';
          else if (statusText === 'running' || statusText === 'starting') status = 'running';
          else if (statusText === 'error' || statusText === 'failed') status = 'error';
          
          // Extract symbol if present
          const symbolMatch = line.match(/symbol=(\w+)/);
          if (symbolMatch) symbol = symbolMatch[1];
          break;
        } else if (key === 'saAiAgentDebug') {
          // SA-AI debug format: [DEBUG] agent.{agent_name}
          agent = match[1];
          status = 'running';
          const symbolMatch = line.match(/symbol=(\w+)/);
          if (symbolMatch) symbol = symbolMatch[1];
          break;
        } else {
          // Generic patterns
          agent = match[1];
          if (key.includes('Running')) status = 'running';
          else if (key.includes('Done')) status = 'done';
          else if (key.includes('Error')) status = 'error';
          break;
        }
      }
    }

    if (!agent) return null;

    // Only create log entry if we have a symbol (valid session)
    // Without a symbol, we can't track which session this belongs to
    if (!symbol) return null;

    // Generate session_id from symbol
    const session_id = symbol;

    // For regex parsing, we may not have all fields
    // Return partial log entry
    return {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      team: 'sa-ai', // Default to sa-ai for now
      session_id,
      agent,
      status,
      message: line,
    };
  }

  /**
   * Set custom regex patterns
   */
  setPatterns(patterns: Record<string, RegExp>): void {
    this.patterns = { ...this.patterns, ...patterns };
  }
}
