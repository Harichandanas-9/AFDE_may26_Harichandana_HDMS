# Helpdesk Ticket Management System — API Reference

Base URL (local dev): `http://127.0.0.1:8000`

All endpoints return JSON. The interactive Swagger UI is available at `/docs`,
and ReDoc at `/redoc`.

---

## Resource: Tickets

### `GET /tickets`
List all tickets (most recent first). Optional query params:
- `status` — `Open` | `In Progress` | `Resolved` | `Closed`
- `category` — case-insensitive substring match on `issue_category`
- `priority` — `Low` | `Medium` | `High` | `Critical`
- `department` — case-insensitive substring match on department

```bash
curl http://127.0.0.1:8000/tickets
curl "http://127.0.0.1:8000/tickets?status=Open"
curl "http://127.0.0.1:8000/tickets?priority=Critical"
curl "http://127.0.0.1:8000/tickets?category=VPN"
```

Response `200 OK`:

```json
[
  {
    "ticket_id": 1,
    "employee_name": "Ananya Kapoor",
    "department": "Engineering",
    "issue_category": "VPN Issue",
    "description": "Cannot connect to corporate VPN from home network.",
    "priority": "High",
    "status": "Open",
    "resolution_notes": null,
    "created_at": "2026-05-16T12:34:56.000",
    "updated_at": "2026-05-16T12:34:56.000"
  }
]
```

---

### `GET /tickets/{id}`
Retrieve a single ticket by ID.

```bash
curl http://127.0.0.1:8000/tickets/1
```

`404 Not Found` if the ID doesn't exist.

---

### `POST /tickets`
Create a new ticket.

Body:

```json
{
  "employee_name": "Ananya Kapoor",
  "department": "Engineering",
  "issue_category": "VPN Issue",
  "description": "Cannot connect to corporate VPN from home network.",
  "priority": "High"
}
```

```bash
curl -X POST http://127.0.0.1:8000/tickets \
  -H "Content-Type: application/json" \
  -d '{"employee_name":"Ananya","department":"Engineering","issue_category":"VPN Issue","description":"VPN not connecting","priority":"High"}'
```

Response `201 Created`: full ticket object including `ticket_id`, `status` (`Open` by default) and timestamps.

Validation errors return `422 Unprocessable Entity`.

Allowed values:
- `priority`: `Low`, `Medium`, `High`, `Critical`
- `status`: `Open`, `In Progress`, `Resolved`, `Closed` (defaults to `Open` on create)

---

### `PUT /tickets/{id}`
Update an existing ticket. All fields optional — pass only the ones you want to change. This is how a support admin moves a ticket through its workflow.

```bash
# Move a ticket to "In Progress"
curl -X PUT http://127.0.0.1:8000/tickets/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "In Progress"}'

# Resolve it with notes
curl -X PUT http://127.0.0.1:8000/tickets/1 \
  -H "Content-Type: application/json" \
  -d '{"status": "Resolved", "resolution_notes": "Pushed updated VPN profile via MDM."}'
```

`200 OK` returns the updated object. `404` if not found.

---

### `DELETE /tickets/{id}`
Delete a ticket.

```bash
curl -X DELETE http://127.0.0.1:8000/tickets/1
```

`200 OK`:

```json
{"message": "Ticket 1 deleted"}
```

---

## Search

### `GET /search`
Combined keyword + filter search. Any combination of query params is allowed.

- `q` — searches `employee_name`, `department`, `issue_category`, `description`, `resolution_notes`
- `status` — `Open` | `In Progress` | `Resolved` | `Closed`
- `category` — substring match on `issue_category`
- `priority` — `Low` | `Medium` | `High` | `Critical`

```bash
curl "http://127.0.0.1:8000/search?q=VPN"
curl "http://127.0.0.1:8000/search?q=laptop&status=Open"
curl "http://127.0.0.1:8000/search?category=Password&priority=High"
```

Returns the same array shape as `GET /tickets`.

---

## Dashboard

### `GET /dashboard`
Aggregated stats for the dashboard page.

```bash
curl http://127.0.0.1:8000/dashboard
```

Response:

```json
{
  "total_tickets": 12,
  "open_tickets": 4,
  "in_progress_tickets": 3,
  "resolved_tickets": 4,
  "closed_tickets": 1,
  "by_priority": { "High": 5, "Medium": 4, "Low": 2, "Critical": 1 },
  "by_category": { "VPN Issue": 3, "Password Reset": 2, "Laptop Issue": 4, "Email Access": 3 },
  "recent_tickets": [ /* 5 most recent ticket objects */ ]
}
```

---

## Meta

### `GET /health`
Liveness check.

```json
{"status": "ok"}
```

---

## Error format

Errors use FastAPI's default JSON shape:

```json
{ "detail": "Ticket 999 not found" }
```

Validation errors:

```json
{
  "detail": [
    {
      "loc": ["body", "priority"],
      "msg": "Value error, priority must be one of ['Critical', 'High', 'Low', 'Medium']",
      "type": "value_error"
    }
  ]
}
```

---

## Ticket Lifecycle

A typical ticket flows through these statuses:

```
[Open] ── support admin picks it up ──▶ [In Progress]
   │                                          │
   │                                          ▼
   │   ◀── re-opens on follow-up ──    [Resolved]
   │                                          │
   ▼                                          ▼
[Closed]  ◀────────────  no further activity / customer confirmed
```
