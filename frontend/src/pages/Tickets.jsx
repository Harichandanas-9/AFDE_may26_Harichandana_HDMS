import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PriorityBadge, StatusBadge, EscalatedBadge, SLABadge } from '../components/common/PriorityBadge';
import { getTickets, deleteTicket, updateTicket } from '../services/api';
import { MOCK_DATA } from '../utils/mockData';
import { useAuth } from '../context/AuthContext';
import './Tickets.css';

const CATEGORIES = [
  'All',
  'VPN Issue',
  'Password Reset',
  'Software Installation',
  'Laptop Issue',
  'Email Access',
  'Network Connectivity',
  'Hardware Request',
  'Application Crash',
  'Printer Issue',
  'Data Recovery',
  'Access Permission',
  'System Slowdown',
];

const STATUSES = ['All', 'Open', 'In Progress', 'Resolved', 'Closed'];

const PRIORITIES = ['All', 'Critical', 'High', 'Medium', 'Low'];

function formatDate(iso) {
  if (!iso) return '—';

  const d = new Date(iso);

  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function Tickets() {
  const { isAdmin } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');
  const [filterPriority, setFilterPriority] = useState('All');
  const [filterCategory, setFilterCategory] = useState('All');

  const [viewMode, setViewMode] = useState('table');
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(null);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Auto-populate search from URL
  useEffect(() => {
    const q = searchParams.get('q');

    if (q) {
      setSearch(q);
    }
  }, [searchParams]);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const data = await getTickets({ limit: 300 });
      setTickets(data);
    } catch {
      setTickets(MOCK_DATA.tickets);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Filtering
  useEffect(() => {
    let data = [...tickets];

    if (search.trim()) {
      const q = search.toLowerCase();

      data = data.filter(
        (t) =>
          t.employee_name?.toLowerCase().includes(q) ||
          t.department?.toLowerCase().includes(q) ||
          t.issue_category?.toLowerCase().includes(q) ||
          t.description?.toLowerCase().includes(q) ||
          String(t.ticket_id).includes(q)
      );
    }

    if (filterStatus !== 'All') {
      data = data.filter((t) => t.status === filterStatus);
    }

    if (filterPriority !== 'All') {
      data = data.filter((t) => t.priority === filterPriority);
    }

    if (filterCategory !== 'All') {
      data = data.filter((t) => t.issue_category === filterCategory);
    }

    setFiltered(data);
  }, [tickets, search, filterStatus, filterPriority, filterCategory]);

  const handleStatusAdvance = async (ticket) => {
    const next = {
      Open: 'In Progress',
      'In Progress': 'Resolved',
      Resolved: 'Closed',
    }[ticket.status];

    if (!next) return;

    setUpdating(ticket.ticket_id);

    try {
      const updated = await updateTicket(ticket.ticket_id, {
        status: next,
      });

      setTickets((prev) =>
        prev.map((t) =>
          t.ticket_id === ticket.ticket_id ? updated : t
        )
      );
    } catch {
      setTickets((prev) =>
        prev.map((t) =>
          t.ticket_id === ticket.ticket_id
            ? { ...t, status: next }
            : t
        )
      );
    } finally {
      setUpdating(null);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this ticket?')) return;

    try {
      await deleteTicket(id);
    } catch {}

    setTickets((prev) =>
      prev.filter((t) => t.ticket_id !== id)
    );
  };

  const kanbanCols = [
    'Open',
    'In Progress',
    'Resolved',
    'Closed',
  ];

  const kanbanData = kanbanCols.reduce((acc, s) => {
    acc[s] = filtered.filter((t) => t.status === s);
    return acc;
  }, {});

  const colColors = {
    Open: '#3b82f6',
    'In Progress': '#8b5cf6',
    Resolved: '#10b981',
    Closed: '#64748b',
  };

  if (loading) {
    return (
      <div className="tickets-page">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            padding: '24px',
          }}
        >
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="skeleton"
              style={{
                height: '56px',
                borderRadius: '10px',
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="tickets-page">
      {/* Controls */}
      <div className="tickets-controls glass">
        <div className="search-wrap">
          <span>🔍</span>

          <input
            placeholder="Search tickets, names, departments..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              outline: 'none',
              padding: '0 8px',
              fontSize: '13px',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          {STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>

        <select
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
        >
          {PRIORITIES.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          {CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <div className="view-toggle">
          <button
            className={`view-btn ${
              viewMode === 'table' ? 'active' : ''
            }`}
            onClick={() => setViewMode('table')}
          >
            ☰ Table
          </button>

          <button
            className={`view-btn ${
              viewMode === 'kanban' ? 'active' : ''
            }`}
            onClick={() => setViewMode('kanban')}
          >
            ⊞ Kanban
          </button>
        </div>

        <span className="tickets-count">
          {filtered.length} tickets
        </span>

        <button
          className="btn btn-primary btn-sm"
          onClick={() => navigate('/create')}
        >
          + New
        </button>
      </div>

      {/* TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="glass tickets-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Issue</th>
                <th>Employee</th>
                <th>Department</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Flags</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((t) => (
                <tr
                  key={t.ticket_id}
                  className={
                    selected === t.ticket_id
                      ? 'selected-row'
                      : ''
                  }
                >
                  <td
                    style={{
                      color: 'var(--text-muted)',
                      fontWeight: 600,
                      fontSize: '12px',
                    }}
                  >
                    #{t.ticket_id}
                  </td>

                  <td style={{ maxWidth: '220px' }}>
                    <div className="td-issue">
                      <span className="td-category">
                        {t.issue_category}
                      </span>

                      <span className="td-desc truncate">
                        {t.description}
                      </span>
                    </div>
                  </td>

                  <td
                    style={{
                      fontWeight: 500,
                      fontSize: '13px',
                    }}
                  >
                    {t.employee_name}
                  </td>

                  <td
                    style={{
                      fontSize: '12px',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {t.department}
                  </td>

                  <td>
                    <PriorityBadge priority={t.priority} />
                  </td>

                  <td>
                    <StatusBadge status={t.status} />
                  </td>

                  <td>
                    <div
                      style={{
                        display: 'flex',
                        gap: '4px',
                        flexWrap: 'wrap',
                      }}
                    >
                      {t.escalated && <EscalatedBadge />}
                      {t.sla_breached && (
                        <SLABadge breached />
                      )}
                    </div>
                  </td>

                  <td
                    style={{
                      fontSize: '11px',
                      color: 'var(--text-muted)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {formatDate(t.created_at)}
                  </td>

                  <td>
                    <div className="td-actions">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() =>
                          navigate(`/tickets/${t.ticket_id}`)
                        }
                      >
                        View
                      </button>

                      {t.status !== 'Closed' && (
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() =>
                            handleStatusAdvance(t)
                          }
                          disabled={
                            updating === t.ticket_id
                          }
                        >
                          {updating === t.ticket_id
                            ? '…'
                            : '→'}
                        </button>
                      )}

                      {isAdmin && (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() =>
                            handleDelete(t.ticket_id)
                          }
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="empty-row"
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '32px',
                          marginBottom: '8px',
                        }}
                      >
                        🎫
                      </div>

                      <div
                        style={{
                          fontSize: '14px',
                          fontWeight: 600,
                          color: 'var(--text-secondary)',
                        }}
                      >
                        No tickets found
                      </div>

                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--text-muted)',
                          marginTop: '4px',
                        }}
                      >
                        Try adjusting filters or run the ETL pipeline
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* KANBAN VIEW */}
      {viewMode === 'kanban' && (
        <div className="kanban-board">
          {kanbanCols.map((col) => (
            <div
              key={col}
              className="kanban-col glass"
            >
              <div
                className="kanban-col-header"
                style={{
                  borderColor: colColors[col],
                }}
              >
                <span
                  className="kanban-col-dot"
                  style={{
                    background: colColors[col],
                  }}
                />

                <span className="kanban-col-title">
                  {col}
                </span>

                <span className="kanban-col-count">
                  {kanbanData[col].length}
                </span>
              </div>

              <div className="kanban-cards">
                {kanbanData[col].map((t) => (
                  <div
                    key={t.ticket_id}
                    className="kanban-card glass-elevated"
                    onClick={() =>
                      navigate(`/tickets/${t.ticket_id}`)
                    }
                  >
                    <div className="kanban-card-top">
                      <span className="kanban-id">
                        #{t.ticket_id}
                      </span>

                      <PriorityBadge priority={t.priority} />
                    </div>

                    <div className="kanban-issue">
                      {t.issue_category}
                    </div>

                    <div className="kanban-desc truncate">
                      {t.description}
                    </div>

                    <div className="kanban-card-bot">
                      <span className="kanban-dept">
                        {t.department}
                      </span>

                      <div
                        style={{
                          display: 'flex',
                          gap: '4px',
                        }}
                      >
                        {t.sla_breached && (
                          <SLABadge breached />
                        )}

                        {t.escalated && (
                          <EscalatedBadge />
                        )}
                      </div>
                    </div>

                    <div className="kanban-employee">
                      {t.employee_name} ·{' '}
                      {formatDate(t.created_at)}
                    </div>
                  </div>
                ))}

                {kanbanData[col].length === 0 && (
                  <div className="kanban-empty">
                    No {col.toLowerCase()} tickets
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}