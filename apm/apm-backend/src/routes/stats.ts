import { Router } from "express";
import { getOverview, getAgentStats, getToolStats } from "../services/aggregator";

const router = Router();

// GET /api/stats/overview
router.get("/overview", async (_req, res) => {
  try {
    const overview = await getOverview();
    res.json(overview);
  } catch (error) {
    console.error("Error fetching overview:", error);
    res.status(500).json({ error: "Failed to fetch overview" });
  }
});

// GET /api/stats/agents
router.get("/agents", async (_req, res) => {
  try {
    const stats = await getAgentStats();
    res.json(stats);
  } catch (error) {
    console.error("Error fetching agent stats:", error);
    res.status(500).json({ error: "Failed to fetch agent stats" });
  }
});

// GET /api/stats/tools
router.get("/tools", async (_req, res) => {
  try {
    const stats = await getToolStats();
    res.json(stats);
  } catch (error) {
    console.error("Error fetching tool stats:", error);
    res.status(500).json({ error: "Failed to fetch tool stats" });
  }
});

export default router;
