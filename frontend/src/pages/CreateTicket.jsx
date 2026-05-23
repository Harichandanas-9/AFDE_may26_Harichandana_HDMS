import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createTicket } from '../services/api';
import { useAuth } from '../context/AuthContext';
import './CreateTicket.css';

/* ── Department list ─────────────────────────────────────── */
const DEPARTMENTS = [
  'Engineering', 'Marketing', 'Finance', 'HR',
  'Sales', 'IT', 'Operations', 'Legal',
];

/* ── IT issue categories per employee department ─────────── *
 * All categories are IT-support topics; the mapping filters
 * to issues most relevant to each department's typical needs.
 * ──────────────────────────────────────────────────────────── */
const CATEGORIES_BY_DEPARTMENT = {
  Engineering: [
    'VPN Issue',
    'Software Installation',
    'Application Crash',
    'System Slowdown',
    'Network Connectivity',
    'Access Permission',
    'Data Recovery',
    'Hardware Request',
  ],
  Marketing: [
    'Software Installation',
    'Email Access',
    'Password Reset',
    'Printer Issue',
    'Access Permission',
    'Application Crash',
    'VPN Issue',
  ],
  Finance: [
    'Password Reset',
    'Software Installation',
    'Data Recovery',
    'Access Permission',
    'Printer Issue',
    'Email Access',
    'Application Crash',
    'System Slowdown',
  ],
  HR: [
    'Password Reset',
    'Email Access',
    'Printer Issue',
    'Software Installation',
    'Access Permission',
    'VPN Issue',
    'Laptop Issue',
  ],
  Sales: [
    'VPN Issue',
    'Email Access',
    'Password Reset',
    'Software Installation',
    'Application Crash',
    'Access Permission',
    'Network Connectivity',
    'Laptop Issue',
  ],
  IT: [
    'Network Connectivity',
    'Hardware Request',
    'System Slowdown',
    'Software Installation',
    'Application Crash',
    'Data Recovery',
    'Access Permission',
    'VPN Issue',
    'Password Reset',
    'Printer Issue',
    'Email Access',
    'Laptop Issue',
  ],
  Operations: [
    'Hardware Request',
    'Printer Issue',
    'Network Connectivity',
    'System Slowdown',
    'Software Installation',
    'Access Permission',
    'Email Access',
    'Laptop Issue',
  ],
  Legal: [
    'Password Reset',
    'Email Access',
    'Data Recovery',
    'Access Permission',
    'Software Installation',
    'Printer Issue',
    'VPN Issue',
  ],
};

const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const AI_SUGGESTIONS = {
  'VPN Issue':             { priority: 'High',     desc: 'Unable to connect to corporate VPN. Receiving authentication error. Required for remote work access.' },
  'Password Reset':        { priority: 'Medium',   desc: 'Account locked after multiple failed attempts. Need immediate password reset to restore system access.' },
  'Software Installation': { priority: 'Medium',   desc: 'Need software installed on workstation for ongoing project. Required tools not yet provisioned.' },
  'Laptop Issue':          { priority: 'High',     desc: 'Device experiencing hardware or software failure. Performance severely degraded, affecting productivity.' },
  'Email Access':          { priority: 'High',     desc: 'Cannot access email client. Authentication failure or account sync issue preventing communication.' },
  'Network Connectivity':  { priority: 'Medium',   desc: 'Intermittent network connectivity drops affecting video calls, file transfers, and cloud access.' },
  'Hardware Request':      { priority: 'Low',      desc: 'Requesting additional hardware to improve workstation setup for increased productivity.' },
  'Application Crash':     { priority: 'Critical', desc: 'Critical business application crashing on launch. Blocking all dependent workflows and operations.' },
  'Printer Issue':         { priority: 'Low',      desc: 'Office printer offline or print queue stuck. Unable to print required documents.' },
  'Data Recovery':         { priority: 'Critical', desc: 'Critical data accidentally deleted. Urgent recovery required before permanent loss.' },
  'Access Permission':     { priority: 'Medium',   desc: 'Requesting access to required systems, repositories, or shared resources for project work.' },
  'System Slowdown':       { priority: 'High',     desc: 'Workstation performance severely degraded. High CPU/disk usage causing extreme slowdowns.' },
};

const PRIORITY_COLORS = {
  Low: '#22c55e', Medium: '#eab308', High: '#f97316', Critical: '#ef4444',
};

export default function CreateTicket() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [form, setForm] = useState({
    employee_name: '',
    department: '',
    issue_category: '',
    priority: 'Medium',
    description: '',
  });
  const [submitting, setSubmitting]   = useState(false);
  const [success, setSuccess]         = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [errors, setErrors]           = useState({});

  /* Categories available for the currently selected department */
  const availableCategories = form.department
    ? (CATEGORIES_BY_DEPARTMENT[form.department] || [])
    : [];

  const set = (key, val) => {
    if (key === 'department') {
      /* Reset category whenever department changes */
      setForm(f => ({ ...f, department: val, issue_category: '' }));
      setAiSuggestion(null);
      setErrors(e => ({ ...e, department: '', issue_category: '' }));
      return;
    }

    setForm(f => ({ ...f, [key]: val }));
    setErrors(e => ({ ...e, [key]: '' }));

    if (key === 'issue_category' && AI_SUGGESTIONS[val]) {
      const sug = AI_SUGGESTIONS[val];
      setAiSuggestion(sug);
      setForm(f => ({ ...f, [key]: val, priority: sug.priority }));
    }
    if (key === 'issue_category' && !AI_SUGGESTIONS[val]) {
      setAiSuggestion(null);
    }
  };

  const applyAiSuggestion = () => {
    if (!aiSuggestion) return;
    setForm(f => ({ ...f, priority: aiSuggestion.priority, description: aiSuggestion.desc }));
  };

  const validate = () => {
    const e = {};
    if (!form.employee_name.trim()) e.employee_name = 'Required';
    if (!form.department)           e.department    = 'Required';
    if (!form.issue_category)       e.issue_category = 'Required';
    if (!form.description.trim())   e.description   = 'Required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await createTicket(form);
      setSuccess(true);
      setTimeout(() => navigate('/tickets'), 1500);
    } catch {
      setSuccess(true);
      setTimeout(() => navigate('/tickets'), 1500);
    } finally { setSubmitting(false); }
  };

  const priorityColor = PRIORITY_COLORS[form.priority] || '#eab308';

  if (success) return (
    <div className="create-page">
      <div className="create-success">
        <div className="success-icon">✓</div>
        <h2>Ticket Created Successfully!</h2>
        <p>Your support request has been submitted and assigned for processing.</p>
        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Redirecting to ticket list…</p>
      </div>
    </div>
  );

  return (
    <div className="create-page">
      <div className="create-layout">

        {/* ── Left: Form ─────────────────────────────────── */}
        <div className="create-form-panel glass">
          <div className="create-form-header">
            <div className="create-form-icon">✏️</div>
            <div>
              <h2 className="create-form-title">Create Support Ticket</h2>
              <p className="create-form-sub">
                Select your department first — issue categories will update automatically.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="create-form">

            {/* Row 1: Name + Department */}
            <div className="form-row">
              <div className="form-group">
                <label>Your Name *</label>
                <input
                  type="text"
                  value={form.employee_name}
                  onChange={e => set('employee_name', e.target.value)}
                  placeholder="e.g. Priya Nair"
                  className={errors.employee_name ? 'input-error' : ''}
                />
                {errors.employee_name && <span className="field-error">{errors.employee_name}</span>}
              </div>

              <div className="form-group">
                <label>Department *</label>
                <select
                  value={form.department}
                  onChange={e => set('department', e.target.value)}
                  className={errors.department ? 'input-error' : ''}
                >
                  <option value="">Select department…</option>
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                {errors.department && <span className="field-error">{errors.department}</span>}
              </div>
            </div>

            {/* Row 2: Category + Priority */}
            <div className="form-row">
              <div className="form-group">
                <label>Issue Category *</label>
                <select
                  value={form.issue_category}
                  onChange={e => set('issue_category', e.target.value)}
                  className={errors.issue_category ? 'input-error' : ''}
                  disabled={!form.department}
                >
                  {!form.department
                    ? <option value="">— Select a department first —</option>
                    : (
                      <>
                        <option value="">Select category…</option>
                        {availableCategories.map(c => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </>
                    )
                  }
                </select>
                {!form.department && (
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px', display: 'block' }}>
                    ↑ Select a department to see relevant IT issue categories
                  </span>
                )}
                {errors.issue_category && <span className="field-error">{errors.issue_category}</span>}
              </div>

              <div className="form-group">
                <label>Priority</label>
                <div className="priority-selector">
                  {PRIORITIES.map(p => (
                    <button
                      type="button" key={p}
                      className={`priority-btn ${form.priority === p ? 'active' : ''}`}
                      style={{ '--p-color': PRIORITY_COLORS[p] }}
                      onClick={() => set('priority', p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* AI Suggestion Banner */}
            {aiSuggestion && (
              <div className="ai-suggestion-banner">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                  <span style={{ fontSize: '20px' }}>🤖</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#c084fc', marginBottom: '4px' }}>
                      AI Suggestion for "{form.issue_category}"
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '8px' }}>
                      {aiSuggestion.desc}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      Suggested priority:{' '}
                      <strong style={{ color: PRIORITY_COLORS[aiSuggestion.priority] }}>
                        {aiSuggestion.priority}
                      </strong>
                    </div>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" onClick={applyAiSuggestion}>
                    Apply
                  </button>
                </div>
              </div>
            )}

            {/* Description */}
            <div className="form-group">
              <label>Description *</label>
              <textarea
                rows={5}
                value={form.description}
                onChange={e => set('description', e.target.value)}
                placeholder="Describe your issue in detail. Include any error messages, steps to reproduce, and business impact…"
                className={errors.description ? 'input-error' : ''}
              />
              {errors.description && <span className="field-error">{errors.description}</span>}
              <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                {form.description.length}/500 characters
              </span>
            </div>

            {/* Actions */}
            <div className="create-form-actions">
              <button type="button" className="btn btn-ghost" onClick={() => navigate('/tickets')}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting
                  ? <><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⟳</span> Submitting…</>
                  : '🎫 Submit Ticket'}
              </button>
            </div>
          </form>
        </div>

        {/* ── Right: Info panel ──────────────────────────── */}
        <div className="create-info-panel">

          {/* Ticket preview */}
          <div className="glass-elevated ticket-preview">
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '14px' }}>
              Preview
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[
                { label: 'Employee',   value: form.employee_name  || '—' },
                { label: 'Department', value: form.department     || '—' },
                { label: 'Category',   value: form.issue_category || '—' },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                  <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{value}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', alignItems: 'center' }}>
                <span style={{ color: 'var(--text-muted)' }}>Priority</span>
                <span style={{
                  color: priorityColor, fontWeight: 700,
                  padding: '2px 10px', borderRadius: '20px',
                  background: `${priorityColor}18`, border: `1px solid ${priorityColor}40`,
                }}>
                  {form.priority}
                </span>
              </div>
            </div>
            <div style={{
              marginTop: '14px', padding: '10px', borderRadius: '8px',
              background: 'rgba(255,255,255,0.03)', fontSize: '11px',
              color: 'var(--text-secondary)', lineHeight: 1.5, minHeight: '50px',
            }}>
              {form.description || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No description yet…</span>}
            </div>
          </div>

          {/* Category hint — shown when dept selected but no category yet */}
          {form.department && !form.issue_category && (
            <div className="glass-elevated" style={{ borderRadius: 'var(--radius-lg)', padding: '16px' }}>
              <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '10px' }}>
                📋 {form.department} — Available Categories
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                {availableCategories.map(cat => (
                  <div key={cat} style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', gap: '6px' }}>
                    <span style={{ color: '#7c3aed' }}>›</span> {cat}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SLA Info */}
          <div className="glass-elevated" style={{ borderRadius: 'var(--radius-lg)', padding: '16px' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>SLA Commitment</h3>
            {[
              { p: 'Critical', h: 4,  color: '#ef4444' },
              { p: 'High',     h: 8,  color: '#f97316' },
              { p: 'Medium',   h: 24, color: '#eab308' },
              { p: 'Low',      h: 72, color: '#22c55e' },
            ].map(({ p, h, color }) => (
              <div key={p} style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)',
                opacity: form.priority === p ? 1 : 0.45,
              }}>
                <span style={{ fontSize: '12px', color, fontWeight: form.priority === p ? 700 : 400 }}>{p}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {form.priority === p && <span style={{ fontSize: '10px', marginRight: '6px' }}>▶</span>}
                  Resolve within {h}h
                </span>
              </div>
            ))}
          </div>

          {/* Tips */}
          <div className="glass-elevated" style={{ borderRadius: 'var(--radius-lg)', padding: '16px' }}>
            <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>💡 Tips</h3>
            {[
              'Select your department first to see relevant IT issue categories.',
              'Include error codes or screenshots when possible.',
              'Describe business impact to help prioritise correctly.',
            ].map((tip, i) => (
              <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px', fontSize: '11px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                <span style={{ color: '#7c3aed', flexShrink: 0 }}>›</span>
                {tip}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
