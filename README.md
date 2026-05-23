# HDMS — Helpdesk Ticket Management System
### AFDE_MAY26 | Harichandana | Phase 1 + Phase 2

A **premium AI-powered enterprise helpdesk platform** built with React 19 + FastAPI + SQLite.
Features a complete ETL pipeline, advanced analytics, role-based authentication, and a modern glassmorphism UI.

---

## Screenshots

| Dashboard | Analytics | Tickets |
|-----------|-----------|---------|
| ![Dashboard](screenshots/HMS_dashboard_localhost.jpeg) | ![Analytics](screenshots/HMS_testing_localhost.jpeg) | ![Tickets](screenshots/HMS_openticket_localhost.jpeg) |

---

## Features

### Phase 1 — Core CRUD Platform
- **Ticket Lifecycle Management** — Create, view, update, delete support tickets
- **Status Progression** — Open → In Progress → Resolved → Closed
- **Priority System** — Critical / High / Medium / Low with color-coded badges
- **Table + Kanban Views** — Toggle between grid and Kanban board on Tickets page
- **Advanced Filtering** — Filter by status, priority, category; real-time search
- **SLA Monitoring** — Per-priority SLA thresholds (Critical: 4h, High: 8h, Medium: 24h, Low: 72h)
- **Ticket Detail View** — Full lifecycle timeline, sentiment score, escalation info

### Phase 2 — ETL Pipeline + AI Analytics
- **ETL Pipeline** — Extract (CSV) → Transform (clean/validate/deduplicate) → Load (SQLite)
- **Admin-Protected ETL** — Only Admin role can trigger pipeline runs
- **Dashboard Analytics** — 8 KPI cards, trend charts, priority/status donuts, department bars
- **Root Cause Analysis** — Volume + breach rates, risk matrix, trend indicators, AI recommendations
- **Advanced Analytics** — 5-tab page: Root Cause, Departments, SLA Analysis, Predictions, Sentiment
- **AI Insight Feed** — Auto-generated actionable insights with impact classification
- **Predictive Analytics** — 9-month ticket volume forecast with trend modelling
- **Sentiment Analysis** — Scatter plot, department-level averages, distribution breakdown
- **System Health Score** — Animated circular KPI gauge

### Authentication & Role Management
- **Participant Role** — Submit tickets, track status, view lifecycle (no auth required)
- **Admin Role** — 4-digit PIN authentication with lockout protection (3 attempts / 30s lockout)
- **Dedicated Admin Login Page** — `/admin/login` with glassmorphism design
- **Protected Routes** — ETL Pipeline route gated behind AdminRoute guard
- **PIN Management** — Change PIN from Admin Settings modal; reset to default
- **Role Badge** — Visual indicator in sidebar (🛡️ Admin / 👤 Participant)

### UI/UX
- **Glassmorphism Design** — `backdrop-filter: blur()` across all cards
- **Dark Theme** — Deep navy (#0a0f1e) with vibrant accent system
- **Animated Counters** — Smooth ease-out cubic animation on all KPI values
- **Skeleton Loaders** — Shimmer placeholders during data fetch
- **Stagger Animations** — Sequential card fade-ins on page load
- **Responsive Layout** — Mobile-first, works from 360px to 1920px
- **Collapsible Sidebar** — Reduces to icon-only mode
- **Smart Search** — Header global search navigates to `/tickets?q=...`
- **Demo Mode Banner** — Shows when backend is offline, uses 250-ticket mock dataset

---

## Tech Stack

| Layer     | Technology |
|-----------|-----------|
| Frontend  | React 19, Vite 8, React Router DOM v7 |
| Charts    | Recharts (Area, Bar, Pie, Radar, Scatter, Line) |
| HTTP      | Axios with 8s timeout + mock fallback |
| Backend   | FastAPI 0.111, Python 3.11 |
| ORM       | SQLAlchemy 2.0 |
| Validation| Pydantic v2 |
| Database  | SQLite |
| ETL       | Pandas 2.2 |
| Auth      | React Context + localStorage PIN |

---

## Project Structure

```
AFDE_may26_Harichandana_HDMS-main/
├── backend/
│   ├── main.py              # FastAPI app + CORS
│   ├── database.py          # SQLAlchemy engine + session
│   ├── models.py            # ORM models (Ticket, ETLRun)
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── crud.py              # Database operations
│   ├── init_db.py           # DB initialisation script
│   └── routers/
│       ├── tickets.py       # CRUD + search + dashboard endpoints
│       └── analytics.py     # Trends, root cause, SLA, predictions, ETL
│   └── etl/
│       └── etl_pipeline.py  # Extract → Transform → Load pipeline
├── datasets/
│   └── tickets_dataset.csv  # 250 enterprise ticket records
├── frontend/
│   └── src/
│       ├── pages/           # Dashboard, Analytics, Tickets, RootCause, Create, ETL, AdminLogin
│       ├── components/
│       │   ├── layout/      # Header, Sidebar
│       │   ├── dashboard/   # StatsCard, AIInsightWidget
│       │   └── common/      # PriorityBadge, PinModal, RoleAvatarSwitcher, AdminSettings
│       ├── context/         # AuthContext (role management)
│       ├── services/        # api.js (Axios client)
│       └── utils/           # colors.js, mockData.js
├── database/
│   └── schema.sql
├── docs/
│   └── API.md
├── screenshots/
└── R & I/                   # Phase 1 & 2 Instructions + Requirements
```

---

## Setup & Run

### Backend
```bash
cd backend
pip install fastapi uvicorn sqlalchemy pydantic pandas python-dotenv
python init_db.py          # Create database tables
uvicorn main:app --reload  # Start API at http://localhost:8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev               # Start at http://localhost:5173
```

### Run ETL Pipeline
1. Log in as Admin (PIN: `1234`)
2. Navigate to **ETL Pipeline** in sidebar
3. Click **▶ Run ETL Pipeline**
4. Watch stages: Extract → Transform → Load

### API Docs
Visit `http://localhost:8000/docs` for the interactive Swagger UI.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET    | `/tickets` | List all tickets (filterable) |
| POST   | `/tickets` | Create new ticket |
| GET    | `/tickets/{id}` | Get ticket by ID |
| PUT    | `/tickets/{id}` | Update ticket |
| DELETE | `/tickets/{id}` | Delete ticket |
| GET    | `/dashboard` | Dashboard KPI stats |
| GET    | `/analytics/trends` | 30-day volume trends |
| GET    | `/analytics/root-cause` | Root cause breakdown |
| GET    | `/analytics/departments` | Department performance |
| GET    | `/analytics/sla` | SLA compliance stats |
| GET    | `/analytics/predictions` | Predictive forecast |
| GET    | `/analytics/insights` | AI-generated insights |
| GET    | `/etl/status` | ETL run history |
| POST   | `/etl/run` | Trigger ETL pipeline |
| GET    | `/health` | Health check |

---

## Dataset

250 enterprise ticket records spanning 90 days across 8 departments:
**Engineering, Marketing, Finance, HR, Sales, IT, Operations, Legal**

12 categories: VPN Issue, Password Reset, Software Installation, Laptop Issue, Email Access, Network Connectivity, Hardware Request, Application Crash, Printer Issue, Data Recovery, Access Permission, System Slowdown

Each ticket includes: priority, status, sentiment score, SLA breach flag, escalation flag, resolution time, and assigned agent.

---

## Admin Authentication

- Default PIN: **1234**
- Max attempts: 3 before 30-second lockout
- Change PIN: Admin Settings → Change PIN tab
- PIN stored in `localStorage` (key: `hdms_admin_pin`)
- Admin features: ETL Pipeline, Delete tickets, Edit tickets, Admin Settings

---

## Workflow

### Participant Flow
1. Navigate to **New Ticket** (✏️)
2. Fill form — AI suggests priority + description based on category
3. Submit → ticket created and visible in Tickets list
4. Track progress via status badges and lifecycle timeline

### Admin Flow
1. Click 🛡️ Admin avatar in header → Enter PIN (`1234`)
2. Access ETL Pipeline, Delete/Edit tickets, full analytics
3. Run ETL → data loads from CSV → analytics update
4. Monitor SLA, escalations, and AI insights on Dashboard

---

*Built for AFDE_MAY26 capstone project — Phase 1 + Phase 2 complete.*
