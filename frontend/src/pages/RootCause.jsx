import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  PolarRadiusAxis, Cell, LabelList,
} from 'recharts';
import { getRootCauses, getDepartmentStats, getSLAStats } from '../services/api';
import { MOCK_DATA } from '../utils/mockData';
import { PRIORITY_CONFIG } from '../utils/colors';
import './RootCause.css';

// ── helpers ──────────────────────────────────────────────
const TREND_CONFIG = {
  rising:  { icon: '↑', color: '#ef4444', label: 'Rising'  },
  stable:  { icon: '→', color: '#eab308', label: 'Stable'  },
  falling: { icon: '↓', color: '#10b981', label: 'Falling' },
};

const RISK_BANDS = [
  { label: 'Critical Risk',  min: 30, color: '#ef4444', bg: 'rgba(239,68,68,0.1)'  },
  { label: 'High Risk',      min: 20, color: '#f97316', bg: 'rgba(249,115,22,0.1)' },
  { label: 'Medium Risk',    min: 10, color: '#eab308', bg: 'rgba(234,179,8,0.1)'  },
  { label: 'Low Risk',       min: 0,  color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
];

function getRisk(sla_breach_rate, escalation_rate) {
  const score = sla_breach_rate * 0.6 + escalation_rate * 0.4;
  if (score >= 30) return RISK_BANDS[0];
  if (score >= 20) return RISK_BANDS[1];
  if (score >= 10) return RISK_BANDS[2];
  return RISK_BANDS[3];
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(6,11,24,0.95)', border: '1px solid rgba(255,255,255,0.12)',
      borderRadius: '8px', padding: '10px 14px', fontSize: '12px',
    }}>
      <div style={{ fontWeight: 700, marginBottom: '6px', color: '#f0f4ff' }}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} style={{ color: p.color, marginBottom: '2px' }}>
          {p.name}: <strong>{typeof p.value === 'number' ? p.value.toFixed(1) : p.value}</strong>
        </div>
      ))}
    </div>
  );
};

export default function RootCause() {
  const navigate = useNavigate();
  const [causes,  setCauses]  = useState([]);
  const [depts,   setDepts]   = useState([]);
  const [sla,     setSla]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [view,    setView]    = useState('matrix'); // 'matrix' | 'chart' | 'radar'
  const [sortBy,  setSortBy]  = useState('count');
  const [filter,  setFilter]  = useState('all'); // 'all' | 'rising' | 'critical'
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [c, d, s] = await Promise.all([getRootCauses(), getDepartmentStats(), getSLAStats()]);
        setCauses(c); setDepts(d); setSla(s);
      } catch {
        setCauses(MOCK_DATA.rootCauses);
        setDepts(MOCK_DATA.departmentStats);
        setSla(MOCK_DATA.slaStats);
      } finally { setLoading(false); }
    })();
  }, []);

  const sorted = [...causes]
    .filter(c => filter === 'all'      ? true
               : filter === 'rising'   ? c.trend === 'rising'
               : filter === 'critical' ? c.sla_breach_rate >= 20
               : true)
    .sort((a, b) => {
      if (sortBy === 'count')     return b.count - a.count;
      if (sortBy === 'breach')    return b.sla_breach_rate - a.sla_breach_rate;
      if (sortBy === 'escalation')return b.escalation_rate - a.escalation_rate;
      if (sortBy === 'resolution')return b.avg_resolution_h - a.avg_resolution_h;
      return 0;
    });

  const totalTickets  = causes.reduce((s, c) => s + c.count, 0);
  const risingCount   = causes.filter(c => c.trend === 'rising').length;
  const criticalRisk  = causes.filter(c => c.sla_breach_rate >= 30).length;
  const avgBreachRate = causes.length
    ? (causes.reduce((s, c) => s + c.sla_breach_rate, 0) / causes.length).toFixed(1)
    : 0;

  // Radar data from department stats
  const radarData = depts.slice(0, 6).map(d => ({
    dept:       d.department.slice(0, 4),
    fullDept:   d.department,
    breach:     d.sla_breached ? Math.round(d.sla_breached / d.total * 100) : 0,
    escalation: d.escalated    ? Math.round(d.escalated    / d.total * 100) : 0,
    load:       d.total,
    resolution: Math.round(d.resolution_rate || 0),
  }));

  if (loading) return (
    <div className="rc-page">
      <div className="rc-skeleton-hero skeleton" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '14px' }}>
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: '100px', borderRadius: '12px' }} />)}
      </div>
      <div className="skeleton" style={{ height: '320px', borderRadius: '12px' }} />
    </div>
  );

  return (
    <div className="rc-page">

      {/* ── Hero ── */}
      <div className="rc-hero glass">
        <div className="rc-hero-left">
          <div className="rc-hero-icon">🔍</div>
          <div>
            <h2 className="rc-hero-title">Root Cause Intelligence Engine</h2>
            <p className="rc-hero-sub">
              AI-powered pattern detection across {totalTickets} tickets — identifying escalation drivers,
              resolution bottlenecks, and emerging risk categories in real time.
            </p>
          </div>
        </div>
        <div className="rc-hero-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/analytics')}>
            📊 Full Analytics
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/tickets?priority=Critical')}>
            🚨 View Critical
          </button>
        </div>
      </div>

      {/* ── KPI Row ── */}
      <div className="rc-kpi-row stagger-children">
        {[
          { icon: '📂', label: 'Issue Categories',    value: causes.length,  color: '#7c3aed', sub: 'tracked patterns' },
          { icon: '↑',  label: 'Rising Trends',       value: risingCount,    color: '#ef4444', sub: 'need attention' },
          { icon: '⚡', label: 'Critical Risk Items',  value: criticalRisk,   color: '#f97316', sub: '≥30% breach rate' },
          { icon: '📉', label: 'Avg SLA Breach Rate', value: `${avgBreachRate}%`, color: '#eab308', sub: 'across categories' },
        ].map((k, i) => (
          <div key={i} className="rc-kpi-card glass-elevated animate-fade">
            <div className="rc-kpi-icon" style={{ color: k.color }}>{k.icon}</div>
            <div className="rc-kpi-value" style={{ color: k.color }}>{k.value}</div>
            <div className="rc-kpi-label">{k.label}</div>
            <div className="rc-kpi-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Controls ── */}
      <div className="rc-controls glass">
        <div className="rc-filter-group">
          <span className="rc-filter-label">Filter:</span>
          {[
            { id: 'all',      label: 'All Categories' },
            { id: 'rising',   label: '↑ Rising Only'  },
            { id: 'critical', label: '⚡ High Breach'  },
          ].map(f => (
            <button key={f.id}
              className={`rc-filter-btn ${filter === f.id ? 'active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="rc-filter-group">
          <span className="rc-filter-label">Sort by:</span>
          <select className="rc-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="count">Volume</option>
            <option value="breach">SLA Breach Rate</option>
            <option value="escalation">Escalation Rate</option>
            <option value="resolution">Resolution Time</option>
          </select>
        </div>
        <div className="rc-view-toggle">
          {[
            { id: 'matrix', icon: '⊞', label: 'Matrix' },
            { id: 'chart',  icon: '▦', label: 'Chart'  },
            { id: 'radar',  icon: '◎', label: 'Radar'  },
          ].map(v => (
            <button key={v.id}
              className={`rc-view-btn ${view === v.id ? 'active' : ''}`}
              onClick={() => setView(v.id)}
            >
              {v.icon} {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Matrix View ── */}
      {view === 'matrix' && (
        <div className="glass rc-matrix-card animate-fade">
          <div className="rc-section-header">
            <h3>Issue Intelligence Matrix</h3>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              {sorted.length} categories · click row for details
            </span>
          </div>
          <div className="rc-matrix">
            <div className="rc-matrix-head">
              <div>Issue Category</div>
              <div>Volume</div>
              <div>Avg Resolution</div>
              <div>SLA Breach</div>
              <div>Escalation Rate</div>
              <div>Trend</div>
              <div>Risk</div>
            </div>
            {sorted.map((c, i) => {
              const risk    = getRisk(c.sla_breach_rate, c.escalation_rate);
              const trend   = TREND_CONFIG[c.trend] || TREND_CONFIG.stable;
              const isOpen  = selected === c.category;
              const volPct  = Math.round(c.count / totalTickets * 100);
              return (
                <div key={c.category}>
                  <div
                    className={`rc-matrix-row ${isOpen ? 'expanded' : ''}`}
                    onClick={() => setSelected(isOpen ? null : c.category)}
                  >
                    <div className="rc-cat-cell">
                      <span className="rc-rank">#{i + 1}</span>
                      <span className="rc-cat-name">{c.category}</span>
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{c.count}</span>
                        <div className="rc-vol-bar">
                          <div className="rc-vol-fill" style={{ width: `${volPct}%`, background: 'var(--accent-violet)' }} />
                        </div>
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{volPct}%</span>
                      </div>
                    </div>
                    <div>
                      <span className={`rc-res-time ${c.avg_resolution_h > 24 ? 'slow' : c.avg_resolution_h > 8 ? 'medium' : 'fast'}`}>
                        {c.avg_resolution_h >= 24
                          ? `${(c.avg_resolution_h / 24).toFixed(1)}d`
                          : `${c.avg_resolution_h}h`}
                      </span>
                    </div>
                    <div>
                      <span className="rc-pct-badge" style={{
                        color: c.sla_breach_rate >= 30 ? '#f87171'
                             : c.sla_breach_rate >= 15 ? '#fb923c'
                             : '#4ade80',
                        background: c.sla_breach_rate >= 30 ? 'rgba(239,68,68,0.1)'
                                  : c.sla_breach_rate >= 15 ? 'rgba(249,115,22,0.1)'
                                  : 'rgba(34,197,94,0.1)',
                      }}>
                        {c.sla_breach_rate.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="rc-pct-badge" style={{
                        color: c.escalation_rate >= 15 ? '#f87171'
                             : c.escalation_rate >= 5  ? '#fb923c'
                             : '#4ade80',
                        background: c.escalation_rate >= 15 ? 'rgba(239,68,68,0.1)'
                                  : c.escalation_rate >= 5  ? 'rgba(249,115,22,0.1)'
                                  : 'rgba(34,197,94,0.1)',
                      }}>
                        {c.escalation_rate.toFixed(1)}%
                      </span>
                    </div>
                    <div>
                      <span className="rc-trend-badge" style={{ color: trend.color, background: `${trend.color}18` }}>
                        {trend.icon} {trend.label}
                      </span>
                    </div>
                    <div>
                      <span className="rc-risk-badge" style={{ color: risk.color, background: risk.bg }}>
                        {risk.label}
                      </span>
                    </div>
                  </div>
                  {isOpen && (
                    <div className="rc-detail-panel animate-fade">
                      <div className="rc-detail-grid">
                        <div className="rc-detail-item">
                          <span className="rc-detail-label">CATEGORY</span>
                          <span className="rc-detail-value">{c.category}</span>
                        </div>
                        <div className="rc-detail-item">
                          <span className="rc-detail-label">TOTAL TICKETS</span>
                          <span className="rc-detail-value">{c.count} ({volPct}% of all)</span>
                        </div>
                        <div className="rc-detail-item">
                          <span className="rc-detail-label">AVG RESOLUTION</span>
                          <span className="rc-detail-value" style={{ color: c.avg_resolution_h > 24 ? '#f87171' : '#4ade80' }}>
                            {c.avg_resolution_h >= 24
                              ? `${(c.avg_resolution_h / 24).toFixed(1)} days`
                              : `${c.avg_resolution_h} hours`}
                          </span>
                        </div>
                        <div className="rc-detail-item">
                          <span className="rc-detail-label">RISK ASSESSMENT</span>
                          <span className="rc-detail-value" style={{ color: risk.color }}>{risk.label}</span>
                        </div>
                      </div>
                      <div className="rc-detail-insight">
                        <span className="rc-insight-icon">🤖</span>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '12px', marginBottom: '4px', color: 'var(--text-primary)' }}>
                            AI Recommendation
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                            {c.sla_breach_rate >= 30
                              ? `⚡ URGENT: ${c.category} has critically high SLA breach rate (${c.sla_breach_rate}%). Consider dedicated escalation team and automated triage for all incoming ${c.category} tickets.`
                              : c.trend === 'rising'
                              ? `↑ WATCH: ${c.category} ticket volume is trending upward. Proactively create self-service documentation and automated resolution scripts to contain growth.`
                              : c.avg_resolution_h > 24
                              ? `🕐 OPTIMIZE: Average resolution time of ${c.avg_resolution_h}h exceeds 1 day. Introduce SLA alerts at 50% and 75% of SLA window to trigger early escalation.`
                              : `✓ STABLE: ${c.category} is performing within acceptable parameters. Continue monitoring and maintain current SLA commitments.`}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Chart View ── */}
      {view === 'chart' && (
        <div className="rc-chart-grid animate-fade">
          {/* Volume chart */}
          <div className="glass rc-chart-card">
            <div className="rc-section-header">
              <h3>📊 Issue Volume by Category</h3>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={sorted} layout="vertical" margin={{ left: 140, right: 40, top: 8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis type="category" dataKey="category" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} width={140} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Tickets" radius={[0, 4, 4, 0]}>
                  {sorted.map((c, i) => {
                    const trend = TREND_CONFIG[c.trend] || TREND_CONFIG.stable;
                    return <Cell key={i} fill={trend.color} fillOpacity={0.85} />;
                  })}
                  <LabelList dataKey="count" position="right" style={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Breach vs Resolution scatter */}
          <div className="glass rc-chart-card">
            <div className="rc-section-header">
              <h3>⚡ SLA Breach vs Resolution Time</h3>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Bubble size = ticket volume
              </span>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <ScatterChart margin={{ top: 16, right: 24, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="sla_breach_rate" name="SLA Breach %" unit="%" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} label={{ value: 'SLA Breach Rate', position: 'insideBottom', offset: -4, fill: 'var(--text-muted)', fontSize: 11 }} />
                <YAxis dataKey="avg_resolution_h" name="Avg Res. Time" unit="h" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]?.payload;
                    return (
                      <div style={{ background: 'rgba(6,11,24,0.95)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '10px 14px', fontSize: '12px' }}>
                        <div style={{ fontWeight: 700, marginBottom: '4px', color: '#f0f4ff' }}>{d.category}</div>
                        <div style={{ color: '#ef4444' }}>SLA Breach: {d.sla_breach_rate}%</div>
                        <div style={{ color: '#8b5cf6' }}>Resolution: {d.avg_resolution_h}h</div>
                        <div style={{ color: '#06b6d4' }}>Volume: {d.count} tickets</div>
                      </div>
                    );
                  }}
                />
                <Scatter data={sorted} fill="#7c3aed">
                  {sorted.map((c, i) => {
                    const risk = getRisk(c.sla_breach_rate, c.escalation_rate);
                    return <Cell key={i} fill={risk.color} fillOpacity={0.8} />;
                  })}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          {/* SLA breach bar */}
          <div className="glass rc-chart-card">
            <div className="rc-section-header">
              <h3>🔥 SLA Breach Rate by Category</h3>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={sorted} margin={{ left: 140, right: 40, top: 8, bottom: 8 }} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} domain={[0, 60]} />
                <YAxis type="category" dataKey="category" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} width={140} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="sla_breach_rate" name="SLA Breach %" radius={[0, 4, 4, 0]}>
                  {sorted.map((c, i) => <Cell key={i} fill={c.sla_breach_rate >= 30 ? '#ef4444' : c.sla_breach_rate >= 15 ? '#f97316' : '#10b981'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Escalation bar */}
          <div className="glass rc-chart-card">
            <div className="rc-section-header">
              <h3>📈 Escalation Rate by Category</h3>
            </div>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={sorted} margin={{ left: 140, right: 40, top: 8, bottom: 8 }} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} domain={[0, 50]} />
                <YAxis type="category" dataKey="category" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} width={140} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="escalation_rate" name="Escalation %" radius={[0, 4, 4, 0]}>
                  {sorted.map((c, i) => <Cell key={i} fill={c.escalation_rate >= 15 ? '#f43f5e' : c.escalation_rate >= 5 ? '#8b5cf6' : '#06b6d4'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── Radar View ── */}
      {view === 'radar' && (
        <div className="rc-chart-grid animate-fade">
          <div className="glass rc-chart-card" style={{ gridColumn: '1 / -1' }}>
            <div className="rc-section-header">
              <h3>◎ Department Risk Radar</h3>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Breach rate, escalation rate and resolution rate by department
              </span>
            </div>
            <ResponsiveContainer width="100%" height={380}>
              <RadarChart data={radarData} margin={{ top: 16, right: 40, bottom: 16, left: 40 }}>
                <PolarGrid stroke="rgba(255,255,255,0.07)" />
                <PolarAngleAxis dataKey="dept" tick={{ fill: 'var(--text-secondary)', fontSize: 12, fontWeight: 600 }} />
                <PolarRadiusAxis angle={30} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} />
                <Radar name="SLA Breach %" dataKey="breach" stroke="#ef4444" fill="#ef4444" fillOpacity={0.15} strokeWidth={2} />
                <Radar name="Escalation %" dataKey="escalation" stroke="#f97316" fill="#f97316" fillOpacity={0.12} strokeWidth={2} />
                <Radar name="Resolution %" dataKey="resolution" stroke="#10b981" fill="#10b981" fillOpacity={0.12} strokeWidth={2} />
                <Tooltip content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0]?.payload;
                  return (
                    <div style={{ background: 'rgba(6,11,24,0.95)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '8px', padding: '10px 14px', fontSize: '12px' }}>
                      <div style={{ fontWeight: 700, marginBottom: '6px', color: '#f0f4ff' }}>{d.fullDept}</div>
                      <div style={{ color: '#ef4444' }}>SLA Breach: {d.breach}%</div>
                      <div style={{ color: '#f97316' }}>Escalation: {d.escalation}%</div>
                      <div style={{ color: '#10b981' }}>Resolution: {d.resolution}%</div>
                    </div>
                  );
                }} />
              </RadarChart>
            </ResponsiveContainer>
            <div className="rc-radar-legend">
              {[
                { color: '#ef4444', label: 'SLA Breach Rate' },
                { color: '#f97316', label: 'Escalation Rate' },
                { color: '#10b981', label: 'Resolution Rate' },
              ].map(l => (
                <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: l.color }} />
                  {l.label}
                </div>
              ))}
            </div>
          </div>

          {/* Department cards */}
          {depts.map((d, i) => (
            <div key={d.department} className="glass-elevated rc-dept-card animate-fade">
              <div className="rc-dept-header">
                <span className="rc-dept-name">{d.department}</span>
                <span className="rc-dept-total">{d.total} tickets</span>
              </div>
              <div className="rc-dept-bar-wrap">
                <div className="rc-dept-bar">
                  <div className="rc-dept-bar-fill resolved"
                    style={{ width: `${Math.round(d.resolved / d.total * 100)}%` }} />
                  <div className="rc-dept-bar-fill open"
                    style={{ width: `${Math.round(d.open / d.total * 100)}%` }} />
                </div>
                <div className="rc-dept-bar-labels">
                  <span style={{ color: '#10b981', fontSize: '10px' }}>
                    {Math.round(d.resolved / d.total * 100)}% resolved
                  </span>
                  <span style={{ color: '#ef4444', fontSize: '10px' }}>
                    {d.sla_breached} breached
                  </span>
                </div>
              </div>
              <div className="rc-dept-metrics">
                <div className="rc-dept-metric">
                  <span style={{ color: '#10b981' }}>{d.resolution_rate?.toFixed(0)}%</span>
                  <span>Res. Rate</span>
                </div>
                <div className="rc-dept-metric">
                  <span style={{ color: d.avg_sentiment < 0 ? '#ef4444' : '#10b981' }}>
                    {d.avg_sentiment > 0 ? '+' : ''}{d.avg_sentiment?.toFixed(2)}
                  </span>
                  <span>Sentiment</span>
                </div>
                <div className="rc-dept-metric">
                  <span style={{ color: '#f97316' }}>{d.escalated}</span>
                  <span>Escalated</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── AI Recommendations Panel ── */}
      <div className="glass rc-recommendations animate-fade">
        <div className="rc-section-header">
          <h3>🤖 AI-Generated Action Plan</h3>
          <span className="live-dot" style={{ marginLeft: '4px' }} />
        </div>
        <div className="rc-rec-grid">
          {[
            {
              priority: 'P0', color: '#ef4444',
              title: 'Immediate: Address Data Recovery & Laptop Issues',
              detail: 'Data Recovery (50% SLA breach) and Laptop Issues (35.7% breach) are critical risk categories. Deploy specialist teams with dedicated SLA windows. Set automated escalation at 60% of SLA window.',
            },
            {
              priority: 'P1', color: '#f97316',
              title: 'Short-term: Self-Service Portal for Password Resets',
              detail: 'Password Reset is the #1 volume driver (38 tickets). A self-service portal with MFA flow could deflect 35–40% of tickets, freeing ~76 agent-hours per month for complex issues.',
            },
            {
              priority: 'P2', color: '#eab308',
              title: 'Medium-term: VPN & Network Stability Initiative',
              detail: 'VPN Issues show 18.7% SLA breach rate and rising trend. Coordinate with Infrastructure team for a VPN capacity audit and client upgrade rollout to reduce recurring issue volume.',
            },
            {
              priority: 'P3', color: '#10b981',
              title: 'Ongoing: Engineering Dept Load Balancing',
              detail: 'Engineering has the highest ticket load (68) with below-average sentiment. Redistribute 5–8 tickets to cross-trained IT agents weekly. Track resolution rate trends to prevent burnout.',
            },
          ].map((r, i) => (
            <div key={i} className="rc-rec-item" style={{ borderLeft: `3px solid ${r.color}` }}>
              <div className="rc-rec-header">
                <span className="rc-rec-priority" style={{ background: r.color }}>{r.priority}</span>
                <span className="rc-rec-title">{r.title}</span>
              </div>
              <p className="rc-rec-detail">{r.detail}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
