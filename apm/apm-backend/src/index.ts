import express from "express";
import cors from "cors";
import eventsRouter  from "./routes/events";
import queriesRouter from "./routes/queries";
import statsRouter   from "./routes/stats";
import streamRouter  from "./routes/stream";

const PORT = parseInt(process.env.PORT ?? "3001", 10);

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/events",  eventsRouter);
app.use("/api/queries", queriesRouter);
app.use("/api/stats",   statsRouter);
app.use("/api/stream",  streamRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.listen(PORT, () => {
  console.log(`APM backend running on http://localhost:${PORT}`);
});
