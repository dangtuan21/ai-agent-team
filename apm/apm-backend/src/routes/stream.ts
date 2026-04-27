import { Router } from "express";
import { addClient, clientCount } from "../services/sse";

const router = Router();

// GET /api/stream — SSE endpoint, keeps connection open and pushes events
router.get("/", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  // Send a comment every 30s to prevent proxy/browser timeouts
  const heartbeat = setInterval(() => res.write(": heartbeat\n\n"), 30_000);
  res.on("close", () => clearInterval(heartbeat));

  addClient(res);

  console.log(`SSE client connected (total: ${clientCount()})`);
});

export default router;
