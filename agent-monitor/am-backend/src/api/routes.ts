import { Router, Request, Response } from 'express';
import { SessionTracker } from '../services/sessionTracker.js';
import { TeamDiscovery } from '../services/teamDiscovery.js';

export function createRoutes(
  sessionTracker: SessionTracker,
  teamDiscovery: TeamDiscovery
): Router {
  const router = Router();

  /**
   * GET /api/teams - List all teams
   */
  router.get('/teams', (req: Request, res: Response) => {
    const teams = teamDiscovery.getAllTeams();
    const teamsArray = Array.from(teams.entries()).map(([name, config]) => ({
      name,
      orchestrator: config.orchestrator,
      agents: config.agents,
    }));
    res.json(teamsArray);
  });

  /**
   * GET /api/teams/:name/sessions - List sessions for a team
   */
  router.get('/teams/:name/sessions', (req: Request, res: Response) => {
    const { name } = req.params;
    const sessions = sessionTracker.getTeamSessions(name);
    res.json(sessions);
  });

  /**
   * GET /api/sessions/:id - Get specific session
   */
  router.get('/sessions/:id', (req: Request, res: Response) => {
    const { id } = req.params;
    const session = sessionTracker.getSession(id);
    if (!session) {
      res.status(404).json({ error: 'Session not found' });
      return;
    }
    res.json(session);
  });

  /**
   * GET /api/sessions - Get all sessions
   */
  router.get('/sessions', (req: Request, res: Response) => {
    const sessions = sessionTracker.getAllSessions();
    res.json(sessions);
  });

  /**
   * GET /api/config - Get monitoring configuration
   */
  router.get('/config', (req: Request, res: Response) => {
    res.json({
      teams: Array.from(teamDiscovery.getAllTeams().keys()),
      logDirs: process.env.LOG_DIRS?.split(',') || [],
      configDir: process.env.CONFIG_DIR || '',
    });
  });

  return router;
}
