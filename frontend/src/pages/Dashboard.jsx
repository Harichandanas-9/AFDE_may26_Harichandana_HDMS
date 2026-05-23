import { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  LineChart, Line, RadarChart, Radar, PolarGrid, PolarAngleAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import StatsCard from '../components/dashboard/StatsCard';
import AIInsightWidget from '../components/dashboard/AIInsightWidget';
import { PriorityBadge, StatusBadge, EscalatedBadge, SLABadge } from '../components/common/PriorityBadge';
import { PRIORITY_CHART_COLORS, CHART_COLORS } from '../utils/colors';
import { getDashboardStats, getTrends, getAIInsights, getSLAStats, getDepartmentStats } from '../services/api';
import { MOCK_DATA } from '../utils/mockData';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'rgba(8,12,26,0.96)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'10px', padding:'10px 14px', fontSize:'12px' }}>
      <p style={{ color:'#f0f4ff', fontWeight:600, marginBottom:'6px' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color || '#8b9fc7', margin:'2px 0' }}>
          {p.name}: <strong>{typeof p.value === 'number' ? (p.value % 1 ? p.value.toFixed(1) : p.value) : p.value}</strong>
        </p>
      ))}
    </div>
  );
}

function SectionHeader({ icon, title, sub, right }) {
  return (
    <div className="dash-section-header">
      <div>
        <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
          <span style={{ fontSize:'16px' }}>{icon}</span>
          <h3 className="chart-title" style={{ fontSize:'14px' }}>{title}</h3>
        </div>
        {sub && <p className="chart-sub" style={{ marginTop:'2px' }}>{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export default function Dashboard() {
  const { isAdmin } = useAuth();
  const [stats, setStats]       = useState(null);
  const [trends, setTrends]     = useState([]);
  const [insights, setInsights] = useState([]);
  const [slaStats, setSlaStats] = useState([]);
  const [deptStats, setDeptStats] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [useMock, setUseMock]   = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t, i, sla, dept] = await Promise.all([
        getDashboardStats(), getTrends(30), getAIInsights(), getSLAStats(), getDepartmentStats(),
      ]);
      setStats(s); setTrends(t); setInsights(i); setSlaStats(sla); setDeptStats(dept);
      setUseMock(false);
    } catch {
      setStats(MOCK_DATA.dashboardStats);
      setTrends(MOCK_DATA.trends);
      setInsights(MOCK_DATA.aiInsights);
      setSlaStats(MOCK_DATA.slaStats);
      setDeptStats(MOCK_DATA.departmentStats);
      setUseMock(true);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // Derived data
  const priorityData = stats ? Object.entries(stats.by_priority || {}).map(([name, value]) => ({ name, value })) : [];
  const categoryData = stats
    ? Object.entries(stats.by_category || {}).sort((a,b) => b[1]-a[1]).slice(0,8).map(([name, value]) => ({
        name: name.length > 18 ? name.slice(0,16)+'…' : name, value,
      }))
    : [];
  const deptData = deptStats.slice(0,6).map(d => ({
    name: d.department.slice(0,7),
    resolved: d.resolved,
    open: d.open,
    rate: d.resolution_rate,
  }));
  const statusData = stats ? [
    { name:'Open',        value: stats.open_tickets,        color:'#3b82f6' },
    { name:'In Progress', value: stats.in_progress_tickets, color:'#8b5cf6' },
    { name:'Resolved',    value: stats.resolved_tickets,    color:'#10b981' },
    { name:'Closed',      value: stats.closed_tickets,      color:'#64748b' },
  ] : [];

  const resolutionScore = stats
    ? Math.round(stats.resolution_rate)
    : 0;
  const healthColor = resolutionScore >= 75 ? '#10b981' : resolutionScore >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div className="dashboard-page">

      {/* Demo banner */}
      {useMock && (
        <div className="demo-banner">
          <span>📡</span>
          <span>Demo mode — backend offline. Displaying 250 simulated enterprise tickets.</span>
          <span style={{ marginLeft:'auto', opacity:0.6, fontSize:'10px' }}>Run backend to see live data</span>
        </div>
      )}

      {/* ── KPI Stats Row ─────────────────────────────────── */}
      <div className="stats-grid stagger-children">
        <StatsCard title="Total Tickets"   value={stats?.total_tickets}       icon="🎫" gradient="linear-gradient(135deg,#7c3aed,#4f46e5)" subtext="All time" loading={loading} />
        <StatsCard title="Open"            value={stats?.open_tickets}        icon="○"  gradient="linear-gradient(135deg,#3b82f6,#06b6d4)" subtext="Needs attention" loading={loading} />
        <StatsCard title="In Progress"     value={stats?.in_progress_tickets} icon="◑"  gradient="linear-gradient(135deg,#8b5cf6,#a855f7)" loading={loading} />
        <StatsCard title="Resolved"        value={stats?.resolved_tickets}    icon="✓"  gradient="linear-gradient(135deg,#10b981,#059669)" loading={loading} />
        <StatsCard title="SLA Breached"    value={stats?.sla_breached_tickets} icon="⚡" gradient="linear-gradient(135deg,#f97316,#ef4444)" subtext="Requires action" loading={loading} />
        <StatsCard title="Escalated"       value={stats?.escalated_tickets}   icon="⚠"  gradient="linear-gradient(135deg,#ef4444,#dc2626)" loading={loading} />
        <StatsCard title="Resolution Rate" value={stats?.resolution_rate}     icon="📈" gradient="linear-gradient(135deg,#10b981,#22c55e)" suffix="%" decimals={1} subtext="Last 30 days" loading={loading} />
        <StatsCard title="Avg Resolution"  value={stats?.avg_resolution_hours} icon="⏱" gradient="linear-gradient(135deg,#f59e0b,#f97316)" suffix="h" decimals={1} subtext="Per ticket" loading={loading} />
      </div>

      {/* ── Main Layout ───────────────────────────────────── */}
      <div className="dashboard-main">

        {/* ── Left: Charts ──────────────────────────────── */}
        <div className="dashboard-charts">

          {/* Trend Area Chart */}
          <div className="chart-card glass animate-fade">
            <SectionHeader icon="📈" title="Ticket Volume Trends" sub="30-day creation vs resolution velocity"
              right={
                <div className="chart-legend">
                  <span style={{ color:'#7c3aed' }}>● Created</span>
                  <span style={{ color:'#10b981' }}>● Resolved</span>
                  <span style={{ color:'#f97316' }}>--- Open</span>
                </div>
              }
            />
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trends} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                <defs>
                  <linearGradient id="gCreated"  x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#10b981" stopOpacity={0.30} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" tick={{ fontSize:10, fill:'#6070a0' }} tickFormatter={d => d.slice(5)} interval={4} />
                <YAxis tick={{ fontSize:10, fill:'#6070a0' }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="created"  name="Created"  stroke="#7c3aed" fill="url(#gCreated)"  strokeWidth={2} />
                <Area type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" fill="url(#gResolved)" strokeWidth={2} />
                <Line type="monotone" dataKey="open"     name="Open"     stroke="#f97316" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Priority + Status side by side */}
          <div className="dash-two-col">
            {/* Priority donut */}
            <div className="chart-card glass animate-fade">
              <SectionHeader icon="🔴" title="Priority Split" sub="Ticket urgency breakdown" />
              <div className="donut-wrap">
                <ResponsiveContainer width="50%" height={150}>
                  <PieChart>
                    <Pie data={priorityData} cx="50%" cy="50%" innerRadius={38} outerRadius={60} paddingAngle={3} dataKey="value">
                      {priorityData.map((e, i) => <Cell key={i} fill={PRIORITY_CHART_COLORS[e.name] || CHART_COLORS[i]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-legend">
                  {priorityData.map((d, i) => (
                    <div key={i} className="donut-row">
                      <PriorityBadge priority={d.name} />
                      <strong style={{ fontSize:'13px', color:'var(--text-primary)' }}>{d.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Status donut */}
            <div className="chart-card glass animate-fade">
              <SectionHeader icon="🔵" title="Status Overview" sub="Resolution pipeline state" />
              <div className="donut-wrap">
                <ResponsiveContainer width="50%" height={150}>
                  <PieChart>
                    <Pie data={statusData} cx="50%" cy="50%" innerRadius={38} outerRadius={60} paddingAngle={3} dataKey="value">
                      {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="donut-legend">
                  {statusData.map((d, i) => (
                    <div key={i} className="donut-row">
                      <StatusBadge status={d.name} />
                      <strong style={{ fontSize:'13px', color:'var(--text-primary)' }}>{d.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Category Bar */}
          <div className="chart-card glass animate-fade">
            <SectionHeader icon="📂" title="Top Issue Categories" sub="Volume by category — top 8" />
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={categoryData} layout="vertical" margin={{ left:10, right:16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize:10, fill:'#6070a0' }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize:10, fill:'#8b9fc7' }} width={120} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" name="Tickets" radius={[0,4,4,0]}>
                  {categoryData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Department Stacked Bar */}
          <div className="chart-card glass animate-fade">
            <SectionHeader icon="🏢" title="Department Performance" sub="Open vs resolved by department" />
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={deptData} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fontSize:10, fill:'#6070a0' }} />
                <YAxis tick={{ fontSize:10, fill:'#6070a0' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize:'11px', color:'#8b9fc7' }} />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#10b981" />
                <Bar dataKey="open"     name="Open"     stackId="a" fill="#3b82f6" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* SLA Monitoring */}
          <div className="chart-card glass animate-fade">
            <SectionHeader icon="⏱" title="SLA Monitoring" sub="Breach rates by priority — target: 0% breach" />
            <div className="sla-grid">
              {(slaStats.length ? slaStats : MOCK_DATA.slaStats).map((s, i) => {
                const pct = s.breach_rate;
                const color = s.priority === 'Critical' ? '#ef4444'
                  : s.priority === 'High'   ? '#f97316'
                  : s.priority === 'Medium' ? '#eab308' : '#22c55e';
                return (
                  <div key={i} className="sla-card glass-elevated">
                    <div className="sla-top">
                      <PriorityBadge priority={s.priority} />
                      <span className="sla-threshold">SLA: {s.sla_threshold_h}h</span>
                    </div>
                    <div className="sla-bar-wrap">
                      <div className="sla-bar-track">
                        <div className="sla-bar-fill" style={{ width:`${Math.min(pct,100)}%`, background:color }} />
                      </div>
                      <span className="sla-pct" style={{ color }}>{pct}%</span>
                    </div>
                    <div className="sla-stats-row">
                      <span>{s.breached}/{s.total} breached</span>
                      {s.avg_resolution_h && <span>avg {s.avg_resolution_h}h</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* System Health Score */}
          <div className="chart-card glass animate-fade">
            <SectionHeader icon="💚" title="System Health Score" sub="Overall ticket management performance" />
            <div className="health-row">
              <div className="health-score-circle" style={{ '--health-color': healthColor }}>
                <svg viewBox="0 0 100 100" className="health-svg">
                  <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                  <circle cx="50" cy="50" r="40" fill="none" stroke={healthColor}
                    strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={`${2.513 * resolutionScore} ${2.513 * (100 - resolutionScore)}`}
                    strokeDashoffset="62.8"
                    style={{ transition:'stroke-dasharray 1.5s ease', filter:`drop-shadow(0 0 6px ${healthColor})` }}
                  />
                </svg>
                <div className="health-score-text">
                  <span style={{ fontSize:'24px', fontWeight:900, color:healthColor }}>{resolutionScore}%</span>
                  <span style={{ fontSize:'10px', color:'var(--text-muted)' }}>Health</span>
                </div>
              </div>
              <div className="health-metrics">
                {[
                  { label:'Resolution Rate', value:`${stats?.resolution_rate?.toFixed(1)||0}%`, good: (stats?.resolution_rate||0) > 70 },
                  { label:'Avg Resolution', value:`${stats?.avg_resolution_hours||0}h`, good: (stats?.avg_resolution_hours||0) < 12 },
                  { label:'SLA Compliance', value:`${100-(stats?.sla_breached_tickets||0)/(stats?.total_tickets||1)*100|0}%`, good: true },
                  { label:'Escalation Rate', value:`${((stats?.escalated_tickets||0)/(stats?.total_tickets||1)*100).toFixed(1)}%`, good: (stats?.escalated_tickets||0)/(stats?.total_tickets||1) < 0.1 },
                ].map((m, i) => (
                  <div key={i} className="health-metric-row">
                    <span className="health-metric-label">{m.label}</span>
                    <span className="health-metric-val" style={{ color: m.good ? '#10b981' : '#f87171' }}>{m.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── Right: AI + Recent + Quick ─────────────────── */}
        <div className="dashboard-sidebar-right">

          {/* AI Intelligence Feed */}
          <AIInsightWidget insights={insights.length ? insights : MOCK_DATA.aiInsights} loading={loading} />

          {/* Recent Tickets */}
          <div className="glass recent-card">
            <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
              <div>
                <h3 className="chart-title" style={{ fontSize:'13px' }}>Recent Tickets</h3>
                <p className="chart-sub">Latest activity</p>
              </div>
              <a href="/tickets" style={{ fontSize:'11px', color:'var(--accent-violet)', textDecoration:'none' }}>View all →</a>
            </div>
            <div className="recent-list">
              {(stats?.recent_tickets || MOCK_DATA.dashboardStats.recent_tickets).slice(0, 8).map((t, i) => (
                <a key={t.ticket_id || i} href={`/tickets/${t.ticket_id}`} className="recent-item" style={{ textDecoration:'none' }}>
                  <div className="recent-item-top">
                    <span className="recent-category">{t.issue_category}</span>
                    <PriorityBadge priority={t.priority} />
                  </div>
                  <div className="recent-item-bot">
                    <span className="recent-dept">{t.department} · {t.employee_name}</span>
                    <StatusBadge status={t.status} />
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Department Quick Stats */}
          <div className="glass quick-stats">
            <div style={{ padding:'12px 18px', borderBottom:'1px solid var(--border)' }}>
              <h3 className="chart-title" style={{ fontSize:'13px' }}>Department Scores</h3>
              <p className="chart-sub">Resolution rates</p>
            </div>
            <div className="quick-stats-grid">
              {(deptStats.length ? deptStats : MOCK_DATA.departmentStats).slice(0, 6).map((d, i) => (
                <div key={i} className="quick-stat-item">
                  <div className="quick-stat-name">{d.department}</div>
                  <div className="quick-stat-bar-wrap">
                    <div className="quick-stat-bar">
                      <div className="quick-stat-fill" style={{
                        width:`${d.resolution_rate}%`,
                        background: d.resolution_rate > 75 ? '#10b981' : d.resolution_rate > 50 ? '#f59e0b' : '#ef4444',
                      }} />
                    </div>
                    <span className="quick-stat-pct">{d.resolution_rate}%</span>
                  </div>
                  <div className="quick-stat-sub">{d.total} tickets · {d.open} open</div>
                </div>
              ))}
            </div>
          </div>

          {/* Admin-only quick actions */}
          {isAdmin && (
            <div className="glass-elevated" style={{ borderRadius:'var(--radius-lg)', padding:'16px' }}>
              <h3 className="chart-title" style={{ fontSize:'12px', marginBottom:'12px' }}>⚡ Quick Admin Actions</h3>
              <div style={{ display:'flex', flexDirection:'column', gap:'8px' }}>
                <a href="/etl" className="btn btn-primary btn-sm" style={{ justifyContent:'flex-start', textDecoration:'none' }}>🔄 Run ETL Pipeline</a>
                <a href="/analytics" className="btn btn-secondary btn-sm" style={{ justifyContent:'flex-start', textDecoration:'none' }}>📊 View Analytics</a>
                <a href="/root-cause" className="btn btn-secondary btn-sm" style={{ justifyContent:'flex-start', textDecoration:'none' }}>🔬 Root Cause Analysis</a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
