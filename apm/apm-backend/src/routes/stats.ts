import { Router } from "express";
import { getOverview, getAgentStats, getToolStats } from "../services/aggregator";

const router = Router();

// GET /api/stats/overview
router.get("/overview", (_req, res) => {
  res.json(getOverview());
});

// GET /api/stats/agents
router.get("/agents", (_req, res) => {
  res.json(getAgentStats());
});

// GET /api/stats/tools
router.get("/tools", (_req, res) => {
  res.json(getToolStats());
});

export default router;
