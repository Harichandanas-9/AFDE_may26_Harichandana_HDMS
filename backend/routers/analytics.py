"""
Analytics API routes.

Endpoints:
    GET /analytics/overview      Full analytics overview (trends, root cause, etc.)
    GET /analytics/trends        Daily trend data (last N days)
    GET /analytics/root-cause    Root cause analysis by category
    GET /analytics/departments   Department-wise performance
    GET /analytics/sla           SLA monitoring stats
    GET /analytics/heatmap       Department × Category heatmap
    GET /analytics/predictions   Predictive analytics
    GET /analytics/insights      AI-generated insights
    GET /etl/status              ETL pipeline status
    POST /etl/run                Trigger ETL pipeline
"""

import os
import time
import traceback
from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, BackgroundTasks, HTTPException
from sqlalchemy.orm import Session

import crud
import schemas
from database import get_db

router = APIRouter(tags=["analytics"])


# ── Analytics ─────────────────────────────────────────────────────────────────

@router.get("/analytics/trends", response_model=List[schemas.TrendPoint])
def get_trends(days: int = 30, db: Session = Depends(get_db)):
    return crud.get_trends(db, days=days)


@router.get("/analytics/root-cause", response_model=List[schemas.RootCauseItem])
def get_root_causes(db: Session = Depends(get_db)):
    return crud.get_root_causes(db)


@router.get("/analytics/departments", response_model=List[schemas.DepartmentStat])
def get_departments(db: Session = Depends(get_db)):
    return crud.get_department_stats(db)


@router.get("/analytics/sla", response_model=List[schemas.SLAStat])
def get_sla(db: Session = Depends(get_db)):
    return crud.get_sla_stats(db)


@router.get("/analytics/heatmap", response_model=List[schemas.HeatmapCell])
def get_heatmap(db: Session = Depends(get_db)):
    return crud.get_heatmap_data(db)


@router.get("/analytics/predictions", response_model=List[schemas.PredictiveInsight])
def get_predictions(db: Session = Depends(get_db)):
    return crud.get_predictions(db)


@router.get("/analytics/insights", response_model=List[schemas.AIInsight])
def get_insights(db: Session = Depends(get_db)):
    return crud.generate_ai_insights(db)


@router.get("/analytics/overview")
def get_overview(db: Session = Depends(get_db)):
    return {
        "trends":       crud.get_trends(db),
        "root_causes":  crud.get_root_causes(db),
        "departments":  crud.get_department_stats(db),
        "sla_stats":    crud.get_sla_stats(db),
        "heatmap":      crud.get_heatmap_data(db),
        "predictions":  crud.get_predictions(db),
        "ai_insights":  crud.generate_ai_insights(db),
    }


# ── ETL ───────────────────────────────────────────────────────────────────────

@router.get("/etl/status", response_model=schemas.ETLStatus)
def etl_status(db: Session = Depends(get_db)):
    return crud.get_etl_status(db)


def _run_etl(db_url: str, source_file: str, run_id: int):
    """ETL pipeline executed in the background."""
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    engine = create_engine(db_url, connect_args={"check_same_thread": False})
    Session_ = sessionmaker(bind=engine)
    db = Session_()
    start = time.time()
    try:
        import pandas as pd
        import models as _models

        # ── EXTRACT ──────────────────────────────────────────────────────────
        df = pd.read_csv(source_file)
        extracted = len(df)

        # ── TRANSFORM ────────────────────────────────────────────────────────
        df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")

        # Standardise priorities & statuses
        VALID_PRIORITIES = {"Low", "Medium", "High", "Critical"}
        VALID_STATUSES   = {"Open", "In Progress", "Resolved", "Closed"}
        df["priority"] = df["priority"].str.strip().str.title()
        df["status"]   = df["status"].str.strip()
        df.loc[~df["priority"].isin(VALID_PRIORITIES), "priority"] = "Medium"
        df.loc[~df["status"].isin(VALID_STATUSES),     "status"]   = "Open"

        # Fill missing columns
        for col in ["assigned_to","escalation_reason","resolution_notes"]:
            if col not in df.columns:
                df[col] = None
        for col in ["escalated","sla_breached"]:
            if col not in df.columns:
                df[col] = False
            else:
                df[col] = df[col].astype(str).str.strip().isin(["1","True","true","yes"])

        # Parse timestamps
        for col in ["created_at","updated_at","resolved_at","sla_due_at"]:
            if col in df.columns:
                df[col] = pd.to_datetime(df[col], errors="coerce")

        # Sentiment fallback
        if "sentiment_score" not in df.columns:
            sentiment_map = {"Critical": -0.6, "High": -0.3, "Medium": 0.0, "Low": 0.2}
            df["sentiment_score"] = df["priority"].map(sentiment_map)

        # Drop exact duplicates
        before = len(df)
        df.drop_duplicates(subset=["employee_name","issue_category","description","created_at"], inplace=True)
        dupes_removed = before - len(df)
        transformed = len(df)

        # ── LOAD ─────────────────────────────────────────────────────────────
        # Remove previously ETL-loaded records to allow re-runs
        db.query(_models.Ticket).filter(_models.Ticket.source == "etl").delete()
        db.commit()

        loaded = 0
        for _, row in df.iterrows():
            def _str(v):
                return str(v).strip() if pd.notna(v) else None
            def _dt(v):
                if pd.notna(v) and hasattr(v, "to_pydatetime"):
                    return v.to_pydatetime()
                return None
            def _bool(v):
                return bool(v) if pd.notna(v) else False
            def _float(v):
                try:
                    return float(v) if pd.notna(v) else None
                except Exception:
                    return None

            ticket = _models.Ticket(
                employee_name     = _str(row.get("employee_name", "Unknown")),
                department        = _str(row.get("department", "Unknown")),
                issue_category    = _str(row.get("issue_category", "Other")),
                description       = _str(row.get("description", "")),
                priority          = _str(row.get("priority", "Medium")),
                status            = _str(row.get("status", "Open")),
                assigned_to       = _str(row.get("assigned_to")),
                escalated         = _bool(row.get("escalated", False)),
                escalation_reason = _str(row.get("escalation_reason")),
                resolution_notes  = _str(row.get("resolution_notes")),
                resolved_at       = _dt(row.get("resolved_at")),
                sla_due_at        = _dt(row.get("sla_due_at")),
                sla_breached      = _bool(row.get("sla_breached", False)),
                sentiment_score   = _float(row.get("sentiment_score")),
                source            = "etl",
                created_at        = _dt(row.get("created_at")) or datetime.utcnow(),
                updated_at        = _dt(row.get("updated_at")) or datetime.utcnow(),
            )
            db.add(ticket)
            loaded += 1

        db.commit()
        duration = round(time.time() - start, 2)

        # Update run record
        run = db.query(_models.ETLRun).filter(_models.ETLRun.id == run_id).first()
        if run:
            run.records_extracted   = extracted
            run.records_transformed = transformed
            run.records_loaded      = loaded
            run.duplicates_removed  = dupes_removed
            run.status              = "success"
            run.duration_seconds    = duration
            db.commit()

    except Exception as e:
        db.rollback()
        run = db.query(_models.ETLRun).filter(_models.ETLRun.id == run_id).first()
        if run:
            run.status        = "failed"
            run.error_message = traceback.format_exc()[:2000]
            db.commit()
    finally:
        db.close()


@router.post("/etl/run")
def run_etl(background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    dataset_path = os.path.join(
        os.path.dirname(__file__), "..", "..", "datasets", "tickets_dataset.csv"
    )
    dataset_path = os.path.abspath(dataset_path)

    if not os.path.exists(dataset_path):
        raise HTTPException(status_code=404, detail=f"Dataset not found at {dataset_path}")

    run = crud.create_etl_run(db, source_file=dataset_path)
    from database import DATABASE_URL
    background_tasks.add_task(_run_etl, DATABASE_URL, dataset_path, run.id)
    return {
        "message": "ETL pipeline started",
        "run_id": run.id,
        "source_file": dataset_path,
    }
