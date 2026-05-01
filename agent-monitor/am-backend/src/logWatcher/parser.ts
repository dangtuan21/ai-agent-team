import { LogEntry, LogPattern } from '../types/index.js';

export class LogParser {
  private patterns: LogPattern[];
  private defaultStatus: string = 'pending';

  constructor(patterns: LogPattern[] = []) {
    this.patterns = patterns;
  }

  /**
   * Parse a log line - attempts JSON first, falls back to regex
   */
  parse(line: string, team?: string): LogEntry | null {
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
    return this.parseWithRegex(line, team);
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
  private parseWithRegex(line: string, team?: string): LogEntry | null {
    let agent: string | null = null;
    let status: 'pending' | 'running' | 'done' | 'timeout' | 'error' = this.defaultStatus as any;
    let session_id: string | null = null;
    let query: string | null = null;
    let tokenInput: number | null = null;
    let tokenOutput: number | null = null;
    let tokenCost: string | null = null;

    // Try each pattern from team config - accumulate info across all matches
    for (const patternConfig of this.patterns) {
      try {
        const pattern = new RegExp(patternConfig.pattern, 'i');
        const match = line.match(pattern);
        if (match) {
          // Extract agent if pattern has agent group
          if (patternConfig.agentGroup !== undefined && match[patternConfig.agentGroup]) {
            agent = match[patternConfig.agentGroup];
          }

          // Extract status if pattern has status group
          if (patternConfig.statusGroup !== undefined && match[patternConfig.statusGroup]) {
            const statusText = match[patternConfig.statusGroup].toLowerCase();
            // Use status mapping if provided
            if (patternConfig.statusMapping && patternConfig.statusMapping[statusText]) {
              status = patternConfig.statusMapping[statusText] as any;
            } else {
              status = statusText as any;
            }
          }

          // Extract session_id if pattern has session group
          if (patternConfig.sessionGroup !== undefined && match[patternConfig.sessionGroup]) {
            session_id = match[patternConfig.sessionGroup];
          }

          // Extract query if pattern has query group
          if (patternConfig.queryGroup !== undefined && match[patternConfig.queryGroup]) {
            query = match[patternConfig.queryGroup];
          }

          // Extract token metrics
          if (patternConfig.tokenInputGroup !== undefined && match[patternConfig.tokenInputGroup]) {
            tokenInput = parseInt(match[patternConfig.tokenInputGroup], 10);
          }
          if (patternConfig.tokenOutputGroup !== undefined && match[patternConfig.tokenOutputGroup]) {
            tokenOutput = parseInt(match[patternConfig.tokenOutputGroup], 10);
          }
          if (patternConfig.tokenCostGroup !== undefined && match[patternConfig.tokenCostGroup]) {
            tokenCost = match[patternConfig.tokenCostGroup];
          }
        }
      } catch (e) {
        console.error(`Invalid pattern ${patternConfig.name}:`, e);
      }
    }

    // Require at least agent or session_id to create a log entry
    // This allows patterns to accumulate info across multiple matches
    if (!agent && !session_id && !query) return null;

    // For regex parsing, we may not have all fields
    // Return partial log entry
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level: 'INFO',
      team: team || 'unknown',
      session_id: session_id || undefined, // Don't use default "unknown"
      agent: agent || undefined,
      status,
      message: line,
      query: query || undefined,
    };

    // Add token metrics if present
    if (tokenInput !== null) entry.tokenInput = tokenInput;
    if (tokenOutput !== null) entry.tokenOutput = tokenOutput;
    if (tokenCost !== null) entry.tokenCost = tokenCost;

    return entry;
  }

  /**
   * Set custom log patterns
   */
  setPatterns(patterns: LogPattern[]): void {
    this.patterns = patterns;
  }
}
