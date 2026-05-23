import { useState, useEffect } from 'react';
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ScatterChart, Scatter, RadarChart, Radar,
  PolarGrid, PolarAngleAxis, LineChart, Line, Legend, AreaChart, Area,
} from 'recharts';
import { PriorityBadge } from '../components/common/PriorityBadge';
import {
  CHART_COLORS, PRIORITY_CHART_COLORS,
  getTrendColor, getTrendIcon, getSentimentColor, getSentimentLabel,
} from '../utils/colors';
import {
  getRootCauses, getDepartmentStats, getSLAStats, getPredictions,
} from '../services/api';
import { MOCK_DATA } from '../utils/mockData';
import './Analytics.css';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'rgba(8,12,26,0.96)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'10px', padding:'10px 14px', fontSize:'12px' }}>
      <p style={{ color:'#f0f4ff', fontWeight:600, marginBottom:'6px' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color:p.color||'#8b9fc7', margin:'2px 0' }}>
          {p.name}: <strong>{typeof p.value==='number'?p.value.toFixed(1):p.value}</strong>
        </p>
      ))}
    </div>
  );
}

const TABS = [
  { id:'rootcause',   icon:'🔍', label:'Root Cause'  },
  { id:'department',  icon:'🏢', label:'Departments'  },
  { id:'sla',         icon:'⏱', label:'SLA Analysis' },
  { id:'predictions', icon:'🔮', label:'Predictions'  },
  { id:'sentiment',   icon:'😊', label:'Sentiment'    },
];

export default function Analytics() {
  const [rootCauses,  setRootCauses]  = useState([]);
  const [deptStats,   setDeptStats]   = useState([]);
  const [slaStats,    setSlaStats]    = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [activeTab,   setActiveTab]   = useState('rootcause');

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [rc, dept, sla, pred] = await Promise.all([
          getRootCauses(), getDepartmentStats(), getSLAStats(), getPredictions(),
        ]);
        setRootCauses(rc); setDeptStats(dept); setSlaStats(sla); setPredictions(pred);
      } catch {
        setRootCauses(MOCK_DATA.rootCauses);
        setDeptStats(MOCK_DATA.departmentStats);
        setSlaStats(MOCK_DATA.slaStats);
        setPredictions(MOCK_DATA.predictions);
      } finally { setLoading(false); }
    })();
  }, []);

  const rc   = rootCauses.length   ? rootCauses   : MOCK_DATA.rootCauses;
  const dept = deptStats.length    ? deptStats    : MOCK_DATA.departmentStats;
  const sla  = slaStats.length     ? slaStats     : MOCK_DATA.slaStats;
  const pred = predictions.length  ? predictions  : MOCK_DATA.predictions;

  // Summary KPIs
  const totalTickets = dept.reduce((s, d) => s + d.total, 0);
  const avgRes = dept.reduce((s, d) => s + d.resolution_rate, 0) / (dept.length || 1);
  const totalBreached = sla.reduce((s, d) => s + d.breached, 0);
  const slaTotal = sla.reduce((s, d) => s + d.total, 0);
  const overallBreach = slaTotal ? (totalBreached / slaTotal * 100).toFixed(1) : 0;

  const radarData = dept.slice(0,6).map(d => ({
    dept: d.department.slice(0,6),
    resRate: d.resolution_rate,
    slaRisk: d.total ? Math.round(d.sla_breached/d.total*100) : 0,
    escalRate: d.total ? Math.round(d.escalated/d.total*100) : 0,
  }));

  const sentimentTickets = MOCK_DATA.tickets
    .filter(t => t.sentiment_score !== null && t.sentiment_score !== undefined)
    .slice(0, 80)
    .map(t => ({ x: t.sentiment_score, y: t.resolution_time_hours || 0, priority: t.priority, category: t.issue_category }));

  if (loading) return (
    <div className="analytics-page">
      <div style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
        {[...Array(5)].map((_, i) => <div key={i} className="skeleton" style={{ height:'60px', borderRadius:'12px' }} />)}
      </div>
    </div>
  );

  return (
    <div className="analytics-page">

      {/* Summary KPIs */}
      <div className="analytics-summary-row stagger-children">
        {[
          { icon:'🎫', label:'Total Analysed',    value: totalTickets,         color:'#7c3aed' },
          { icon:'✓',  label:'Avg Resolution',    value: `${avgRes.toFixed(1)}%`, color:'#10b981' },
          { icon:'⚡', label:'SLA Breach Rate',   value: `${overallBreach}%`,  color:'#ef4444' },
          { icon:'📈', label:'Trend Categories',  value: rc.length,            color:'#06b6d4' },
          { icon:'🏢', label:'Departments',       value: dept.length,          color:'#f59e0b' },
        ].map((s, i) => (
          <div key={i} className="analytics-kpi glass-elevated animate-fade" style={{ borderColor:`${s.color}30` }}>
            <div style={{ fontSize:'22px', marginBottom:'6px', filter:`drop-shadow(0 0 8px ${s.color}80)` }}>{s.icon}</div>
            <div style={{ fontSize:'22px', fontWeight:900, color:s.color }}>{s.value}</div>
            <div style={{ fontSize:'11px', color:'var(--text-muted)', marginTop:'2px' }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="analytics-tabs glass">
        {TABS.map(tab => (
          <button
            key={tab.id}
            className={`analytics-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ── ROOT CAUSE ─────────────────────────────────────────── */}
      {activeTab === 'rootcause' && (
        <div className="analytics-content animate-fade">
          <div className="analytics-two-col">
            {/* Volume + breach bar */}
            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>Issue Volume & SLA Breach Rate</h3>
              <p className="chart-sub" style={{ marginBottom:'16px' }}>Top categories by ticket count</p>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={rc} layout="vertical" margin={{ left:10, right:40 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize:10, fill:'#6070a0' }} />
                  <YAxis dataKey="category" type="category" tick={{ fontSize:10, fill:'#8b9fc7' }} width={130} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize:'11px', color:'#8b9fc7' }} />
                  <Bar dataKey="count" name="Tickets" fill="#7c3aed" radius={[0,4,4,0]} />
                  <Bar dataKey="sla_breach_rate" name="SLA Breach%" fill="#ef4444" radius={[0,4,4,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Root cause table */}
            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>Root Cause Intelligence</h3>
              <p className="chart-sub" style={{ marginBottom:'14px' }}>Priority, resolution time, trend</p>
              <div style={{ display:'flex', flexDirection:'column', gap:'8px', maxHeight:'360px', overflowY:'auto' }}>
                {rc.map((r, i) => (
                  <div key={i} style={{
                    padding:'12px', borderRadius:'10px',
                    background:'rgba(255,255,255,0.03)',
                    border:'1px solid rgba(255,255,255,0.07)',
                  }}>
                    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'6px' }}>
                      <span style={{ fontSize:'12px', fontWeight:700, color:'var(--text-primary)' }}>{r.category}</span>
                      <span style={{ fontSize:'11px', fontWeight:700, color:getTrendColor(r.trend) }}>
                        {getTrendIcon(r.trend)} {r.trend}
                      </span>
                    </div>
                    <div style={{ display:'flex', gap:'12px', fontSize:'11px', color:'var(--text-muted)', flexWrap:'wrap' }}>
                      <span>📊 {r.count} tickets</span>
                      <span>⏱ {r.avg_resolution_h}h avg</span>
                      <span style={{ color: r.sla_breach_rate > 20 ? '#ef4444' : '#10b981' }}>⚡ {r.sla_breach_rate}% SLA breach</span>
                      <span style={{ color: r.escalation_rate > 10 ? '#f97316' : '#8b9fc7' }}>⚠ {r.escalation_rate}% escalated</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DEPARTMENT ─────────────────────────────────────────── */}
      {activeTab === 'department' && (
        <div className="analytics-content animate-fade">
          <div className="analytics-two-col">
            {/* Radar */}
            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>Department Radar</h3>
              <p className="chart-sub" style={{ marginBottom:'16px' }}>Resolution vs SLA risk vs Escalation</p>
              <ResponsiveContainer width="100%" height={280}>
                <RadarChart data={radarData} margin={{ top:10, right:30, bottom:10, left:30 }}>
                  <PolarGrid stroke="rgba(255,255,255,0.08)" />
                  <PolarAngleAxis dataKey="dept" tick={{ fontSize:11, fill:'#8b9fc7' }} />
                  <Radar name="Resolution%" dataKey="resRate" stroke="#10b981" fill="#10b981" fillOpacity={0.18} strokeWidth={2} />
                  <Radar name="SLA Risk%"   dataKey="slaRisk"  stroke="#ef4444" fill="#ef4444" fillOpacity={0.12} strokeWidth={2} />
                  <Radar name="Escalation%" dataKey="escalRate" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.12} strokeWidth={1.5} />
                  <Legend wrapperStyle={{ fontSize:'11px', color:'#8b9fc7' }} />
                  <Tooltip content={<CustomTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Dept stacked bar */}
            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>Ticket Distribution</h3>
              <p className="chart-sub" style={{ marginBottom:'16px' }}>Open vs resolved per department</p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={dept} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="department" tick={{ fontSize:10, fill:'#6070a0' }} tickFormatter={d => d.slice(0,5)} />
                  <YAxis tick={{ fontSize:10, fill:'#6070a0' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize:'11px', color:'#8b9fc7' }} />
                  <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#10b981" />
                  <Bar dataKey="open"     name="Open"     stackId="a" fill="#3b82f6" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Dept table */}
          <div className="chart-card glass" style={{ marginTop:'16px' }}>
            <h3 className="chart-title" style={{ marginBottom:'14px' }}>Department Breakdown</h3>
            <div style={{ overflowX:'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Department</th><th>Total</th><th>Open</th><th>Resolved</th>
                    <th>SLA Breached</th><th>Escalated</th><th>Res. Rate</th><th>Avg Sentiment</th>
                  </tr>
                </thead>
                <tbody>
                  {dept.map((d, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight:600, color:'var(--text-primary)' }}>{d.department}</td>
                      <td>{d.total}</td>
                      <td style={{ color:'#60a5fa' }}>{d.open}</td>
                      <td style={{ color:'#34d399' }}>{d.resolved}</td>
                      <td style={{ color: d.sla_breached > 5 ? '#f87171' : '#8b9fc7' }}>{d.sla_breached}</td>
                      <td style={{ color: d.escalated > 3 ? '#f97316' : '#8b9fc7' }}>{d.escalated}</td>
                      <td>
                        <span style={{ color: d.resolution_rate>75 ? '#10b981' : d.resolution_rate>50 ? '#f59e0b' : '#ef4444', fontWeight:700 }}>
                          {d.resolution_rate}%
                        </span>
                      </td>
                      <td style={{ color: getSentimentColor(d.avg_sentiment) }}>
                        {d.avg_sentiment > 0 ? '+' : ''}{d.avg_sentiment?.toFixed(2) || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── SLA ANALYSIS ───────────────────────────────────────── */}
      {activeTab === 'sla' && (
        <div className="analytics-content animate-fade">
          <div className="sla-analysis-grid">
            {sla.map((s, i) => {
              const color = s.priority==='Critical' ? '#ef4444'
                : s.priority==='High' ? '#f97316'
                : s.priority==='Medium' ? '#eab308' : '#22c55e';
              const compliance = 100 - s.breach_rate;
              return (
                <div key={i} className="sla-detail-card glass-elevated" style={{ borderColor:`${color}30` }}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:'12px' }}>
                    <PriorityBadge priority={s.priority} size="lg" />
                    <span style={{ fontSize:'12px', color:'var(--text-muted)' }}>SLA: {s.sla_threshold_h}h</span>
                  </div>
                  <div style={{ textAlign:'center', marginBottom:'14px' }}>
                    <div style={{ fontSize:'36px', fontWeight:900, color }}>
                      {compliance.toFixed(1)}%
                    </div>
                    <div style={{ fontSize:'11px', color:'var(--text-muted)' }}>SLA Compliance</div>
                  </div>
                  {/* Ring */}
                  <div style={{ position:'relative', width:'80px', height:'80px', margin:'0 auto 14px' }}>
                    <svg viewBox="0 0 80 80">
                      <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                      <circle cx="40" cy="40" r="32" fill="none" stroke={color}
                        strokeWidth="6" strokeLinecap="round"
                        strokeDasharray={`${2.011*compliance} ${2.011*(100-compliance)}`}
                        strokeDashoffset="50.3"
                        style={{ transition:'stroke-dasharray 1.2s ease', filter:`drop-shadow(0 0 4px ${color})` }}
                      />
                    </svg>
                    <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', fontSize:'14px', fontWeight:800, color }}>
                      {s.breached}
                    </div>
                  </div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'8px', fontSize:'11px' }}>
                    {[
                      ['Total', s.total], ['Breached', s.breached],
                      ['Breach Rate', `${s.breach_rate}%`], ['Avg Resolution', `${s.avg_resolution_h}h`],
                    ].map(([k,v]) => (
                      <div key={k} style={{ background:'rgba(255,255,255,0.03)', borderRadius:'6px', padding:'8px', textAlign:'center' }}>
                        <div style={{ fontWeight:700, color:'var(--text-primary)', fontSize:'14px' }}>{v}</div>
                        <div style={{ color:'var(--text-muted)', fontSize:'10px', marginTop:'2px' }}>{k}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {/* SLA bar chart */}
          <div className="chart-card glass" style={{ marginTop:'16px' }}>
            <h3 className="chart-title" style={{ marginBottom:'4px' }}>SLA Performance Overview</h3>
            <p className="chart-sub" style={{ marginBottom:'16px' }}>Breach count vs total by priority</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={sla} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="priority" tick={{ fontSize:11, fill:'#8b9fc7' }} />
                <YAxis tick={{ fontSize:10, fill:'#6070a0' }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize:'11px', color:'#8b9fc7' }} />
                <Bar dataKey="total"    name="Total"    fill="#3b82f6" radius={[3,3,0,0]} />
                <Bar dataKey="breached" name="Breached" fill="#ef4444" radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* ── PREDICTIONS ────────────────────────────────────────── */}
      {activeTab === 'predictions' && (
        <div className="analytics-content animate-fade">
          <div className="analytics-two-col">
            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>Predictive Volume Forecast</h3>
              <p className="chart-sub" style={{ marginBottom:'16px' }}>Actual vs AI-predicted ticket volume (2026)</p>
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={pred} margin={{ top:5, right:10, left:-20, bottom:0 }}>
                  <defs>
                    <linearGradient id="gActual"    x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#7c3aed" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#7c3aed" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gPredicted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#06b6d4" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" tick={{ fontSize:10, fill:'#6070a0' }} />
                  <YAxis tick={{ fontSize:10, fill:'#6070a0' }} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize:'11px', color:'#8b9fc7' }} />
                  <Area type="monotone" dataKey="actual"    name="Actual"    stroke="#7c3aed" fill="url(#gActual)"    strokeWidth={2} connectNulls={false} />
                  <Area type="monotone" dataKey="predicted" name="Predicted" stroke="#06b6d4" fill="url(#gPredicted)" strokeWidth={2} strokeDasharray="5 3" />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>AI Forecast Insights</h3>
              <p className="chart-sub" style={{ marginBottom:'16px' }}>ML-based trend analysis</p>
              <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>
                {[
                  { icon:'📈', color:'#ef4444', title:'Volume Rising', desc:'Ticket volume projected to increase 18% by Sep 2026. Proactive hiring recommended.' },
                  { icon:'⚡', color:'#f59e0b', title:'SLA Risk Alert', desc:'Q3 2026 shows elevated SLA breach probability. Hardware team capacity needs review.' },
                  { icon:'🤖', color:'#7c3aed', title:'Automation Opportunity', desc:'Password Reset & VPN issues suitable for self-service automation. Est. 22% reduction.' },
                  { icon:'🏆', color:'#10b981', title:'Finance Dept Leading', desc:'Finance maintains highest resolution rates. Best practices documented for rollout.' },
                  { icon:'📊', color:'#06b6d4', title:'Model Accuracy: 89.3%', desc:'Prediction model trained on 90-day historical data. Retrain monthly for accuracy.' },
                ].map((item, i) => (
                  <div key={i} style={{ display:'flex', gap:'12px', padding:'12px', borderRadius:'10px', background:'rgba(255,255,255,0.03)', border:`1px solid ${item.color}25` }}>
                    <span style={{ fontSize:'20px', filter:`drop-shadow(0 0 6px ${item.color}80)` }}>{item.icon}</span>
                    <div>
                      <div style={{ fontSize:'12px', fontWeight:700, color:item.color, marginBottom:'3px' }}>{item.title}</div>
                      <div style={{ fontSize:'11px', color:'var(--text-secondary)', lineHeight:1.5 }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── SENTIMENT ──────────────────────────────────────────── */}
      {activeTab === 'sentiment' && (
        <div className="analytics-content animate-fade">
          <div className="analytics-two-col">
            {/* Scatter plot */}
            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>Sentiment vs Resolution Time</h3>
              <p className="chart-sub" style={{ marginBottom:'16px' }}>Lower sentiment = longer resolution time</p>
              <ResponsiveContainer width="100%" height={280}>
                <ScatterChart margin={{ top:5, right:10, left:-20, bottom:0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="x" name="Sentiment" type="number" domain={[-1,1]} tick={{ fontSize:10, fill:'#6070a0' }} label={{ value:'Sentiment Score', position:'insideBottom', offset:-2, fill:'#6070a0', fontSize:11 }} />
                  <YAxis dataKey="y" name="Resolution (h)" type="number" tick={{ fontSize:10, fill:'#6070a0' }} />
                  <Tooltip cursor={{ strokeDasharray:'3 3' }} content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0]?.payload;
                    return (
                      <div style={{ background:'rgba(8,12,26,0.96)', border:'1px solid rgba(255,255,255,0.12)', borderRadius:'10px', padding:'10px 14px', fontSize:'12px' }}>
                        <p style={{ color:'#f0f4ff', fontWeight:600, marginBottom:'4px' }}>{d?.category}</p>
                        <p style={{ color:'#8b9fc7', margin:'2px 0' }}>Sentiment: <strong style={{ color:getSentimentColor(d?.x) }}>{d?.x?.toFixed(2)}</strong></p>
                        <p style={{ color:'#8b9fc7', margin:'2px 0' }}>Resolution: <strong>{d?.y?.toFixed(1)}h</strong></p>
                      </div>
                    );
                  }} />
                  {['Critical','High','Medium','Low'].map(p => (
                    <Scatter key={p} name={p} data={sentimentTickets.filter(t => t.priority === p)}
                      fill={PRIORITY_CHART_COLORS[p]} opacity={0.7} />
                  ))}
                  <Legend wrapperStyle={{ fontSize:'11px', color:'#8b9fc7' }} />
                </ScatterChart>
              </ResponsiveContainer>
            </div>

            {/* Sentiment by dept */}
            <div className="chart-card glass">
              <h3 className="chart-title" style={{ marginBottom:'4px' }}>Avg Sentiment by Department</h3>
              <p className="chart-sub" style={{ marginBottom:'16px' }}>Negative = frustrated users</p>
              <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
                {dept.sort((a,b) => (b.avg_sentiment||0) - (a.avg_sentiment||0)).map((d, i) => {
                  const score = d.avg_sentiment || 0;
                  const color = getSentimentColor(score);
                  const pct = Math.round((score + 1) * 50);
                  return (
                    <div key={i}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'4px' }}>
                        <span style={{ fontSize:'12px', color:'var(--text-secondary)', fontWeight:500 }}>{d.department}</span>
                        <span style={{ fontSize:'12px', fontWeight:700, color }}>{score > 0 ? '+' : ''}{score.toFixed(2)} — {getSentimentLabel(score)}</span>
                      </div>
                      <div style={{ height:'5px', background:'rgba(255,255,255,0.07)', borderRadius:'10px', overflow:'hidden' }}>
                        <div style={{ width:`${pct}%`, height:'100%', background:color, borderRadius:'10px', transition:'width 1s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop:'20px', padding:'12px', borderRadius:'10px', background:'rgba(6,182,212,0.06)', border:'1px solid rgba(6,182,212,0.2)' }}>
                <div style={{ fontSize:'11px', fontWeight:700, color:'#22d3ee', marginBottom:'6px' }}>💡 AI Insight</div>
                <div style={{ fontSize:'11px', color:'var(--text-secondary)', lineHeight:1.6 }}>
                  Engineering shows the most negative sentiment (-0.22) driven by VPN & Application Crash tickets.
                  Finance & Legal users are most satisfied with support. Consider targeted SLAs per department.
                </div>
              </div>
            </div>
          </div>

          {/* Sentiment distribution bar */}
          <div className="chart-card glass" style={{ marginTop:'16px' }}>
            <h3 className="chart-title" style={{ marginBottom:'4px' }}>Sentiment Distribution</h3>
            <p className="chart-sub" style={{ marginBottom:'16px' }}>User satisfaction across all tickets</p>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:'12px' }}>
              {[
                { label:'Very Frustrated', range:'< -0.5', count: MOCK_DATA.tickets.filter(t => t.sentiment_score < -0.5).length, color:'#ef4444' },
                { label:'Frustrated',      range:'-0.5 to -0.2', count: MOCK_DATA.tickets.filter(t => t.sentiment_score >= -0.5 && t.sentiment_score < -0.2).length, color:'#f97316' },
                { label:'Neutral',         range:'-0.2 to 0.3', count: MOCK_DATA.tickets.filter(t => t.sentiment_score >= -0.2 && t.sentiment_score < 0.3).length, color:'#8b9fc7' },
                { label:'Positive',        range:'>= 0.3', count: MOCK_DATA.tickets.filter(t => t.sentiment_score >= 0.3).length, color:'#10b981' },
              ].map((s, i) => (
                <div key={i} style={{ padding:'14px', borderRadius:'10px', background:`${s.color}0d`, border:`1px solid ${s.color}30`, textAlign:'center' }}>
                  <div style={{ fontSize:'24px', fontWeight:900, color:s.color }}>{s.count}</div>
                  <div style={{ fontSize:'11px', fontWeight:600, color:s.color, margin:'4px 0 2px' }}>{s.label}</div>
                  <div style={{ fontSize:'10px', color:'var(--text-muted)' }}>{s.range}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
