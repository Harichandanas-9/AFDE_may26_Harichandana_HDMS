"""
SQLAlchemy ORM models for the Helpdesk Ticket Management System.
Includes Ticket model with full analytics fields and ETL reporting tables.
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, Float, Boolean
from database import Base


class Ticket(Base):
    __tablename__ = "tickets"

    ticket_id = Column(Integer, primary_key=True, index=True)

    # Employee & Department
    employee_name = Column(String, nullable=False)
    department = Column(String, nullable=False)

    # Issue Details
    issue_category = Column(String, nullable=False)
    description = Column(Text, nullable=False)

    # Priority & Status
    priority = Column(String, default="Medium")          # Low | Medium | High | Critical
    status = Column(String, default="Open")              # Open | In Progress | Resolved | Closed

    # Assignment & Escalation
    assigned_to = Column(String, nullable=True)
    escalated = Column(Boolean, default=False)
    escalation_reason = Column(Text, nullable=True)

    # Resolution
    resolution_notes = Column(Text, nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    # SLA tracking
    sla_due_at = Column(DateTime, nullable=True)
    sla_breached = Column(Boolean, default=False)

    # Sentiment score (-1.0 to 1.0, negative = frustrated)
    sentiment_score = Column(Float, nullable=True)

    # Source tracking
    source = Column(String, default="manual")            # manual | etl | api

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


class ETLRun(Base):
    """Tracks each ETL pipeline execution."""
    __tablename__ = "etl_runs"

    id = Column(Integer, primary_key=True, index=True)
    run_at = Column(DateTime, default=datetime.utcnow)
    source_file = Column(String, nullable=False)
    records_extracted = Column(Integer, default=0)
    records_transformed = Column(Integer, default=0)
    records_loaded = Column(Integer, default=0)
    duplicates_removed = Column(Integer, default=0)
    status = Column(String, default="running")           # running | success | failed
    error_message = Column(Text, nullable=True)
    duration_seconds = Column(Float, nullable=True)


class AnalyticsSnapshot(Base):
    """Pre-computed analytics snapshots for fast dashboard queries."""
    __tablename__ = "analytics_snapshots"

    id = Column(Integer, primary_key=True, index=True)
    snapshot_date = Column(DateTime, default=datetime.utcnow)
    metric_name = Column(String, nullable=False)
    metric_value = Column(Float, nullable=False)
    dimension = Column(String, nullable=True)
    dimension_type = Column(String, nullable=True)
