# APM Backend — Agent Monitor Backend

Node.js + TypeScript backend that tails the sa-ai log file, parses structured events via a config-driven state machine, stores them in SQLite, and streams live updates to the frontend via SSE.

Zero coupling — sa-ai needs no code changes beyond normal logging.

---

## Architecture

```
sa-ai (Python)
  └── sa-ai.log  (written via LOG_FILE env var)
        │
        │ fs.watchFile (500ms poll)
        ▼
apm-backend (Node.js :3040)
  ├── log-watcher  → reads new bytes → log-parser
  ├── log-parser   → generic state machine → events[]
  ├── ingest       → SQLite (apm.db) + SSE broadcast
  └── routes
        ├── GET /api/queries      paginated history
        ├── GET /api/queries/:id  full detail
        ├── GET /api/stats/*      overview / agents / tools
        ├── GET /api/stream       SSE (live events)
        └── POST /api/events      direct ingest (testing)
```

---

## Stack

| Concern | Library |
|---|---|
| HTTP | Express |
| Database | SQLite via `better-sqlite3` (WAL mode) |
| Real-time | SSE (native HTTP) |
| Log tailing | `fs.watchFile` — works on Docker volumes |
| Language | TypeScript + `tsx` |

---

## Project Structure

```
src/
├── index.ts                  # Express app entry point
├── types.ts
├── db/
│   ├── client.ts             # SQLite singleton
│   └── schema.ts             # tables + WAL mode
├── routes/
│   ├── events.ts
│   ├── queries.ts
│   ├── stats.ts
│   └── stream.ts
└── services/
    ├── ingest.ts             # routes events to DB + SSE
    ├── sse.ts                # client set + broadcast + heartbeat
    ├── aggregator.ts         # stats queries
    ├── log-watcher.ts        # tails SA_AI_LOG
    ├── log-parser.ts         # generic engine (no domain knowledge)
    └── parser-config.ts      # sa-ai specific rules (swappable)
```

---

## Local Setup

```bash
cd apm/apm-backend
npm install
cp .env.example .env   # set SA_AI_LOG path
npm run dev
# → http://localhost:3040
```

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3040` | Port to listen on |
| `SA_AI_LOG` | — | Path to sa-ai log file. If unset, log tailing is disabled |

In Docker, `SA_AI_LOG=/logs/sa-ai.log` is set via `docker-compose.yml`. The `/logs` directory is a shared volume with the `sa-ai` container.

---

## Docker

```bash
docker build -t apm-backend .
docker run -p 3040:3040 --env-file .env apm-backend
```

---

## Running the Full Stack Locally

| Service | Command | Port |
|---|---|---|
| sa-ai | `./start_web.sh` (in `sa-ai/`) | 5040 |
| sa-frontend | `npm run dev` (in `sa-frontend/`) | 6040 |
| apm-backend | `npm run dev` | 3040 |
| apm-frontend | `npm run dev` (in `apm-frontend/`) | 2040 |
