"""
ETL Pipeline — Helpdesk Ticket Management System (Phase 2)

Standalone script to Extract, Transform, and Load ticket data from CSV
into the analytics database.

Usage:
    python etl/etl_pipeline.py
    python etl/etl_pipeline.py --source ../../datasets/tickets_dataset.csv
    python etl/etl_pipeline.py --source <path> --clear
"""

import argparse
import os
import sys
import time
from datetime import datetime

import pandas as pd

# Add parent dir to path so we can import project modules
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from database import SessionLocal, engine, Base
import models

# Ensure tables exist
Base.metadata.create_all(bind=engine)


# ─────────────────────────── CONFIG ──────────────────────────────────────────

DEFAULT_DATASET = os.path.join(
    os.path.dirname(__file__), "..", "..", "datasets", "tickets_dataset.csv"
)

VALID_PRIORITIES = {"Low", "Medium", "High", "Critical"}
VALID_STATUSES   = {"Open", "In Progress", "Resolved", "Closed"}

SENTIMENT_DEFAULTS = {"Critical": -0.6, "High": -0.3, "Medium": 0.0, "Low": 0.2}
SLA_HOURS          = {"Critical": 4,    "High": 8,    "Medium": 24,  "Low": 72}


# ─────────────────────────── EXTRACT ─────────────────────────────────────────

def extract(source_path: str) -> pd.DataFrame:
    print(f"\n[EXTRACT] Reading from: {source_path}")
    df = pd.read_csv(source_path, encoding="utf-8")
    print(f"[EXTRACT] {len(df)} raw records loaded.")
    return df


# ─────────────────────────── TRANSFORM ───────────────────────────────────────

def transform(df: pd.DataFrame) -> pd.DataFrame:
    print("\n[TRANSFORM] Starting transformation pipeline...")
    df = df.copy()

    # Normalize column names
    df.columns = df.columns.str.strip().str.lower().str.replace(" ", "_")

    # ── 1. Data Cleaning ──────────────────────────────────────────────────────
    required = ["employee_name", "department", "issue_category", "description"]
    df.dropna(subset=required, inplace=True)
    df = df[df["description"].str.strip().str.len() > 5]
    print(f"  ► After null/empty drop: {len(df)} records")

    # ── 2. String Normalisation ───────────────────────────────────────────────
    for col in ["employee_name", "department", "issue_category"]:
        df[col] = df[col].astype(str).str.strip().str.title()

    df["description"] = df["description"].astype(str).str.strip()

    # ── 3. Priority & Status Standardisation ─────────────────────────────────
    df["priority"] = df.get("priority", pd.Series(["Medium"] * len(df)))
    df["priority"] = df["priority"].astype(str).str.strip().str.title()
    df.loc[~df["priority"].isin(VALID_PRIORITIES), "priority"] = "Medium"

    df["status"] = df.get("status", pd.Series(["Open"] * len(df)))
    df["status"] = df["status"].astype(str).str.strip()
    df.loc[~df["status"].isin(VALID_STATUSES), "status"] = "Open"

    # ── 4. Boolean Fields ─────────────────────────────────────────────────────
    for col in ["escalated", "sla_breached"]:
        if col in df.columns:
            df[col] = df[col].astype(str).str.strip().isin(["1", "True", "true", "yes"])
        else:
            df[col] = False

    # ── 5. Timestamp Parsing ──────────────────────────────────────────────────
    for col in ["created_at", "updated_at", "resolved_at", "sla_due_at"]:
        if col in df.columns:
            df[col] = pd.to_datetime(df[col], errors="coerce")
        else:
            df[col] = pd.NaT

    # Fill missing created_at with random recent dates
    mask = df["created_at"].isna()
    if mask.any():
        from datetime import timedelta
        import numpy as np
        df.loc[mask, "created_at"] = datetime.utcnow() - pd.to_timedelta(
            np.random.randint(1, 90, mask.sum()), unit="D"
        )

    # Fill updated_at from created_at
    df["updated_at"] = df["updated_at"].fillna(df["created_at"])

    # ── 6. SLA Due Date ───────────────────────────────────────────────────────
    def compute_sla(row):
        if pd.notna(row.get("sla_due_at")):
            return row["sla_due_at"]
        h = SLA_HOURS.get(row["priority"], 24)
        return row["created_at"] + pd.Timedelta(hours=h)

    df["sla_due_at"] = df.apply(compute_sla, axis=1)

    # Recalculate sla_breached for open tickets
    now = pd.Timestamp.utcnow().tz_localize(None)
    open_mask = df["status"].isin(["Open", "In Progress"])
    df.loc[open_mask, "sla_breached"] = (
        df.loc[open_mask, "sla_due_at"].dt.tz_localize(None) < now
    )

    # ── 7. Sentiment Score ────────────────────────────────────────────────────
    if "sentiment_score" not in df.columns:
        df["sentiment_score"] = df["priority"].map(SENTIMENT_DEFAULTS)
    df["sentiment_score"] = pd.to_numeric(df["sentiment_score"], errors="coerce")
    df["sentiment_score"].fillna(df["priority"].map(SENTIMENT_DEFAULTS), inplace=True)
    df["sentiment_score"] = df["sentiment_score"].clip(-1.0, 1.0)

    # ── 8. Optional Columns ───────────────────────────────────────────────────
    for col in ["assigned_to", "escalation_reason", "resolution_notes"]:
        if col not in df.columns:
            df[col] = None
        else:
            df[col] = df[col].where(df[col].notna(), None)

    # ── 9. Deduplication ─────────────────────────────────────────────────────
    before = len(df)
    df.drop_duplicates(
        subset=["employee_name", "issue_category", "description", "created_at"],
        inplace=True,
    )
    dupes = before - len(df)
    print(f"  ► Duplicates removed: {dupes}")
    print(f"  ► After transform:    {len(df)} clean records")

    df["source"] = "etl"
    return df, dupes


# ─────────────────────────── LOAD ────────────────────────────────────────────

def load(df: pd.DataFrame, db, run_id: int, clear_existing: bool = True) -> int:
    print(f"\n[LOAD] Loading {len(df)} records into database...")

    if clear_existing:
        deleted = db.query(models.Ticket).filter(models.Ticket.source == "etl").delete()
        db.commit()
        print(f"  ► Cleared {deleted} existing ETL records")

    loaded = 0
    for _, row in df.iterrows():
        def _str(v):
            return str(v).strip() if pd.notna(v) and str(v).strip() else None
        def _dt(v):
            if pd.notna(v):
                v = pd.Timestamp(v)
                return v.tz_localize(None).to_pydatetime() if v.tzinfo else v.to_pydatetime()
            return None
        def _bool(v):
            if isinstance(v, bool):
                return v
            return str(v).strip() in ("True", "true", "1", "yes") if pd.notna(v) else False
        def _float(v):
            try:
                return float(v) if pd.notna(v) else None
            except Exception:
                return None

        ticket = models.Ticket(
            employee_name     = _str(row.get("employee_name")) or "Unknown",
            department        = _str(row.get("department"))    or "Unknown",
            issue_category    = _str(row.get("issue_category"))or "Other",
            description       = _str(row.get("description"))   or "",
            priority          = _str(row.get("priority"))       or "Medium",
            status            = _str(row.get("status"))         or "Open",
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

        if loaded % 50 == 0:
            db.commit()
            print(f"  ► Committed {loaded} records...")

    db.commit()
    print(f"[LOAD] ✅ Successfully loaded {loaded} records.")
    return loaded


# ─────────────────────────── MAIN ────────────────────────────────────────────

def run_pipeline(source: str = None, clear: bool = True):
    source = os.path.abspath(source or DEFAULT_DATASET)
    if not os.path.exists(source):
        print(f"[ERROR] Dataset not found: {source}")
        sys.exit(1)

    db   = SessionLocal()
    start = time.time()

    # Record ETL run
    run = models.ETLRun(source_file=source, status="running")
    db.add(run)
    db.commit()
    db.refresh(run)

    try:
        raw_df  = extract(source)
        clean_df, dupes = transform(raw_df)
        loaded  = load(clean_df, db, run.id, clear_existing=clear)
        duration = round(time.time() - start, 2)

        run.records_extracted   = len(raw_df)
        run.records_transformed = len(clean_df)
        run.records_loaded      = loaded
        run.duplicates_removed  = dupes
        run.status              = "success"
        run.duration_seconds    = duration
        db.commit()

        print(f"\n{'='*50}")
        print(f"  ETL PIPELINE COMPLETE")
        print(f"{'='*50}")
        print(f"  Source:      {source}")
        print(f"  Extracted:   {len(raw_df)} records")
        print(f"  Transformed: {len(clean_df)} records")
        print(f"  Duplicates:  {dupes} removed")
        print(f"  Loaded:      {loaded} records")
        print(f"  Duration:    {duration}s")
        print(f"{'='*50}\n")

    except Exception as e:
        db.rollback()
        import traceback
        run.status = "failed"
        run.error_message = traceback.format_exc()[:2000]
        db.commit()
        print(f"[ERROR] ETL failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="HDMS ETL Pipeline")
    parser.add_argument("--source", default=None, help="Path to CSV dataset")
    parser.add_argument("--clear",  action="store_true", default=True, help="Clear existing ETL data before loading")
    args = parser.parse_args()
    run_pipeline(source=args.source, clear=args.clear)
