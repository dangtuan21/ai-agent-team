# SA-Backend — Stock Analyzer Backend

Fastify (Node.js/TypeScript) backend for user authentication, expert management, and AI request proxy. This service handles all user-related operations and proxies AI analysis requests to the sa-ai service.

---

## Architecture

```
Frontend → sa-backend (Port 3040)
     │
     ├── Authentication (register, login, JWT tokens)
     ├── User Management (Member/Expert roles)
     ├── Expert Management (work status, pricing rates, nickname)
     └── AI Proxy → sa-ai (Port 7040) → /analyze endpoint
```

---

## API

### Authentication
| Endpoint | Method | Description |
|---|---|---|
| `/api/auth/register` | POST | Register new user (Member/Expert) |
| `/api/auth/login` | POST | Login and get JWT token |
| `/api/auth/me` | GET | Get current user info |
| `/api/auth/logout` | POST | Logout and update work status |
| `/api/auth/nickname` | PUT | Update user nickname |

### Expert Management
| Endpoint | Method | Description |
|---|---|---|
| `/api/expert/workstatus` | GET/PUT | Get/Set expert work status (Active/Busy/Away) |
| `/api/expert/all-workstatus` | GET | Get all experts' work status |
| `/api/expert/pricerates` | GET/PUT | Get/Set expert pricing rates |
| `/api/expert/all` | GET | Get all experts with work status |

### AI Proxy
| Endpoint | Method | Description |
|---|---|---|
| `/api/ai/analyze` | POST | Proxy AI analysis request to sa-ai service |
| `/api/price-history` | GET | Fetch OHLCV candle data from sa-ai |
| `/api/history` | GET | Get past analyses from sa-ai memory |
| `/api/watchlist` | GET | Get saved watchlist from sa-ai |

### Payments (Stripe)
| Endpoint | Method | Description |
|---|---|---|
| `/api/payment/setup` | POST | Create Stripe SetupIntent, returns client secret |
| `/api/payment/methods` | GET | Check if user has payment method on file |
| `/api/payment/webhook` | POST | Stripe webhook event handler |

---

## Stack

- **Node.js 20**, **Fastify**, **TypeScript**
- **MongoDB** with Mongoose - User data, expert data
- **JWT** (@fastify/jwt) - Authentication tokens
- **bcrypt** - Password hashing
- **Axios** - HTTP client for proxying to sa-ai
- **Stripe** - Payment processing for expert marketplace (PaymentIntents, SetupIntents)
- **JSON Schema** - Request validation

---

## Project Structure

```
src/
├── server.ts                 # Fastify bootstrap
├── plugins/
│   ├── db.ts                # Mongoose connection plugin
│   └── auth.ts              # JWT auth plugin
├── routes/
│   ├── auth.ts              # Auth endpoints
│   ├── expert.ts            # Expert endpoints
│   └── ai.ts                # AI proxy endpoint
├── services/
│   ├── auth.service.ts      # Auth logic
│   ├── expert.service.ts    # Expert logic
│   └── ai.service.ts        # AI proxy logic
├── schemas/
│   ├── user.schema.ts       # Mongoose User model
│   ├── work.schema.ts       # Mongoose Work model
│   └── price-rate.schema.ts # Mongoose PriceRate model
├── validators/
│   ├── auth.validator.ts    # JSON Schema validators
│   ├── expert.validator.ts
│   └── ai.validator.ts
├── utils/
│   ├── jwt.ts               # JWT utilities
│   └── password.ts          # Password hashing
└── types/
    └── index.ts             # TypeScript types
```

---

## Local Setup

```bash
cd stock-analyzer/sa-backend
npm install
cp .env.example .env
# Edit .env with your MONGODB_URL and JWT_SECRET
npm run dev
# → http://localhost:3040
```

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGODB_URL` | ✅ | MongoDB connection string |
| `SA_AI_URL` | — | sa-ai service URL (default: http://sa-ai:8000 for Docker) |
| `JWT_SECRET` | ✅ | Secret key for JWT token signing |
| `STRIPE_SECRET_KEY` | ✅* | Stripe secret key (test: `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | — | Stripe webhook signing secret |
| `PLATFORM_FEE_PERCENT` | — | Platform fee percentage (default: 20) |

*Required for paid expert sessions

---

## Docker

```bash
# Build
docker build -t sa-backend .

# Run
docker run -p 3040:3040 --env-file .env sa-backend
```

---

## Running the Full Stack Locally

| Service | Command | Port |
|---|---|---|
| sa-backend | `npm run dev` | 3040 |
| sa-ai | `uvicorn src.api:app --reload --port 7040` (in `sa-ai/`) | 7040 |
| sa-frontend | `npm run dev` (in `sa-frontend/`) | 6040 |
| am-backend | `npm run dev` (in `agent-monitor/am-backend/`) | 4040 |
| am-frontend | `npm run dev` (in `agent-monitor/am-frontend/`) | 8040 |
