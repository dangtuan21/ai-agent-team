"""FastAPI HTTP server — wraps the orchestrator for web access."""
import asyncio
import json
from datetime import datetime
from contextlib import asynccontextmanager
from enum import Enum
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from dotenv import load_dotenv
from db import get_db, init_db
from auth import hash_password, verify_password, create_token, get_user_from_token
from bson import ObjectId

load_dotenv()

security = HTTPBearer()


# ── Enums ─────────────────────────────────────────────────────────────────────

class Role(str, Enum):
    MEMBER = "member"
    EXPERT = "expert"


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    yield


app = FastAPI(title="SA-AI API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _fmt_volume(v):
    if not v:
        return None
    if v >= 1_000_000_000:
        return f"{v/1_000_000_000:.1f}B"
    if v >= 1_000_000:
        return f"{v/1_000_000:.1f}M"
    return str(v)

def _fmt_market_cap(mc):
    if not mc:
        return None
    if mc >= 1_000_000_000_000:
        return f"${mc/1_000_000_000_000:.1f}T"
    if mc >= 1_000_000_000:
        return f"${mc/1_000_000_000:.1f}B"
    return f"${mc/1_000_000:.0f}M"


async def _mcp_call(server: str, tool: str, args: dict) -> dict:
    """Call a single MCP tool, returning {} on any error."""
    from core.mcp_client import MCPClient
    try:
        async with MCPClient(server) as c:
            raw = await c.call_tool(tool, args)
        return json.loads(raw)
    except Exception:
        return {}


async def _fetch_enrichments(symbol: str) -> dict:
    """Fetch structured market data via MCP tools in parallel."""
    from agents.base import STOCK_DATA_SERVER, CALCULATOR_SERVER, NEWS_SERVER

    quote, financials, rsi, macd, mas, news, sentiment = await asyncio.gather(
        _mcp_call(STOCK_DATA_SERVER, "get_quote",          {"symbol": symbol}),
        _mcp_call(STOCK_DATA_SERVER, "get_financials",     {"symbol": symbol}),
        _mcp_call(CALCULATOR_SERVER, "calc_rsi",           {"symbol": symbol}),
        _mcp_call(CALCULATOR_SERVER, "calc_macd",          {"symbol": symbol}),
        _mcp_call(CALCULATOR_SERVER, "calc_moving_averages", {"symbol": symbol}),
        _mcp_call(NEWS_SERVER,       "get_news",           {"symbol": symbol, "max_articles": 6}),
        _mcp_call(NEWS_SERVER,       "get_sentiment_score", {"symbol": symbol}),
    )

    price = quote.get("current_price")
    prev  = quote.get("previous_close")
    change_pct = round((price - prev) / prev * 100, 2) if price and prev else None

    return {
        "price":      price,
        "change_pct": change_pct,
        "volume":     _fmt_volume(quote.get("volume")),
        "technicals": {
            "rsi":            rsi.get("rsi"),
            "rsi_signal":     rsi.get("signal"),
            "macd":           macd.get("macd"),
            "macd_signal":    macd.get("signal_line"),
            "macd_histogram": macd.get("histogram"),
            "macd_momentum":  macd.get("momentum"),
            "sma_20":         mas.get("sma20"),
            "sma_50":         mas.get("sma50"),
            "ema_12":         mas.get("ema12"),
            "ema_26":         mas.get("ema26"),
            "trend":          mas.get("trend"),
        },
        "fundamentals": {
            "pe":         financials.get("pe_ratio"),
            "forward_pe": financials.get("forward_pe"),
            "eps":        financials.get("eps"),
            "high_52w":   quote.get("52w_high"),
            "low_52w":    quote.get("52w_low"),
            "market_cap": _fmt_market_cap(quote.get("market_cap")),
        },
        "news":      news.get("articles", []),
        "sentiment": {
            "score":  sentiment.get("sentiment_score"),
            "signal": sentiment.get("signal"),
        },
    }


# ── Models ────────────────────────────────────────────────────────────────────

class QueryRequest(BaseModel):
    query: str

class QueryResponse(BaseModel):
    symbol:         str
    recommendation: str
    price:          float | None = None
    change_pct:     float | None = None
    volume:         str   | None = None
    technicals:     dict  | None = None
    fundamentals:   dict  | None = None
    news:           list  | None = None
    sentiment:      dict  | None = None

class RegisterRequest(BaseModel):
    email: str
    password: str
    role: Role
    nickname: str | None = None

class LoginRequest(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    role: str
    nickname: str | None = None
    created_at: str


class NicknameRequest(BaseModel):
    nickname: str


# ── Auth Middleware ─────────────────────────────────────────────────────────────

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current user from JWT token."""
    token = credentials.credentials
    user_info = get_user_from_token(token)
    if not user_info:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token"
        )
    return user_info

async def require_role(required_role: Role):
    """Dependency to require a specific role."""
    async def role_checker(user: dict = Depends(get_current_user)):
        if user["role"] != required_role.value and user["role"] != Role.EXPERT.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires {required_role.value} role"
            )
        return user
    return role_checker

async def require_member_or_higher(user: dict = Depends(get_current_user)):
    """Dependency to require member or expert role."""
    if user["role"] not in [Role.MEMBER.value, Role.EXPERT.value]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Requires member or expert role"
        )
    return user

async def require_expert(user: dict = Depends(get_current_user)):
    """Dependency to require expert role."""
    if user["role"] != Role.EXPERT.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Requires expert role"
        )
    return user


# ── Auth Routes ───────────────────────────────────────────────────────────────

@app.post("/api/auth/register", response_model=UserResponse)
async def register(req: RegisterRequest):
    db = await get_db()
    existing_user = await db.users.find_one({"email": req.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    # Check if nickname is already taken
    if req.nickname:
        existing_nickname = await db.users.find_one({"nickname": req.nickname})
        if existing_nickname:
            raise HTTPException(status_code=400, detail="Nickname already taken")
    user_doc = {
        "email": req.email,
        "password_hash": hash_password(req.password),
        "role": req.role.value,
        "nickname": req.nickname,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
    }
    result = await db.users.insert_one(user_doc)
    return UserResponse(
        id=str(result.inserted_id),
        email=req.email,
        role=req.role.value,
        nickname=req.nickname,
        created_at=user_doc["created_at"].isoformat()
    )

@app.post("/api/auth/login")
async def login(req: LoginRequest):
    """Login and return JWT token."""
    db = await get_db()

    user = await db.users.find_one({"email": req.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(req.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_token(str(user["_id"]), user["email"], user["role"])

    # Set work status to Active for experts
    if user["role"] == Role.EXPERT.value:
        await db.works.update_one(
            {"userEmail": user["email"]},
            {"$set": {"workStatus": "Active", "updatedAt": datetime.utcnow()}},
            upsert=True
        )

    return {
        "token": token,
        "user": {
            "id": str(user["_id"]),
            "email": user["email"],
            "role": user["role"],
            "nickname": user.get("nickname"),
        }
    }

@app.get("/api/auth/me", response_model=UserResponse)
async def get_me(user: dict = Depends(get_current_user)):
    """Get current user info."""
    db = await get_db()
    user_doc = await db.users.find_one({"_id": ObjectId(user["user_id"])})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")

    return UserResponse(
        id=str(user_doc["_id"]),
        email=user_doc["email"],
        role=user_doc["role"],
        nickname=user_doc.get("nickname"),
        created_at=user_doc["created_at"].isoformat()
    )

@app.put("/api/auth/nickname")
async def update_nickname(req: NicknameRequest, user: dict = Depends(get_current_user)):
    """Update current user's nickname."""
    db = await get_db()
    # Check if nickname is already taken by another user
    existing_nickname = await db.users.find_one({"nickname": req.nickname, "_id": {"$ne": ObjectId(user["user_id"])}})
    if existing_nickname:
        raise HTTPException(status_code=400, detail="Nickname already taken")
    await db.users.update_one(
        {"_id": ObjectId(user["user_id"])},
        {"$set": {"nickname": req.nickname, "updated_at": datetime.utcnow()}}
    )
    return {"message": "Nickname updated successfully"}

@app.put("/api/users/{user_id}/role")
async def update_user_role(
    user_id: str,
    role: str,
    current_user: dict = Depends(require_member_or_higher)
):
    """Update user role (only members can tag experts)."""
    if role not in ["guest", "member", "expert"]:
        raise HTTPException(status_code=400, detail="Invalid role")
    
    # Only members can tag users as expert
    if current_user["role"] == Role.MEMBER.value and role != Role.EXPERT.value:
        raise HTTPException(status_code=403, detail="Members can only tag users as expert")
    
    db = await get_db()
    
    result = await db.users.update_one(
        {"_id": ObjectId(user_id)},
        {"$set": {"role": role, "updated_at": datetime.utcnow()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "Role updated successfully"}


# ── Routes ────────────────────────────────────────────────────────────────────

@app.post("/api/query", response_model=QueryResponse)
async def run_query(req: QueryRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    try:
        from agents.orchestrator import run as orchestrate
        symbol, recommendation = await orchestrate(req.query, verbose=False)
        enrichments = await _fetch_enrichments(symbol)
        return QueryResponse(symbol=symbol, recommendation=recommendation, **enrichments)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/price-history")
async def get_price_history(symbol: str, period: str = "3mo"):
    from agents.base import STOCK_DATA_SERVER
    try:
        data = await _mcp_call(STOCK_DATA_SERVER, "get_history", {"symbol": symbol, "period": period})
        candles = []
        for row in data.get("data", []):
            date_str = str(row.get("Date", ""))[:10]
            candles.append({
                "time":  date_str,
                "open":  round(float(row["Open"]),  2),
                "high":  round(float(row["High"]),  2),
                "low":   round(float(row["Low"]),   2),
                "close": round(float(row["Close"]), 2),
            })
        return candles
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/history")
async def get_history(symbol: str, user: dict = Depends(require_member_or_higher)):
    from core.mcp_client import MCPClient
    from agents.base import MEMORY_SERVER
    try:
        async with MCPClient(MEMORY_SERVER) as mem:
            result = await mem.call_tool("get_past_analyses", {"symbol": symbol, "limit": 5})
        return json.loads(result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/watchlist")
async def get_watchlist(user: dict = Depends(require_member_or_higher)):
    from core.mcp_client import MCPClient
    from agents.base import MEMORY_SERVER
    try:
        async with MCPClient(MEMORY_SERVER) as mem:
            result = await mem.call_tool("get_watchlist", {})
        return json.loads(result)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/expert/features")
async def get_expert_features(user: dict = Depends(require_expert)):
    """Expert-only endpoint for advanced features."""
    return {
        "features": [
            "Batch analysis",
            "Custom prompts",
            "Advanced analytics",
            "Export reports"
        ]
    }


class WorkStatusRequest(BaseModel):
    workStatus: str


class WorkStatusResponse(BaseModel):
    userEmail: str
    workStatus: str
    updatedAt: str


class PricingMode(BaseModel):
    freeMode: bool | None = None
    hourlyRateMode: int | None = None
    userFavor: bool | None = None


class PriceRatesRequest(BaseModel):
    pricingModes: list[dict]


class PriceRatesResponse(BaseModel):
    userEmail: str
    pricingModes: list[dict]
    updatedAt: str


@app.get("/api/expert/workstatus", response_model=WorkStatusResponse)
async def get_work_status(user: dict = Depends(require_expert)):
    """Get current expert's work status."""
    db = await get_db()
    work_doc = await db.works.find_one({"userEmail": user["email"]})

    if not work_doc:
        # Default to Away if not set
        return WorkStatusResponse(
            userEmail=user["email"],
            workStatus="Away",
            updatedAt=datetime.utcnow().isoformat()
        )

    return WorkStatusResponse(
        userEmail=work_doc["userEmail"],
        workStatus=work_doc["workStatus"],
        updatedAt=work_doc["updatedAt"].isoformat()
    )


@app.get("/api/expert/all")
async def get_all_work_status(user: dict = Depends(require_member_or_higher)):
    """Get all expert work statuses (for members to see who is available)."""
    db = await get_db()
    work_docs = await db.works.find().to_list(length=100)

    result = []
    for doc in work_docs:
        user_doc = await db.users.find_one({"email": doc["userEmail"]})
        price_doc = await db.priceRates.find_one({"userEmail": doc["userEmail"]})
        result.append({
            "userEmail": doc["userEmail"],
            "nickname": user_doc.get("nickname") if user_doc else None,
            "workStatus": doc["workStatus"],
            "updatedAt": doc["updatedAt"].isoformat(),
            "pricingModes": price_doc.get("pricingModes", []) if price_doc else []
        })
    
    return result


@app.put("/api/expert/workstatus")
async def update_work_status(req: WorkStatusRequest, user: dict = Depends(require_expert)):
    """Update expert's work status (Active/Busy)."""
    if req.workStatus not in ["Active", "Busy"]:
        raise HTTPException(status_code=400, detail="Invalid work status")

    db = await get_db()
    await db.works.update_one(
        {"userEmail": user["email"]},
        {"$set": {"workStatus": req.workStatus, "updatedAt": datetime.utcnow()}},
        upsert=True
    )

    return {"message": "Work status updated successfully"}


@app.post("/api/auth/logout")
async def logout(user: dict = Depends(get_current_user)):
    """Logout and set work status to Away for experts."""
    db = await get_db()

    # Set work status to Away for experts
    if user["role"] == Role.EXPERT.value:
        await db.works.update_one(
            {"userEmail": user["email"]},
            {"$set": {"workStatus": "Away", "updatedAt": datetime.utcnow()}},
            upsert=True
        )

    return {"message": "Logged out successfully"}


@app.get("/api/expert/pricerates", response_model=PriceRatesResponse)
async def get_price_rates(user: dict = Depends(require_expert)):
    """Get current expert's price rates."""
    db = await get_db()
    price_doc = await db.priceRates.find_one({"userEmail": user["email"]})

    if not price_doc:
        # Default to empty pricing modes
        return PriceRatesResponse(
            userEmail=user["email"],
            pricingModes=[],
            updatedAt=datetime.utcnow().isoformat()
        )

    return PriceRatesResponse(
        userEmail=price_doc["userEmail"],
        pricingModes=price_doc["pricingModes"],
        updatedAt=price_doc["updatedAt"].isoformat()
    )


@app.put("/api/expert/pricerates")
async def update_price_rates(req: PriceRatesRequest, user: dict = Depends(require_expert)):
    """Update expert's price rates."""
    db = await get_db()
    await db.priceRates.update_one(
        {"userEmail": user["email"]},
        {"$set": {"pricingModes": req.pricingModes, "updatedAt": datetime.utcnow()}},
        upsert=True
    )

    return {"message": "Price rates updated successfully"}
