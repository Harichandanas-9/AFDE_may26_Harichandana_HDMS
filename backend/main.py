"""
FastAPI Backend for Helpdesk Ticket Management System
Phase 2: ETL Pipeline + Advanced Analytics

Run:
    uvicorn main:app --reload
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine
from routers import tickets
from routers.analytics import router as analytics_router

# Create all database tables (tickets, etl_runs, analytics_snapshots)
Base.metadata.create_all(bind=engine)

# Initialize FastAPI app
app = FastAPI(
    title="Helpdesk Ticket Management System API",
    description="AI-powered helpdesk with ETL pipeline, advanced analytics, and intelligent insights.",
    version="2.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(tickets.router, tags=["Tickets"])
app.include_router(analytics_router, tags=["Analytics & ETL"])


# Root & Health
@app.get("/", tags=["Health"])
def read_root():
    return {
        "message": "Helpdesk Management System API v2.0",
        "features": ["CRUD", "ETL Pipeline", "AI Analytics", "SLA Monitoring"],
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "ok", "version": "2.0.0"}
