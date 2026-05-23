"""
Pydantic schemas for the Helpdesk Ticket Management System.

TicketBase   -> shared fields and validation
TicketCreate -> payload for POST /tickets
TicketUpdate -> payload for PUT /tickets/{id} (all fields optional)
TicketOut    -> full response model
DashboardStats -> aggregate dashboard metrics
Analytics*   -> analytics response schemas
"""

from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field, field_validator


# ---- Allowed values -----------------------------------------------------------
PRIORITIES = {"Low", "Medium", "High", "Critical"}
STATUSES   = {"Open", "In Progress", "Resolved", "Closed"}
CATEGORIES = {
    "VPN Issue", "Password Reset", "Software Installation", "Laptop Issue",
    "Email Access", "Network Connectivity", "Hardware Request",
    "Application Crash", "Printer Issue", "Data Recovery",
    "Access Permission", "System Slowdown", "Other",
}


# ---- Ticket Schemas -----------------------------------------------------------

class TicketBase(BaseModel):
    employee_name: str  = Field(..., min_length=1, max_length=120)
    department:    str  = Field(..., min_length=1, max_length=120)
    issue_category:str  = Field(..., min_length=1, max_length=80)
    description:   str  = Field(..., min_length=1, max_length=4000)
    priority:      str  = Field(default="Medium", max_length=20)

    @field_validator("priority")
    @classmethod
    def _priority_valid(cls, v):
        if v not in PRIORITIES:
            raise ValueError(f"priority must be one of {sorted(PRIORITIES)}")
        return v


class TicketCreate(TicketBase):
    pass


class TicketUpdate(BaseModel):
    employee_name:     Optional[str] = Field(default=None, min_length=1, max_length=120)
    department:        Optional[str] = Field(default=None, min_length=1, max_length=120)
    issue_category:    Optional[str] = Field(default=None, min_length=1, max_length=80)
    description:       Optional[str] = Field(default=None, min_length=1, max_length=4000)
    priority:          Optional[str] = Field(default=None, max_length=20)
    status:            Optional[str] = Field(default=None, max_length=20)
    resolution_notes:  Optional[str] = Field(default=None, max_length=4000)
    assigned_to:       Optional[str] = Field(default=None, max_length=120)
    escalated:         Optional[bool] = None
    escalation_reason: Optional[str] = Field(default=None, max_length=1000)

    @field_validator("priority")
    @classmethod
    def _priority_valid(cls, v):
        if v is not None and v not in PRIORITIES:
            raise ValueError(f"priority must be one of {sorted(PRIORITIES)}")
        return v

    @field_validator("status")
    @classmethod
    def _status_valid(cls, v):
        if v is not None and v not in STATUSES:
            raise ValueError(f"status must be one of {sorted(STATUSES)}")
        return v


class TicketOut(BaseModel):
    ticket_id:         int
    employee_name:     str
    department:        str
    issue_category:    str
    description:       str
    priority:          str
    status:            str
    assigned_to:       Optional[str]   = None
    escalated:         Optional[bool]  = False
    escalation_reason: Optional[str]   = None
    resolution_notes:  Optional[str]   = None
    resolved_at:       Optional[datetime] = None
    sla_due_at:        Optional[datetime] = None
    sla_breached:      Optional[bool]  = False
    sentiment_score:   Optional[float] = None
    source:            Optional[str]   = "manual"
    created_at:        datetime
    updated_at:        datetime

    class Config:
        from_attributes = True


# ---- Dashboard Stats ----------------------------------------------------------

class DashboardStats(BaseModel):
    total_tickets:       int
    open_tickets:        int
    in_progress_tickets: int
    resolved_tickets:    int
    closed_tickets:      int
    escalated_tickets:   int
    sla_breached_tickets:int
    by_priority:         Dict[str, int]
    by_category:         Dict[str, int]
    by_department:       Dict[str, int]
    recent_tickets:      List[TicketOut]
    avg_resolution_hours: Optional[float] = None
    resolution_rate:     Optional[float]  = None


# ---- Analytics Schemas --------------------------------------------------------

class TrendPoint(BaseModel):
    date:     str
    created:  int
    resolved: int
    open:     int


class RootCauseItem(BaseModel):
    category:          str
    count:             int
    avg_resolution_h:  Optional[float] = None
    sla_breach_rate:   Optional[float] = None
    escalation_rate:   Optional[float] = None
    trend:             str = "stable"   # rising | falling | stable


class DepartmentStat(BaseModel):
    department:       str
    total:            int
    open:             int
    resolved:         int
    sla_breached:     int
    escalated:        int
    resolution_rate:  float
    avg_sentiment:    Optional[float] = None


class SLAStat(BaseModel):
    priority:         str
    total:            int
    breached:         int
    breach_rate:      float
    avg_resolution_h: Optional[float] = None
    sla_threshold_h:  int


class HeatmapCell(BaseModel):
    department:    str
    category:      str
    count:         int
    breach_rate:   float


class PredictiveInsight(BaseModel):
    metric:            str
    current_value:     float
    predicted_value:   float
    change_pct:        float
    confidence:        str   # high | medium | low
    trend_direction:   str   # up | down | stable


class AIInsight(BaseModel):
    id:          str
    type:        str    # warning | success | info | critical
    title:       str
    description: str
    impact:      str    # high | medium | low
    action:      str
    metric:      Optional[str] = None
    value:       Optional[Any] = None


class AnalyticsOverview(BaseModel):
    trends:        List[TrendPoint]
    root_causes:   List[RootCauseItem]
    departments:   List[DepartmentStat]
    sla_stats:     List[SLAStat]
    heatmap:       List[HeatmapCell]
    predictions:   List[PredictiveInsight]
    ai_insights:   List[AIInsight]


# ---- ETL Schemas -------------------------------------------------------------

class ETLRunOut(BaseModel):
    id:                  int
    run_at:              datetime
    source_file:         str
    records_extracted:   int
    records_transformed: int
    records_loaded:      int
    duplicates_removed:  int
    status:              str
    error_message:       Optional[str] = None
    duration_seconds:    Optional[float] = None

    class Config:
        from_attributes = True


class ETLStatus(BaseModel):
    last_run:       Optional[ETLRunOut] = None
    total_runs:     int
    total_loaded:   int
    dataset_exists: bool
    dataset_path:   str
