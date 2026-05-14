# Stock Analyzer — User Guide

## For Normal Users

### 1. Sign Up & Sign In

1. Go to the app URL
2. Click **Sign In** (top right) → **Register**
3. Enter your email, password, and choose **Member** role
4. Click register — you'll be logged in automatically

### 2. Ask AI for Stock Analysis

1. On the chat page, type a stock question like:
   - *"Should I buy AAPL now?"*
   - *"What's the fair value of MSFT?"*
   - *"Compare NVDA with AMD"*
2. The AI analyzes across 5 dimensions: market data, technicals, fundamentals, sentiment, and risk
3. Results appear in the right panels — recommendation, charts, news, watchlist

### 3. Talk to a Human Expert (Optional)

1. Click the **purple tag icon** in the chat input bar
2. A modal shows active experts with their pricing:
   - **Free** — no charge
   - **$X/hr** — hourly paid session (processed securely via **Stripe**)
3. Select an expert, choose a pricing option, and click **Confirm**
4. Wait for the expert to accept — you'll see *"Expert has joined"*

### 4. During the Session

- Chat with the expert in real time
- Both sides see messages instantly

### 5. Session Complete

1. When the expert ends the session, a **Session Complete** dialog appears
2. Rate your experience (1–5 stars)
3. If you chose hourly rate — decide:
   - **Happy to pay** — a secure Stripe card form appears. Enter your card details and click **Pay Now**. Payment is processed instantly.
   - **Not for now** — no charge
4. Click **Submit**

**Test cards (Stripe test mode):**
- `4242 4242 4242 4242` — Always succeeds
- Any future expiry date (e.g., 12/28)
- Any 3-digit CVC (e.g., 123)

### 6. Payments & Settings

- Click **Hi yourname ▼** → **Payments** to see your paid sessions
- Click **Hi yourname ▼** → **Settings** to set your nickname
- Your card details are handled securely by Stripe — they never touch our servers

---

## For Experts

### 1. Sign Up as Expert

1. Register with **Expert** role — you must provide a nickname (this is your public name)
2. After login, you'll land on the Expert Chat page

### 2. Set Up Your Pricing

1. Click **Hi yourname ▼** → **Settings**
2. Set your **Nickname** (how users see you)
3. Choose pricing modes:
   - **Free Mode** — offer free consultations
   - **Hourly Rate Mode** — set your hourly rate (e.g., $50/hr)
4. Click **Save Changes**

### 3. Set Your Availability

At the top of the Expert page, toggle your status:

| Status | Meaning |
|--------|---------|
| **Active** | You appear in the expert list, ready for requests |
| **Busy** | Auto-set when you're in a conversation |
| **Away** | Hidden from the expert list |

Toggle to **Active** to start receiving requests.

### 4. Accept a User Request

1. When a user requests your help, they appear in your **Waiting** list
2. Click the user's name to accept the conversation
3. Your status changes to **Busy** automatically

### 5. Chat & End the Session

1. Chat in real time with the user
2. When done, click **End Conversation**
3. Your status returns to **Active**

### 6. View Your Billing

- Click **Billing** in the sidebar to see all paid sessions
- Shows: date, user, your rate, and their rating

---

## Quick Reference

| Action | User | Expert |
|--------|------|--------|
| Chat with AI | ✅ | — |
| Request an expert | ✅ | — |
| Accept user requests | — | ✅ |
| Set pricing | — | ✅ |
| Session review & payment | ✅ | — |
| View payment history | ✅ | ✅ |
| Set nickname | ✅ | ✅ |


---

# Stock Analyzer - Architecture

Full-stack application with AI-powered stock analysis plus an **Expert Marketplace** that connects users with human analysts for real-time chat — with optional hourly paid sessions.

**Example query:** _"What price should I buy AAPL at?"_ → Buy zone, stop-loss, price target, key reasons.

---

## System Architecture

```
                    ┌──────────────┐
                    │  sa-frontend  │  React + TypeScript + Vite
                    │  Port 6040    │  4-column resizable dashboard
                    └──────┬───────┘
                           │ HTTP + WebSocket
                           ▼
               ┌───────────────────────┐
               │     sa-backend         │  Fastify + TypeScript
               │     Port 3040          │  Auth, Expert mgmt, Proxy
               └───────────┬───────────┘
                           │
            ┌──────────────┼──────────────┐
            ▼              ▼              ▼
      ┌──────────┐  ┌──────────┐  ┌──────────┐
      │ MongoDB   │  │ sa-ai     │  │ Socket.IO │
      │           │  │ Port 7040 │  │ Real-time  │
      └──────────┘  └──────────┘  └──────────┘
```

### Services

| Service | Stack | Port | Role |
|---|---|---|---|
| **sa-frontend** | React 18, TypeScript, Vite, Tailwind CSS | 6040 | Dashboard UI, expert chat |
| **sa-backend** | Fastify (Node.js), TypeScript, Socket.IO, MongoDB | 3040 | Auth, expert management, AI proxy, real-time signaling |
| **sa-ai** | Python 3.11, FastAPI, OpenRouter | 7040 | Multi-agent AI stock analysis |

---

## Features

### AI Stock Analysis (via sa-ai)
Multi-agent pipeline running in parallel — 5 specialized agents analyze different dimensions and the orchestrator synthesizes a final recommendation.

| Agent | What it does |
|---|---|
| **Market Data** | Current price, volume, price history |
| **Technical** | RSI, MACD, moving averages, support/resistance |
| **Fundamental** | P/E ratio, EPS, market cap, 52-week range |
| **Sentiment** | News articles, analyst ratings, sentiment score |
| **Risk** | Volatility, entry zone, stop-loss level |

### Expert Marketplace
Users can request a human expert for live chat. Experts set their availability (Active/Busy/Away) and pricing modes (free or hourly rate).

```
User clicks "Talk to an Expert"
  → Selects expert + pricing mode (free or $X/hr)
    → Socket request sent to expert
      → Expert accepts → Real-time chat begins
        → Expert ends session → "Session Complete" dialog
          → User reviews, rates, decides on payment (if hourly)
```

### Expert Chat & Session Billing
- **Stripe Integration** — real credit card processing for paid expert sessions
- **Session Timer** — tracks elapsed time during active expert conversations
- **Session Complete Dialog** — when the expert ends the chat, the user sees a summary with star rating and payment decision (Happy to pay / Not for now)
- **Secure Checkout** — Stripe PaymentElement handles card entry; card details never touch our servers
- Payments processed via `PaymentIntent` with immediate confirmation
- Pricing modes saved per conversation, stored in MongoDB

### UI
- **Landing page** — centered input with example chips, transitions to dashboard on first query
- **4-column resizable dashboard** — Chat | AI Insights | Technical/Fundamental/News tabs | Watchlist
- **Dark mode** toggle
- **Expert view** — waiting queue, work status controls, settings page for nickname & pricing

---


# Agent Monitor


A generic, transparent agent monitoring system that tracks AI agent teams in real-time through log file observation.

## Overview

Agent Monitor (`am-backend` + `am-frontend`) provides real-time visibility into AI agent team executions without requiring any modifications to the agents themselves. It passively monitors log files, infers team structures from configuration, and aggregates session statuses for dashboard visualization.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                  Agent Monitor (Transparent)                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Agents (sa-ai)  →  Log Files  →  Log Watcher  →  Parser       │
│                                   ↓                              │
│                             Team Discovery                       │
│                                   ↓                              │
│                             Session Tracker (In-Memory)          │
│                                   ↓                              │
│                             SSE Server                           │
│                                   ↓                              │
│                             Frontend Dashboard                   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Features

- **Zero Coupling**: Agents have NO knowledge of the monitoring system
- **Generic**: Works with any agent system via YAML configuration
- **Transparent**: Passive monitoring through log files
- **Session-Aware**: Tracks individual executions with session IDs
- **Real-time**: SSE-based live updates
- **In-Memory**: Sessions stored in-memory, re-parsed from logs on restart

## Components

### AM Backend (Node.js + TypeScript)
- **Log Watcher**: Monitors log directories for changes using chokidar
- **Log Parser**: Parses log lines using configurable regex patterns
- **Team Discovery**: Loads team structures from YAML config files
- **Session Tracker**: Aggregates agent statuses to derive session status (in-memory)
- **SSE Server**: Pushes real-time updates to connected clients
- **REST API**: Provides endpoints for teams, sessions, and configuration

### AM Frontend (React + Vite + TypeScript)
- **Dashboard**: Team/session hierarchy with expandable cards
- **Session Cards**: Displays session status, agent grid, timing
- **SSE Client**: EventSource for real-time updates
- **Tailwind CSS**: Modern, responsive UI