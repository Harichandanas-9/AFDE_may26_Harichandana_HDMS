import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getTicket, updateTicket, deleteTicket } from '../services/api';
import { PriorityBadge, StatusBadge, EscalatedBadge, SLABadge } from '../components/common/PriorityBadge';
import { getSentimentColor, getSentimentLabel } from '../utils/colors';
import { MOCK_DATA } from '../utils/mockData';
import { useAuth } from '../context/AuthContext';
import './TicketDetails.css';

const STATUS_FLOW = ['Open','In Progress','Resolved','Closed'];

function fmt(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit',
  });
}

export default function TicketDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [ticket, setTicket]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm]       = useState({});
  const [saving, setSaving]   = useState(false);

  /* User-only: description update state */
  const [userDesc, setUserDesc]         = useState('');
  const [savingDesc, setSavingDesc]     = useState(false);
  const [descSaved, setDescSaved]       = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const t = await getTicket(id);
        setTicket(t);
        setForm({ status: t.status, resolution_notes: t.resolution_notes || '', assigned_to: t.assigned_to || '' });
        setUserDesc(t.description || '');
      } catch {
        const mock = MOCK_DATA.tickets.find(t => t.ticket_id === Number(id)) || MOCK_DATA.tickets[0];
        setTicket(mock);
        setForm({ status: mock.status, resolution_notes: mock.resolution_notes || '', assigned_to: mock.assigned_to || '' });
        setUserDesc(mock.description || '');
      } finally { setLoading(false); }
    })();
  }, [id]);

  /* Admin save — status / assigned_to / resolution_notes */
  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await updateTicket(id, form);
      setTicket(updated);
    } catch {
      setTicket(t => ({ ...t, ...form }));
    } finally { setSaving(false); setEditMode(false); }
  };

  /* User save — description only */
  const handleDescSave = async () => {
    if (!userDesc.trim()) return;
    setSavingDesc(true);
    try {
      const updated = await updateTicket(id, { description: userDesc });
      setTicket(updated);
    } catch {
      setTicket(t => ({ ...t, description: userDesc }));
    } finally {
      setSavingDesc(false);
      setDescSaved(true);
      setTimeout(() => setDescSaved(false), 2500);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this ticket permanently?')) return;
    try { await deleteTicket(id); } catch {}
    navigate('/tickets');
  };

  if (loading) return (
    <div className="details-page">
      <div style={{ display:'flex', flexDirection:'column', gap:'16px', padding:'24px' }}>
        <div className="skeleton" style={{ height:'80px', borderRadius:'12px' }} />
        <div className="skeleton" style={{ height:'200px', borderRadius:'12px' }} />
      </div>
    </div>
  );

  if (!ticket) return (
    <div className="details-page">
      <div style={{ padding:'80px', textAlign:'center' }}>
        <div style={{ fontSize:'48px', marginBottom:'16px' }}>🎫</div>
        <h2>Ticket not found</h2>
        <button className="btn btn-primary" style={{ marginTop:'16px' }} onClick={() => navigate('/tickets')}>
          Back to Tickets
        </button>
      </div>
    </div>
  );

  const currentIdx = STATUS_FLOW.indexOf(ticket.status);
  const slaHours = { Critical:4, High:8, Medium:24, Low:72 }[ticket.priority] || 24;
  const created = new Date(ticket.created_at);
  const slaDue  = ticket.sla_due_at ? new Date(ticket.sla_due_at) : new Date(created.getTime() + slaHours * 3600000);
  const resTime = ticket.resolved_at
    ? Math.round((new Date(ticket.resolved_at) - created) / 3600000 * 10) / 10
    : null;

  return (
    <div className="details-page">
      {/* Back */}
      <button className="btn btn-ghost" onClick={() => navigate('/tickets')} style={{ alignSelf:'flex-start', marginBottom:'4px' }}>
        ← Back to Tickets
      </button>

      <div className="details-layout">
        {/* Main */}
        <div className="details-main">

          {/* Header */}
          <div className="glass details-header">
            <div className="details-header-top">
              <div className="details-id">#{ticket.ticket_id}</div>
              <div style={{ display:'flex', gap:'6px', flexWrap:'wrap' }}>
                <PriorityBadge priority={ticket.priority} size="lg" />
                <StatusBadge   status={ticket.status}   size="lg" />
                {ticket.escalated    && <EscalatedBadge />}
                {ticket.sla_breached && <SLABadge breached />}
              </div>
            </div>
            <h1 className="details-title">{ticket.issue_category}</h1>
            <div className="details-meta">
              <span>👤 {ticket.employee_name}</span>
              <span>🏢 {ticket.department}</span>
              <span>📅 {fmt(ticket.created_at)}</span>
              {ticket.assigned_to && <span>👷 Assigned to: {ticket.assigned_to}</span>}
            </div>
          </div>

          {/* Timeline */}
          <div className="glass details-timeline">
            <h3 className="section-title">Lifecycle Timeline</h3>
            <div className="timeline-stages">
              {STATUS_FLOW.map((s, i) => {
                const done   = i <= currentIdx;
                const active = i === currentIdx;
                const colors = { Open:'#3b82f6', 'In Progress':'#8b5cf6', Resolved:'#10b981', Closed:'#64748b' };
                const c = colors[s];
                return (
                  <div key={s} className="timeline-step">
                    <div className={`timeline-dot ${done ? 'done' : ''} ${active ? 'active' : ''}`}
                      style={{ background: done ? c : undefined, boxShadow: active ? `0 0 12px ${c}` : undefined }}
                    >
                      {done && !active ? '✓' : i+1}
                    </div>
                    <div className="timeline-label">
                      <div style={{ fontWeight: active ? 700 : 500, color: done ? 'var(--text-primary)' : 'var(--text-muted)' }}>{s}</div>
                      {active && <div style={{ fontSize:'10px', color: c }}>Current</div>}
                    </div>
                    {i < STATUS_FLOW.length - 1 && (
                      <div className={`timeline-connector ${i < currentIdx ? 'done' : ''}`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div className="glass details-section">
            <h3 className="section-title">Issue Description</h3>
            <p className="details-description">{ticket.description}</p>
          </div>

          {/* ── USER: update description only ─────────────── */}
          {!isAdmin && (
            <div className="glass details-section">
              <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'14px' }}>
                <h3 className="section-title" style={{ marginBottom:0 }}>Update Description</h3>
                <span style={{
                  fontSize:'10px', fontWeight:600, padding:'2px 8px', borderRadius:'20px',
                  background:'rgba(147,51,234,0.1)', color:'#a78bfa',
                  border:'1px solid rgba(147,51,234,0.25)',
                }}>Description only</span>
              </div>
              <p style={{ fontSize:'11px', color:'var(--text-muted)', marginBottom:'12px', lineHeight:1.5 }}>
                You can update your issue description below. Status changes are handled by the support team.
              </p>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  rows={5}
                  value={userDesc}
                  onChange={e => { setUserDesc(e.target.value); setDescSaved(false); }}
                  placeholder="Update your issue description…"
                  style={{ resize:'vertical' }}
                />
                <span style={{ fontSize:'10px', color:'var(--text-muted)', marginTop:'4px', display:'block' }}>
                  {userDesc.length}/500 characters
                </span>
              </div>

              {/* Current status — read-only info for user */}
              <div style={{
                display:'flex', alignItems:'center', gap:'8px',
                padding:'10px 12px', borderRadius:'10px', marginBottom:'12px',
                background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)',
              }}>
                <span style={{ fontSize:'11px', color:'var(--text-muted)' }}>Current Status:</span>
                <span style={{
                  fontSize:'11px', fontWeight:700, padding:'2px 10px', borderRadius:'20px',
                  background: ticket.status === 'Resolved' ? 'rgba(16,185,129,0.15)'
                            : ticket.status === 'In Progress' ? 'rgba(139,92,246,0.15)'
                            : ticket.status === 'Closed' ? 'rgba(100,116,139,0.15)'
                            : 'rgba(59,130,246,0.15)',
                  color: ticket.status === 'Resolved' ? '#10b981'
                       : ticket.status === 'In Progress' ? '#a78bfa'
                       : ticket.status === 'Closed' ? '#94a3b8'
                       : '#60a5fa',
                }}>
                  {ticket.status}
                </span>
                <span style={{ fontSize:'10px', color:'var(--text-muted)', marginLeft:'auto' }}>
                  {ticket.status === 'Resolved' || ticket.status === 'Closed'
                    ? '✅ Ticket is closed — description updates are informational only'
                    : '🔄 Our team is working on this'}
                </span>
              </div>

              <div style={{ display:'flex', gap:'8px', justifyContent:'flex-end', alignItems:'center' }}>
                {descSaved && (
                  <span style={{ fontSize:'12px', color:'#10b981', fontWeight:600 }}>
                    ✓ Description updated
                  </span>
                )}
                <button
                  className="btn btn-primary btn-sm"
                  onClick={handleDescSave}
                  disabled={savingDesc || userDesc === ticket.description || !userDesc.trim()}
                >
                  {savingDesc ? 'Saving…' : '💾 Save Description'}
                </button>
              </div>
            </div>
          )}

          {/* ── ADMIN: full Resolution & Assignment edit ───── */}
          {isAdmin && !editMode && (
            <div className="glass details-section">
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'14px' }}>
                <h3 className="section-title" style={{ marginBottom:0 }}>Resolution & Assignment</h3>
                <button className="btn btn-secondary btn-sm" onClick={() => setEditMode(true)}>✏️ Edit</button>
              </div>
              <div className="resolution-info">
                <div>
                  <span style={{ color:'var(--text-muted)', fontSize:'11px', display:'block', marginBottom:'4px' }}>ASSIGNED TO</span>
                  <span style={{ color:'var(--text-primary)', fontWeight:500 }}>{ticket.assigned_to || '—'}</span>
                </div>
                <div>
                  <span style={{ color:'var(--text-muted)', fontSize:'11px', display:'block', marginBottom:'4px' }}>RESOLUTION NOTES</span>
                  <span style={{ color:'var(--text-secondary)' }}>{ticket.resolution_notes || 'No resolution notes yet.'}</span>
                </div>
              </div>
            </div>
          )}

          {isAdmin && editMode && (
            <div className="glass details-section">
              <h3 className="section-title">Update Ticket</h3>
              <div className="edit-form">
                <div className="form-group">
                  <label>Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    {STATUS_FLOW.map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Assigned To</label>
                  <input value={form.assigned_to} onChange={e => setForm(f => ({ ...f, assigned_to: e.target.value }))} placeholder="Agent name..." />
                </div>
                <div className="form-group">
                  <label>Resolution Notes</label>
                  <textarea rows={4} value={form.resolution_notes} onChange={e => setForm(f => ({ ...f, resolution_notes: e.target.value }))} placeholder="Describe the resolution..." />
                </div>
                <div style={{ display:'flex', gap:'8px', justifyContent:'flex-end' }}>
                  <button className="btn btn-ghost" onClick={() => setEditMode(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
                    {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="details-sidebar">

          {/* KPIs */}
          <div className="glass-elevated details-kpi-card">
            <h3 className="section-title" style={{ fontSize:'12px' }}>Ticket Metrics</h3>
            {[
              { label:'Resolution Time', value: resTime ? `${resTime}h` : '—',          color: '#8b5cf6' },
              { label:'SLA Due',         value: fmt(slaDue),                             color: ticket.sla_breached ? '#ef4444' : '#10b981' },
              { label:'SLA Status',      value: ticket.sla_breached ? '⚡ Breached' : '✓ On Track', color: ticket.sla_breached ? '#ef4444' : '#10b981' },
              { label:'Resolved At',     value: fmt(ticket.resolved_at),                color: '#10b981' },
              { label:'Source',          value: ticket.source || 'manual',               color: '#06b6d4' },
            ].map(({ label, value, color }) => (
              <div key={label} className="kpi-row">
                <span className="kpi-label">{label}</span>
                <span className="kpi-value" style={{ color }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Sentiment */}
          {ticket.sentiment_score !== null && ticket.sentiment_score !== undefined && (
            <div className="glass-elevated details-kpi-card">
              <h3 className="section-title" style={{ fontSize:'12px' }}>User Sentiment</h3>
              <div style={{ textAlign:'center', padding:'10px 0' }}>
                <div style={{ fontSize:'32px', fontWeight:900, color: getSentimentColor(ticket.sentiment_score) }}>
                  {ticket.sentiment_score > 0 ? '+' : ''}{ticket.sentiment_score?.toFixed(2)}
                </div>
                <div style={{ fontSize:'13px', color: getSentimentColor(ticket.sentiment_score), marginTop:'4px' }}>
                  {getSentimentLabel(ticket.sentiment_score)}
                </div>
              </div>
            </div>
          )}

          {/* Escalation */}
          {ticket.escalated && (
            <div className="glass-elevated details-kpi-card" style={{ borderColor: 'rgba(239,68,68,0.3)' }}>
              <h3 className="section-title" style={{ fontSize:'12px', color:'#f87171' }}>⚠ Escalation Info</h3>
              <p style={{ fontSize:'12px', color:'var(--text-secondary)', lineHeight:1.5 }}>
                {ticket.escalation_reason || 'This ticket has been escalated.'}
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="glass-elevated details-kpi-card">
            <h3 className="section-title" style={{ fontSize:'12px' }}>Actions</h3>
            <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
              {isAdmin && (
                <button className="btn btn-primary" onClick={() => setEditMode(true)}>✏️ Edit Ticket</button>
              )}
              <button className="btn btn-secondary" onClick={() => navigate('/tickets')}>← All Tickets</button>
              <button className="btn btn-secondary" onClick={() => navigate('/create')}>+ New Ticket</button>
              {isAdmin && (
                <button className="btn btn-danger" onClick={handleDelete}>🗑 Delete Ticket</button>
              )}
              {!isAdmin && (
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', padding: '8px', background: 'rgba(147,51,234,0.08)', borderRadius: '8px', border: '1px solid rgba(147,51,234,0.2)', textAlign: 'center' }}>
                  🛡️ Switch to Admin to edit or delete
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

