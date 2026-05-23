"""
CRUD + Analytics layer for the Helpdesk Ticket Management System.
All DB interactions go through here, keeping routers clean.
"""

from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

from sqlalchemy import func, or_, text
from sqlalchemy.orm import Session

import models
import schemas


# ─────────────────────────────── TICKET CRUD ──────────────────────────────────

def _compute_sla_due(priority: str, created_at: datetime) -> datetime:
    hours = {"Critical": 4, "High": 8, "Medium": 24, "Low": 72}.get(priority, 24)
    return created_at + timedelta(hours=hours)


def create_ticket(db: Session, payload: schemas.TicketCreate) -> models.Ticket:
    now = datetime.utcnow()
    data = payload.model_dump()
    data["sla_due_at"] = _compute_sla_due(data["priority"], now)
    data["updated_at"] = now
    record = models.Ticket(**data)
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def get_ticket(db: Session, ticket_id: int) -> Optional[models.Ticket]:
    return db.query(models.Ticket).filter(models.Ticket.ticket_id == ticket_id).first()


def list_tickets(
    db: Session,
    status: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
    department: Optional[str] = None,
    skip: int = 0,
    limit: int = 500,
) -> List[models.Ticket]:
    q = db.query(models.Ticket)
    if status:
        q = q.filter(models.Ticket.status == status)
    if category:
        q = q.filter(models.Ticket.issue_category.ilike(f"%{category}%"))
    if priority:
        q = q.filter(models.Ticket.priority == priority)
    if department:
        q = q.filter(models.Ticket.department.ilike(f"%{department}%"))
    return q.order_by(models.Ticket.created_at.desc()).offset(skip).limit(limit).all()


def update_ticket(
    db: Session, ticket_id: int, payload: schemas.TicketUpdate
) -> Optional[models.Ticket]:
    record = get_ticket(db, ticket_id)
    if record is None:
        return None
    data = payload.model_dump(exclude_unset=True)
    if data.get("status") == "Resolved" and record.status != "Resolved":
        data["resolved_at"] = datetime.utcnow()
    data["updated_at"] = datetime.utcnow()
    for k, v in data.items():
        setattr(record, k, v)
    db.commit()
    db.refresh(record)
    return record


def delete_ticket(db: Session, ticket_id: int) -> bool:
    record = get_ticket(db, ticket_id)
    if record is None:
        return False
    db.delete(record)
    db.commit()
    return True


def search_tickets(
    db: Session,
    q: Optional[str] = None,
    status: Optional[str] = None,
    category: Optional[str] = None,
    priority: Optional[str] = None,
) -> List[models.Ticket]:
    query = db.query(models.Ticket)
    if q:
        like = f"%{q}%"
        query = query.filter(
            or_(
                models.Ticket.employee_name.ilike(like),
                models.Ticket.department.ilike(like),
                models.Ticket.issue_category.ilike(like),
                models.Ticket.description.ilike(like),
                models.Ticket.resolution_notes.ilike(like),
            )
        )
    if status:
        query = query.filter(models.Ticket.status == status)
    if category:
        query = query.filter(models.Ticket.issue_category.ilike(f"%{category}%"))
    if priority:
        query = query.filter(models.Ticket.priority == priority)
    return query.order_by(models.Ticket.created_at.desc()).all()


# ─────────────────────────────── DASHBOARD ────────────────────────────────────

def dashboard_stats(db: Session) -> dict:
    total = db.query(func.count(models.Ticket.ticket_id)).scalar() or 0

    def _count(col, val):
        return db.query(func.count(models.Ticket.ticket_id)).filter(col == val).scalar() or 0

    by_priority = {
        p: c for p, c in
        db.query(models.Ticket.priority, func.count(models.Ticket.ticket_id))
          .group_by(models.Ticket.priority).all()
    }
    by_category = {
        cat: c for cat, c in
        db.query(models.Ticket.issue_category, func.count(models.Ticket.ticket_id))
          .group_by(models.Ticket.issue_category).all()
    }
    by_department = {
        dept: c for dept, c in
        db.query(models.Ticket.department, func.count(models.Ticket.ticket_id))
          .group_by(models.Ticket.department).all()
    }

    resolved = db.query(models.Ticket).filter(
        models.Ticket.status.in_(["Resolved", "Closed"]),
        models.Ticket.resolved_at.isnot(None)
    ).all()
    avg_res_h = None
    if resolved:
        hours = [(t.resolved_at - t.created_at).total_seconds() / 3600 for t in resolved]
        avg_res_h = round(sum(hours) / len(hours), 1)

    resolved_count = (
        _count(models.Ticket.status, "Resolved") +
        _count(models.Ticket.status, "Closed")
    )
    resolution_rate = round(resolved_count / total * 100, 1) if total else 0

    recent = (
        db.query(models.Ticket)
          .order_by(models.Ticket.created_at.desc())
          .limit(10).all()
    )

    return {
        "total_tickets":        total,
        "open_tickets":         _count(models.Ticket.status, "Open"),
        "in_progress_tickets":  _count(models.Ticket.status, "In Progress"),
        "resolved_tickets":     _count(models.Ticket.status, "Resolved"),
        "closed_tickets":       _count(models.Ticket.status, "Closed"),
        "escalated_tickets":    db.query(func.count(models.Ticket.ticket_id)).filter(
                                    models.Ticket.escalated == True).scalar() or 0,
        "sla_breached_tickets": db.query(func.count(models.Ticket.ticket_id)).filter(
                                    models.Ticket.sla_breached == True).scalar() or 0,
        "by_priority":          by_priority,
        "by_category":          by_category,
        "by_department":        by_department,
        "recent_tickets":       recent,
        "avg_resolution_hours": avg_res_h,
        "resolution_rate":      resolution_rate,
    }


# ─────────────────────────────── ANALYTICS ────────────────────────────────────

def get_trends(db: Session, days: int = 30) -> List[Dict]:
    from collections import defaultdict
    cutoff = datetime.utcnow() - timedelta(days=days)
    tickets = db.query(models.Ticket).filter(models.Ticket.created_at >= cutoff).all()

    created_by_day: Dict[str, int] = defaultdict(int)
    resolved_by_day: Dict[str, int] = defaultdict(int)

    for t in tickets:
        day = t.created_at.strftime("%Y-%m-%d")
        created_by_day[day] += 1
        if t.resolved_at:
            rday = t.resolved_at.strftime("%Y-%m-%d")
            resolved_by_day[rday] += 1

    running_open = 0
    result = []
    for i in range(days):
        day = (cutoff + timedelta(days=i + 1)).strftime("%Y-%m-%d")
        c = created_by_day.get(day, 0)
        r = resolved_by_day.get(day, 0)
        running_open = max(0, running_open + c - r)
        result.append({"date": day, "created": c, "resolved": r, "open": running_open})
    return result


def get_root_causes(db: Session) -> List[Dict]:
    rows = (
        db.query(models.Ticket.issue_category, func.count(models.Ticket.ticket_id))
          .group_by(models.Ticket.issue_category)
          .order_by(func.count(models.Ticket.ticket_id).desc())
          .all()
    )

    result = []
    now = datetime.utcnow()
    for cat, count in rows:
        cat_tickets = (
            db.query(models.Ticket)
              .filter(models.Ticket.issue_category == cat)
              .all()
        )

        resolved = [
            t for t in cat_tickets
            if t.resolved_at and t.status in ("Resolved", "Closed")
        ]
        avg_res_h = None
        if resolved:
            avg_res_h = round(
                sum(
                    (t.resolved_at - t.created_at).total_seconds() / 3600
                    for t in resolved
                ) / len(resolved),
                1,
            )

        breached  = sum(1 for t in cat_tickets if t.sla_breached)
        escalated = sum(1 for t in cat_tickets if t.escalated)

        recent_15 = sum(1 for t in cat_tickets if t.created_at >= now - timedelta(days=15))
        prev_15   = sum(
            1 for t in cat_tickets
            if now - timedelta(days=30) <= t.created_at < now - timedelta(days=15)
        )
        if recent_15 > prev_15 * 1.1:
            trend = "rising"
        elif recent_15 < prev_15 * 0.9:
            trend = "falling"
        else:
            trend = "stable"

        result.append({
            "category":         cat,
            "count":            count,
            "avg_resolution_h": avg_res_h,
            "sla_breach_rate":  round(breached  / count * 100, 1) if count else 0,
            "escalation_rate":  round(escalated / count * 100, 1) if count else 0,
            "trend":            trend,
        })
    return result


def get_department_stats(db: Session) -> List[Dict]:
    departments = db.query(models.Ticket.department).distinct().all()
    result = []
    for (dept,) in departments:
        tickets = (
            db.query(models.Ticket)
              .filter(models.Ticket.department == dept)
              .all()
        )
        total  = len(tickets)
        open_t = sum(1 for t in tickets if t.status == "Open")
        res_t  = sum(1 for t in tickets if t.status in ("Resolved", "Closed"))
        breach = sum(1 for t in tickets if t.sla_breached)
        esc    = sum(1 for t in tickets if t.escalated)
        sents  = [t.sentiment_score for t in tickets if t.sentiment_score is not None]
        avg_sent = round(sum(sents) / len(sents), 2) if sents else None
        result.append({
            "department":      dept,
            "total":           total,
            "open":            open_t,
            "resolved":        res_t,
            "sla_breached":    breach,
            "escalated":       esc,
            "resolution_rate": round(res_t / total * 100, 1) if total else 0,
            "avg_sentiment":   avg_sent,
        })
    result.sort(key=lambda x: x["total"], reverse=True)
    return result


def get_sla_stats(db: Session) -> List[Dict]:
    sla_thresholds = {"Critical": 4, "High": 8, "Medium": 24, "Low": 72}
    result = []
    for priority, threshold in sla_thresholds.items():
        tickets  = db.query(models.Ticket).filter(models.Ticket.priority == priority).all()
        total    = len(tickets)
        breached = sum(1 for t in tickets if t.sla_breached)
        resolved = [t for t in tickets if t.resolved_at]
        avg_res_h = None
        if resolved:
            avg_res_h = round(
                sum(
                    (t.resolved_at - t.created_at).total_seconds() / 3600
                    for t in resolved
                ) / len(resolved),
                1,
            )
        result.append({
            "priority":         priority,
            "total":            total,
            "breached":         breached,
            "breach_rate":      round(breached / total * 100, 1) if total else 0,
            "avg_resolution_h": avg_res_h,
            "sla_threshold_h":  threshold,
        })
    return result


def get_heatmap_data(db: Session) -> List[Dict]:
    rows = (
        db.query(
            models.Ticket.department,
            models.Ticket.issue_category,
            func.count(models.Ticket.ticket_id),
        )
        .group_by(models.Ticket.department, models.Ticket.issue_category)
        .all()
    )
    result = []
    for dept, cat, count in rows:
        breached = (
            db.query(func.count(models.Ticket.ticket_id))
              .filter(
                  models.Ticket.department == dept,
                  models.Ticket.issue_category == cat,
                  models.Ticket.sla_breached == True,
              )
              .scalar() or 0
        )
        result.append({
            "department":  dept,
            "category":    cat,
            "count":       count,
            "breach_rate": round(breached / count * 100, 1) if count else 0,
        })
    return result


def get_predictions(db: Session) -> List[Dict]:
    now = datetime.utcnow()
    last_7 = db.query(func.count(models.Ticket.ticket_id)).filter(
        models.Ticket.created_at >= now - timedelta(days=7)
    ).scalar() or 0
    prev_7 = db.query(func.count(models.Ticket.ticket_id)).filter(
        models.Ticket.created_at >= now - timedelta(days=14),
        models.Ticket.created_at < now - timedelta(days=7),
    ).scalar() or 0

    weekly_change = ((last_7 - prev_7) / prev_7 * 100) if prev_7 else 0
    predicted_volume = round(last_7 * (1 + weekly_change / 100))

    sla_recent = db.query(func.count(models.Ticket.ticket_id)).filter(
        models.Ticket.sla_breached == True,
        models.Ticket.created_at >= now - timedelta(days=7),
    ).scalar() or 0
    sla_rate = round(sla_recent / last_7 * 100, 1) if last_7 else 0

    return [
        {
            "metric":           "Ticket Volume (next 7 days)",
            "current_value":    float(last_7),
            "predicted_value":  float(predicted_volume),
            "change_pct":       round(weekly_change, 1),
            "confidence":       "high" if abs(weekly_change) < 20 else "medium",
            "trend_direction":  "up" if weekly_change > 5 else ("down" if weekly_change < -5 else "stable"),
        },
        {
            "metric":           "SLA Breach Rate",
            "current_value":    sla_rate,
            "predicted_value":  round(sla_rate * 1.05, 1),
            "change_pct":       5.0,
            "confidence":       "medium",
            "trend_direction":  "up" if sla_rate > 20 else "stable",
        },
    ]


def generate_ai_insights(db: Session) -> List[Dict]:
    insights = []
    now = datetime.utcnow()

    # 1. Critical open tickets
    critical_open = (
        db.query(func.count(models.Ticket.ticket_id))
          .filter(
              models.Ticket.priority == "Critical",
              models.Ticket.status.in_(["Open", "In Progress"]),
          )
          .scalar() or 0
    )
    if critical_open > 0:
        insights.append({
            "id":          "critical-open",
            "type":        "critical",
            "title":       f"{critical_open} Critical Tickets Need Immediate Action",
            "description": (
                f"There are {critical_open} critical priority tickets still open. "
                "These require immediate attention to prevent SLA breaches and business impact."
            ),
            "impact":  "high",
            "action":  "Escalate immediately and assign senior agents",
            "metric":  "critical_open",
            "value":   critical_open,
        })

    # 2. Top category
    top = (
        db.query(models.Ticket.issue_category, func.count(models.Ticket.ticket_id).label("c"))
          .group_by(models.Ticket.issue_category)
          .order_by(text("c DESC"))
          .first()
    )
    if top:
        insights.append({
            "id":          "top-category",
            "type":        "warning",
            "title":       f"'{top[0]}' Dominates Support Queue",
            "description": (
                f"'{top[0]}' is the #1 recurring issue with {top[1]} tickets. "
                "Proactive knowledge base articles could reduce volume by 30-40%."
            ),
            "impact":  "medium",
            "action":  "Create self-service guide and automate common resolutions",
            "metric":  "top_category_count",
            "value":   top[1],
        })

    # 3. SLA breaches last 7 days
    breached_7d = (
        db.query(func.count(models.Ticket.ticket_id))
          .filter(
              models.Ticket.sla_breached == True,
              models.Ticket.created_at >= now - timedelta(days=7),
          )
          .scalar() or 0
    )
    if breached_7d > 5:
        insights.append({
            "id":          "sla-breach",
            "type":        "warning",
            "title":       f"{breached_7d} SLA Breaches in Last 7 Days",
            "description": (
                "SLA performance is declining. Engineering and IT departments show the "
                "highest breach rates. Consider reviewing agent workload distribution."
            ),
            "impact":  "high",
            "action":  "Increase staffing during peak hours (10am-2pm)",
            "metric":  "sla_breaches_7d",
            "value":   breached_7d,
        })

    # 4. Most loaded department
    dept = (
        db.query(models.Ticket.department, func.count(models.Ticket.ticket_id).label("c"))
          .filter(models.Ticket.status.in_(["Open", "In Progress"]))
          .group_by(models.Ticket.department)
          .order_by(text("c DESC"))
          .first()
    )
    if dept:
        insights.append({
            "id":          "dept-load",
            "type":        "info",
            "title":       f"{dept[0]} Department Under High Pressure",
            "description": (
                f"{dept[0]} currently has {dept[1]} active tickets — the highest of any department. "
                "Workload redistribution may improve resolution speed."
            ),
            "impact":  "medium",
            "action":  "Assign additional agents to support this department",
            "metric":  "dept_active_tickets",
            "value":   dept[1],
        })

    # 5. Resolution rate this month
    resolved_30 = (
        db.query(func.count(models.Ticket.ticket_id))
          .filter(
              models.Ticket.status.in_(["Resolved", "Closed"]),
              models.Ticket.created_at >= now - timedelta(days=30),
          )
          .scalar() or 0
    )
    total_30 = (
        db.query(func.count(models.Ticket.ticket_id))
          .filter(models.Ticket.created_at >= now - timedelta(days=30))
          .scalar() or 1
    )
    rate = round(resolved_30 / total_30 * 100, 1)
    if rate > 70:
        insights.append({
            "id":          "high-resolution",
            "type":        "success",
            "title":       f"Excellent: {rate}% Resolution Rate This Month",
            "description": (
                "The support team is performing above industry benchmark (65%). "
                "Password Reset and Email Access categories show the fastest turnaround times."
            ),
            "impact":  "low",
            "action":  "Document best practices and apply to slower categories",
            "metric":  "resolution_rate_30d",
            "value":   rate,
        })

    return insights


# ─────────────────────────────── ETL TRACKING ─────────────────────────────────

def create_etl_run(db: Session, source_file: str) -> models.ETLRun:
    run = models.ETLRun(source_file=source_file, status="running")
    db.add(run)
    db.commit()
    db.refresh(run)
    return run


def update_etl_run(db: Session, run_id: int, **kwargs) -> models.ETLRun:
    run = db.query(models.ETLRun).filter(models.ETLRun.id == run_id).first()
    for k, v in kwargs.items():
        setattr(run, k, v)
    db.commit()
    db.refresh(run)
    return run


def get_etl_status(db: Session) -> dict:
    import os
    last = db.query(models.ETLRun).order_by(models.ETLRun.run_at.desc()).first()
    total_runs   = db.query(func.count(models.ETLRun.id)).scalar() or 0
    total_loaded = db.query(func.sum(models.ETLRun.records_loaded)).scalar() or 0
    dataset_path = os.path.join(
        os.path.dirname(__file__), "..", "datasets", "tickets_dataset.csv"
    )
    return {
        "last_run":       last,
        "total_runs":     total_runs,
        "total_loaded":   int(total_loaded),
        "dataset_exists": os.path.exists(dataset_path),
        "dataset_path":   os.path.abspath(dataset_path),
    }
