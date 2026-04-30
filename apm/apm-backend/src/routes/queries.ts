import { Router, Request, Response } from "express";
import { Query, AgentRun, ToolCall, LlmCall } from "../db/schema";
import { getDb } from "../db/client";

const router = Router();

// GET /api/queries?page=1&limit=20&symbol=AAPL&status=ok
router.get("/", async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20);
    const offset = (page - 1) * limit;
    const symbol = req.query.symbol as string | undefined;
    const status = req.query.status as string | undefined;

    await getDb(); // Ensure MongoDB connection

    const filter: any = {};
    if (symbol) filter.symbol = symbol.toUpperCase();
    if (status) filter.status = status;

    const total = await Query.countDocuments(filter);
    const rows = await Query.find(filter)
      .sort({ startedAt: -1 })
      .skip(offset)
      .limit(limit)
      .lean();

    // Convert Date objects to timestamps for frontend
    const data = rows.map((row: any) => ({
      ...row,
      startedAt: row.startedAt?.getTime(),
      endedAt: row.endedAt?.getTime()
    }));

    res.json({ total, page, limit, data });
  } catch (error) {
    console.error("Error fetching queries:", error);
    res.status(500).json({ error: "Failed to fetch queries" });
  }
});

// GET /api/queries/:id — full detail with agents, tool calls, llm calls
router.get("/:id", async (req: Request, res: Response) => {
  try {
    await getDb(); // Ensure MongoDB connection
    const { id } = req.params;

    const query = await Query.findOne({ id }).lean() as any;
    if (!query) {
      res.status(404).json({ error: "Query not found" });
      return;
    }

    const agents = await AgentRun.find({ queryId: id }).sort({ startedAt: 1 }).lean();
    const toolCalls = await ToolCall.find({ queryId: id }).sort({ calledAt: 1 }).lean();
    const llmCalls = await LlmCall.find({ queryId: id }).sort({ calledAt: 1 }).lean();

    // Convert Date objects to timestamps for frontend
    const agentsFormatted = agents.map((a: any) => ({
      ...a,
      startedAt: a.startedAt?.getTime(),
      endedAt: a.endedAt?.getTime()
    }));

    const toolCallsFormatted = toolCalls.map((t: any) => ({
      ...t,
      calledAt: t.calledAt?.getTime()
    }));

    const llmCallsFormatted = llmCalls.map((l: any) => ({
      ...l,
      calledAt: l.calledAt?.getTime()
    }));

    res.json({
      ...query,
      startedAt: query.startedAt?.getTime(),
      endedAt: query.endedAt?.getTime(),
      agents: agentsFormatted,
      toolCalls: toolCallsFormatted,
      llmCalls: llmCallsFormatted
    });
  } catch (error) {
    console.error("Error fetching query details:", error);
    res.status(500).json({ error: "Failed to fetch query details" });
  }
});

export default router;
