import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { MongoDB } from './db/mongodb.js';
import { LogWatcher } from './logWatcher/watcher.js';
import { TeamDiscovery } from './services/teamDiscovery.js';
import { SessionTracker } from './services/sessionTracker.js';
import { SSEServer } from './sse/server.js';
import { createRoutes } from './api/routes.js';
import { LogEntry } from './types/index.js';

const PORT = process.env.PORT || 4040;
const MONGODB_URL = process.env.MONGODB_URL || 'mongodb://localhost:27017/am';
const LOG_DIRS = (process.env.LOG_DIRS || '/logs').split(',');
const CONFIG_DIR = process.env.CONFIG_DIR || './config';

async function startServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Initialize services
  const mongodb = MongoDB.getInstance();
  await mongodb.connect(MONGODB_URL);

  const teamDiscovery = new TeamDiscovery(CONFIG_DIR);
  await teamDiscovery.loadConfigs();

  const sessionTracker = new SessionTracker(teamDiscovery);
  const sseServer = new SSEServer();
  
  // Get patterns from first team (for now - could be per-directory)
  const allTeams = Array.from(teamDiscovery.getAllTeams().values());
  const patterns = allTeams.length > 0 ? (allTeams[0].logPatterns || []) : [];
  const teamName = allTeams.length > 0 ? allTeams[0].name : undefined;
  const logWatcher = new LogWatcher(LOG_DIRS, patterns, teamName);

  // Setup log entry handler
  logWatcher.onLogEntry(async (entry: LogEntry) => {
    await sessionTracker.processLogEntry(entry);

    // Broadcast SSE event
    const session = sessionTracker.getSession(entry.session_id);
    if (session) {
      sseServer.broadcast({
        type: 'session_update',
        data: session,
      });
    }
  });

  // Start log watcher
  logWatcher.start();

  // API routes
  app.use('/api', createRoutes(sessionTracker, teamDiscovery));

  // SSE endpoint
  app.get('/api/events', (req: any, res: any) => {
    sseServer.addClient(res);
  });

  // Health check
  app.get('/health', (req: any, res: any) => {
    res.json({ status: 'ok', clients: sseServer.getClientCount() });
  });

  // Start server
  app.listen(PORT, () => {
    console.log(`Agent Monitor Backend running on port ${PORT}`);
    console.log(`SSE endpoint: http://localhost:${PORT}/api/events`);
    console.log(`API docs: http://localhost:${PORT}/api`);
  });

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('Shutting down...');
    logWatcher.stop();
    await mongodb.disconnect();
    process.exit(0);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
