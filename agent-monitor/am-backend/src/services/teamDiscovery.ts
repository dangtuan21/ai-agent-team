import yaml from 'js-yaml';
import { promises as fs } from 'fs';
import { TeamConfig, AgentTeamsConfig } from '../types/index.js';

export class TeamDiscovery {
  private configDir: string;
  private teams: Map<string, TeamConfig> = new Map();

  constructor(configDir: string) {
    this.configDir = configDir;
  }

  /**
   * Load team configurations from YAML files
   */
  async loadConfigs(): Promise<void> {
    try {
      const configPath = `${this.configDir}/agent-teams.yml`;
      const content = await fs.readFile(configPath, 'utf-8');
      const config = yaml.load(content) as AgentTeamsConfig;

      if (config?.agent_teams) {
        for (const [name, teamConfig] of Object.entries(config.agent_teams)) {
          this.teams.set(name, teamConfig);
          console.log(`Loaded team config: ${name}`);
        }
      }
    } catch (error) {
      console.error('Error loading team configs:', error);
    }
  }

  /**
   * Get team configuration by name
   */
  getTeam(name: string): TeamConfig | undefined {
    return this.teams.get(name);
  }

  /**
   * Get all team configurations
   */
  getAllTeams(): Map<string, TeamConfig> {
    return this.teams;
  }

  /**
   * Check if a team exists
   */
  hasTeam(name: string): boolean {
    return this.teams.has(name);
  }

  /**
   * Get agent names for a team
   */
  getTeamAgents(name: string): string[] {
    const team = this.teams.get(name);
    return team?.agents.map(a => a.name) || [];
  }

  /**
   * Infer team from agent name using naming convention
   * Fallback if config file doesn't exist
   */
  inferTeamFromAgent(agentName: string): string | null {
    // Example: sa-ai-market_data -> sa-ai
    const parts = agentName.split('-');
    if (parts.length >= 2) {
      return parts[0];
    }
    return null;
  }
}
