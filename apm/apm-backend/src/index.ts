import "dotenv/config";
import express from "express";
import cors from "cors";
import eventsRouter  from "./routes/events";
import queriesRouter from "./routes/queries";
import statsRouter   from "./routes/stats";
import streamRouter  from "./routes/stream";
import { startLogWatcher } from "./services/log-watcher";
import { getDb } from "./db/client";

const PORT = parseInt(process.env.PORT ?? "3001", 10);

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/events",  eventsRouter);
app.use("/api/queries", queriesRouter);
app.use("/api/stats",   statsRouter);
app.use("/api/stream",  streamRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

async function start() {
  try {
    // Connect to MongoDB
    await getDb();
    console.log("[mongodb] Connected successfully");

    app.listen(PORT, () => {
      console.log(`APM backend running on http://localhost:${PORT}`);

      const logPath = process.env.SA_AI_LOG;
      if (logPath) {
        startLogWatcher(logPath);
      } else {
        console.warn("[log-watcher] SA_AI_LOG not set — log tailing disabled");
      }
    });
  } catch (error) {
    console.error("[mongodb] Failed to connect:", error);
    process.exit(1);
  }
}

start();
