import { Router, Request, Response } from "express";
import { ingestEvent } from "../services/ingest";
import type { AnyEvent } from "../types";

const router = Router();

const VALID_TYPES = new Set(["query_start", "query_end", "agent_update", "tool_call", "llm_call"]);

// POST /api/events — accepts a single event or an array of events from sa-ai
router.post("/", async (req: Request, res: Response) => {
  const body = req.body;
  const events: AnyEvent[] = Array.isArray(body) ? body : [body];

  const errors: string[] = [];

  for (const event of events) {
    if (!event?.type || !VALID_TYPES.has(event.type)) {
      errors.push(`Unknown event type: ${event?.type}`);
      continue;
    }
    if (!event.query_id) {
      errors.push(`Missing query_id on event type: ${event.type}`);
      continue;
    }
    try {
      await ingestEvent(event);
    } catch (err) {
      errors.push(`Failed to ingest ${event.type}: ${err}`);
    }
  }

  if (errors.length > 0) {
    res.status(207).json({ ingested: events.length - errors.length, errors });
    return;
  }

  res.status(204).end();
});

export default router;
