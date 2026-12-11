import time
from fastapi import FastAPI, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config import settings
from app.database import get_db, engine, Base
import app.models  # Ensure all models are registered
from app.routers import auth, admin, mcp, contracts
from app.seed import seed_database

# Create database tables automatically and ensure baseline demo data is seeded
Base.metadata.create_all(bind=engine)
try:
    seed_database()
except Exception as _seed_err:
    print(f"Startup seed warning: {_seed_err}")

app = FastAPI(
    title="PactArena AI API",
    description="Autonomous Neuro-Symbolic Contract Topology Graph & 3-Agent Negotiation Engine",
    version="1.0.0",
)

# CORS & GZip Compression (reduces JSON payload sizes by ~75-85%)
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin") or "*"
    return JSONResponse(
        status_code=500,
        content={"detail": f"Internal server error: {str(exc)}"},
        headers={
            "Access-Control-Allow-Origin": origin,
            "Access-Control-Allow-Credentials": "true",
        },
    )

# Include Routers
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(mcp.router)
app.include_router(contracts.router)

from pydantic import BaseModel
from typing import Optional, Dict, Any
from app.services.agent_warroom import run_3_agent_warroom_debate

class GroqDebateRequest(BaseModel):
    clauseNumber: Optional[str] = "1.0"
    clauseText: Optional[str] = ""
    category: Optional[str] = "General"
    riskLevel: Optional[str] = "HIGH"
    riskScore: Optional[float] = 65.0
    matchedRule: Optional[str] = None
    graphCycleInfo: Optional[str] = None
    slaTelemetryInfo: Optional[str] = None
    goldStandardClause: Optional[str] = None
    isInCycle: Optional[bool] = False
    language: Optional[str] = "en"

@app.post("/api/groq/debate")
def groq_live_debate_endpoint(payload: GroqDebateRequest):
    """Direct live Groq 3-Agent Adversarial Debate Endpoint with Multilingual Bullet-Points."""
    res = run_3_agent_warroom_debate(
        clause_number=payload.clauseNumber or "1.0",
        clause_text=payload.clauseText or "",
        category=payload.category or "General",
        risk_level=payload.riskLevel or "HIGH",
        risk_score=float(payload.riskScore or 65.0),
        matched_rule={"rule_code": payload.matchedRule} if payload.matchedRule else None,
        graph_cycle_info=payload.graphCycleInfo,
        sla_telemetry_info=payload.slaTelemetryInfo,
        gold_standard_clause=payload.goldStandardClause,
        is_in_cycle=bool(payload.isInCycle),
        language=payload.language or "en"
    )
    return {
        "success": True,
        "source": "groq_backend",
        "debate": res.get("debate"),
        "options": res.get("options")
    }

@app.api_route("/api/health", methods=["GET", "HEAD"])
def health_check(db: Session = Depends(get_db)):
    db_status = "healthy"
    try:
        db.execute(text("SELECT 1"))
    except Exception as e:
        db_status = f"unhealthy: {str(e)}"

    return {
        "status": "online",
        "service": "PactArena AI Backend",
        "database": db_status,
        "database_dialect": engine.dialect.name,
        "groq_configured": bool(settings.GROQ_API_KEY),
        "timestamp": time.time(),
    }

@app.api_route("/", methods=["GET", "HEAD"])
def root():
    return {
        "message": "Welcome to PactArena AI API",
        "docs_url": "/docs",
        "health_url": "/api/health"
    }
