"""
Tickets API routes.

Endpoints (per spec):
    GET    /tickets            List / filter tickets
    GET    /tickets/{id}       Retrieve one
    POST   /tickets            Create
    PUT    /tickets/{id}       Update
    DELETE /tickets/{id}       Delete
    GET    /search             Keyword + filter search

Also exposes:
    GET /dashboard             Aggregate stats for the dashboard page
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status as http_status
from sqlalchemy.orm import Session

import crud
import schemas
from database import get_db

router = APIRouter(tags=["tickets"])


@router.get("/tickets", response_model=List[schemas.TicketOut])
def list_tickets(
    status: Optional[str] = Query(default=None, description="Open | In Progress | Resolved | Closed"),
    category: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None, description="Low | Medium | High | Critical"),
    department: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    return crud.list_tickets(
        db,
        status=status,
        category=category,
        priority=priority,
        department=department,
    )


@router.get("/tickets/{ticket_id}", response_model=schemas.TicketOut)
def get_ticket(ticket_id: int, db: Session = Depends(get_db)):
    record = crud.get_ticket(db, ticket_id)
    if record is None:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_id} not found")
    return record


@router.post(
    "/tickets",
    response_model=schemas.TicketOut,
    status_code=http_status.HTTP_201_CREATED,
)
def create_ticket(payload: schemas.TicketCreate, db: Session = Depends(get_db)):
    return crud.create_ticket(db, payload)


@router.put("/tickets/{ticket_id}", response_model=schemas.TicketOut)
def update_ticket(
    ticket_id: int,
    payload: schemas.TicketUpdate,
    db: Session = Depends(get_db),
):
    updated = crud.update_ticket(db, ticket_id, payload)
    if updated is None:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_id} not found")
    return updated


@router.delete("/tickets/{ticket_id}", status_code=http_status.HTTP_200_OK)
def delete_ticket(ticket_id: int, db: Session = Depends(get_db)):
    if not crud.delete_ticket(db, ticket_id):
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_id} not found")
    return {"message": f"Ticket {ticket_id} deleted"}


@router.get("/search", response_model=List[schemas.TicketOut])
def search_tickets(
    q: Optional[str] = Query(default=None, description="Keyword across name/department/category/description/notes"),
    status: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    priority: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    return crud.search_tickets(
        db, q=q, status=status, category=category, priority=priority
    )


@router.get("/dashboard", response_model=schemas.DashboardStats)
def dashboard(db: Session = Depends(get_db)):
    return crud.dashboard_stats(db)
