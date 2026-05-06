---
name: System Architecture
description: Architecture of Stock Analyzer and Agent Monitor components
type: project
---

The system consists of 7 services across two main components:

**Stock Analyzer Component:**
1. **sa-frontend** (React, Port 6040) - 4-column resizable dashboard with expert chat
2. **sa-backend** (Fastify/Node.js, Port 3040) - Authentication, expert management, AI proxy
3. **sa-ai** (Python/FastAPI, Port 7040) - Multi-agent AI stock analysis orchestration

**Agent Monitor Component:**
1. **am-frontend** (React, Port 8040) - Real-time agent activity dashboard
2. **am-backend** (Express/Node.js, Port 4040) - Log file monitoring, session tracking

**Supporting Infrastructure:**
- MongoDB for user and session data
- Docker Compose for local development
- AWS Lightsail for deployment

**Communication Patterns:**
- Frontend ↔ Backend: REST APIs + Socket.IO for real-time chat
- Backend ↔ AI Service: HTTP proxy for AI analysis
- Agent Monitor ↔ Services: Passive log file reading only (zero coupling)

**Why:** This architecture separates concerns while enabling real-time features and transparent monitoring. The zero-coupling design of Agent Monitor makes it reusable for any agent system.

**How to apply:** When modifying the system, maintain the separation between user-facing services (Stock Analyzer) and monitoring services (Agent Monitor). Respect the zero-coupling principle for Agent Monitor - it should never require changes to the monitored agents.