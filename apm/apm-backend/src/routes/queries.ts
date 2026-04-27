import { Router, Request, Response } from "express";
import { getDb } from "../db/client";
import type { QueryRow, AgentRunRow, ToolCallRow, LLMCallRow } from "../types";

const router = Router();

// GET /api/queries?page=1&limit=20&symbol=AAPL&status=ok
router.get("/", (req: Request, res: Response) => {
  const page   = Math.max(1, parseInt(req.query.page   as string) || 1);
  const limit  = Math.min(100, parseInt(req.query.limit as string) || 20);
  const offset = (page - 1) * limit;
  const symbol = req.query.symbol as string | undefined;
  const status = req.query.status as string | undefined;

  const db = getDb();

  let where = "WHERE 1=1";
  const params: (string | number)[] = [];

  if (symbol) { where += " AND symbol = ?"; params.push(symbol.toUpperCase()); }
  if (status) { where += " AND status = ?"; params.push(status); }

  const total = (db.prepare(`SELECT COUNT(*) AS n FROM queries ${where}`).get(...params) as { n: number }).n;
  const rows  = db.prepare(
    `SELECT * FROM queries ${where} ORDER BY started_at DESC LIMIT ? OFFSET ?`
  ).all(...params, limit, offset) as QueryRow[];

  res.json({ total, page, limit, data: rows });
});

// GET /api/queries/:id — full detail with agents, tool calls, llm calls
router.get("/:id", (req: Request, res: Response) => {
  const db = getDb();
  const { id } = req.params;

  const query = db.prepare(`SELECT * FROM queries WHERE id = ?`).get(id) as QueryRow | undefined;
  if (!query) {
    res.status(404).json({ error: "Query not found" });
    return;
  }

  const agents     = db.prepare(`SELECT * FROM agent_runs  WHERE query_id = ? ORDER BY started_at ASC`).all(id) as AgentRunRow[];
  const tool_calls = db.prepare(`SELECT * FROM tool_calls  WHERE query_id = ? ORDER BY called_at  ASC`).all(id) as ToolCallRow[];
  const llm_calls  = db.prepare(`SELECT * FROM llm_calls   WHERE query_id = ? ORDER BY called_at  ASC`).all(id) as LLMCallRow[];

  res.json({ ...query, agents, tool_calls, llm_calls });
});

export default router;
