import time
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.config import settings
from app.database import get_db, engine, Base
import app.models  # Ensure all models are registered
from app.routers import auth, admin, mcp, contracts

# Create database tables automatically
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="PactArena AI API",
    description="Autonomous Neuro-Symbolic Contract Topology Graph & 3-Agent Negotiation Engine",
    version="1.0.0",
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(mcp.router)
app.include_router(contracts.router)

@app.get("/api/health")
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

@app.get("/")
def root():
    return {
        "message": "Welcome to PactArena AI API",
        "docs_url": "/docs",
        "health_url": "/api/health"
    }
