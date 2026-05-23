// ── Vanilla Date Helpers ──────────────────────────────────────────────────────
function subDays(date, days) { const d = new Date(date); d.setDate(d.getDate() - days); return d; }
function addHours(date, h)   { return new Date(date.getTime() + h * 3600000); }
function fmt(d) {
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const dd = String(d.getDate()).padStart(2,'0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// ── Seeded pseudo-random ──────────────────────────────────────────────────────
let _seed = 42;
function rand() { _seed = (_seed * 1664525 + 1013904223) & 0xffffffff; return Math.abs(_seed) / 0x7fffffff; }
function pick(arr) { return arr[Math.floor(rand() * arr.length)]; }
function rInt(min, max) { return Math.floor(rand() * (max - min + 1)) + min; }

// ── Constants ─────────────────────────────────────────────────────────────────
const CATEGORIES = ['VPN Issue','Password Reset','Software Installation','Laptop Issue','Email Access','Network Connectivity','Hardware Request','Application Crash','Printer Issue','Data Recovery','Access Permission','System Slowdown'];
const DEPARTMENTS = ['Engineering','Marketing','Finance','HR','Sales','IT','Operations','Legal'];
const PRIORITIES  = ['Low','Medium','High','Critical'];
const STATUSES    = ['Open','In Progress','Resolved','Closed'];
const NAMES = ['Arjun Sharma','Priya Nair','Ravi Kumar','Deepa Menon','Santhosh Raj','Anjali Gupta','Vikram Singh','Meera Iyer','Rahul Verma','Kavya Reddy','Suresh Babu','Lakshmi Devi','Arun Krishnan','Divya Thomas','Manoj Pillai'];

const DESCRIPTIONS = {
  'VPN Issue': 'Unable to connect to corporate VPN. Receiving authentication error 619. Critical for remote work.',
  'Password Reset': 'Account locked after multiple failed attempts. Need immediate password reset to access systems.',
  'Software Installation': 'Need Visual Studio Code and Python 3.11 installed on workstation. Required for project work.',
  'Laptop Issue': 'Laptop freezing randomly. Blue screen errors appearing. Suspect hardware failure.',
  'Email Access': 'Cannot access Outlook. Receiving error: account not found. Emails not syncing since yesterday.',
  'Network Connectivity': 'Intermittent network drops every 20 minutes. Affecting video calls and file uploads.',
  'Hardware Request': 'Requesting 32GB RAM upgrade and additional monitor for development workstation.',
  'Application Crash': 'SAP ERP crashing on launch. Error code 0x800704cf. Blocking all finance operations.',
  'Printer Issue': 'HP LaserJet offline. Print jobs stuck in queue. Cannot clear print spooler.',
  'Data Recovery': 'Accidentally deleted project folder. Need urgent recovery before end of day.',
  'Access Permission': 'Requesting access to Azure DevOps repository and Confluence space for new project.',
  'System Slowdown': 'PC taking 15+ minutes to boot. Applications extremely slow. Disk usage at 100%.',
};

// ── Generate Tickets ──────────────────────────────────────────────────────────
export function generateMockTickets(count = 250) {
  _seed = 42;
  const now = new Date();
  const tickets = [];
  for (let i = 1; i <= count; i++) {
    const priority = pick(PRIORITIES);
    const status   = pick(STATUSES);
    const category = pick(CATEGORIES);
    const daysAgo  = rInt(0, 90);
    const created  = subDays(now, daysAgo);
    const slaH     = priority === 'Critical' ? 4 : priority === 'High' ? 8 : priority === 'Medium' ? 24 : 72;
    const resolved = (status === 'Resolved' || status === 'Closed')
      ? addHours(created, rInt(1, slaH * 2)) : null;
    const resH     = resolved ? (resolved - created) / 3600000 : null;
    const slaBreached = resH ? resH > slaH : (rand() < 0.15);
    const escalated   = slaBreached && rand() < 0.4;
    const sentiment   = priority === 'Critical' ? -(rand() * 0.5 + 0.4)
                      : priority === 'High'     ? -(rand() * 0.4 + 0.1)
                      : priority === 'Medium'   ? (rand() * 0.4 - 0.2)
                      :                           (rand() * 0.5 + 0.1);
    tickets.push({
      ticket_id:       i,
      employee_name:   pick(NAMES),
      department:      pick(DEPARTMENTS),
      issue_category:  category,
      description:     DESCRIPTIONS[category] || 'Technical issue requiring support team assistance.',
      priority,
      status,
      resolution_notes: (status === 'Resolved' || status === 'Closed') ? 'Issue diagnosed and resolved by L2 support team.' : null,
      created_at:      created.toISOString(),
      resolved_at:     resolved ? resolved.toISOString() : null,
      sla_breached:    slaBreached,
      escalated,
      sentiment_score: Math.round(sentiment * 100) / 100,
      resolution_time_hours: resH ? Math.round(resH * 10) / 10 : null,
    });
  }
  return tickets.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

// ── Dashboard Stats ───────────────────────────────────────────────────────────
export function generateMockDashboardStats(tickets) {
  const total      = tickets.length;
  const open       = tickets.filter(t => t.status === 'Open').length;
  const inProg     = tickets.filter(t => t.status === 'In Progress').length;
  const resolved   = tickets.filter(t => t.status === 'Resolved').length;
  const closed     = tickets.filter(t => t.status === 'Closed').length;
  const escalated  = tickets.filter(t => t.escalated).length;
  const slaBreached= tickets.filter(t => t.sla_breached).length;
  const byPriority = {}, byCategory = {}, byDept = {};
  tickets.forEach(t => {
    byPriority[t.priority]      = (byPriority[t.priority] || 0) + 1;
    byCategory[t.issue_category]= (byCategory[t.issue_category] || 0) + 1;
    byDept[t.department]        = (byDept[t.department] || 0) + 1;
  });
  const resTickets = tickets.filter(t => t.resolution_time_hours);
  const avgRes = resTickets.length
    ? Math.round(resTickets.reduce((s,t) => s + t.resolution_time_hours, 0) / resTickets.length * 10) / 10 : 0;
  return {
    total_tickets: total, open_tickets: open, in_progress_tickets: inProg,
    resolved_tickets: resolved, closed_tickets: closed,
    escalated_tickets: escalated, sla_breached_tickets: slaBreached,
    avg_resolution_hours: avgRes,
    resolution_rate: Math.round((resolved + closed) / total * 1000) / 10,
    by_priority: byPriority, by_category: byCategory, by_department: byDept,
    recent_tickets: tickets.slice(0, 10),
  };
}

// ── Trends ────────────────────────────────────────────────────────────────────
export function generateMockTrends(days = 30) {
  _seed = 99;
  const now = new Date();
  return Array.from({ length: days }, (_, i) => {
    const d = subDays(now, days - i - 1);
    const created  = rInt(4, 14);
    const resolved = rInt(3, 12);
    const breached = rInt(0, 3);
    return { date: fmt(d), created, resolved, breached, open: rInt(10, 40) };
  });
}

// ── Root Causes ───────────────────────────────────────────────────────────────
export function generateMockRootCauses() {
  return [
    { category: 'Password Reset',       count: 38, avg_resolution_h: 2.1,  sla_breach_rate: 4.2,  escalation_rate: 1.3,  trend: 'stable'  },
    { category: 'Email Access',          count: 35, avg_resolution_h: 3.8,  sla_breach_rate: 8.6,  escalation_rate: 5.7,  trend: 'rising'  },
    { category: 'VPN Issue',             count: 32, avg_resolution_h: 5.2,  sla_breach_rate: 18.7, escalation_rate: 12.5, trend: 'rising'  },
    { category: 'Application Crash',     count: 28, avg_resolution_h: 6.4,  sla_breach_rate: 21.4, escalation_rate: 14.3, trend: 'stable'  },
    { category: 'Software Installation', count: 25, avg_resolution_h: 4.1,  sla_breach_rate: 12.0, escalation_rate: 4.0,  trend: 'falling' },
    { category: 'Laptop Issue',          count: 22, avg_resolution_h: 18.6, sla_breach_rate: 27.3, escalation_rate: 18.2, trend: 'rising'  },
    { category: 'Network Connectivity',  count: 20, avg_resolution_h: 3.2,  sla_breach_rate: 15.0, escalation_rate: 10.0, trend: 'stable'  },
    { category: 'Access Permission',     count: 18, avg_resolution_h: 7.8,  sla_breach_rate: 22.2, escalation_rate: 16.7, trend: 'rising'  },
    { category: 'System Slowdown',       count: 16, avg_resolution_h: 9.3,  sla_breach_rate: 31.2, escalation_rate: 25.0, trend: 'rising'  },
    { category: 'Hardware Request',      count: 14, avg_resolution_h: 28.4, sla_breach_rate: 35.7, escalation_rate: 21.4, trend: 'stable'  },
    { category: 'Printer Issue',         count: 12, avg_resolution_h: 6.1,  sla_breach_rate: 16.7, escalation_rate: 8.3,  trend: 'falling' },
    { category: 'Data Recovery',         count: 10, avg_resolution_h: 42.1, sla_breach_rate: 50.0, escalation_rate: 40.0, trend: 'rising'  },
  ];
}

// ── Department Stats ──────────────────────────────────────────────────────────
export function generateMockDepartmentStats() {
  return [
    { department: 'Engineering', total: 68, open: 14, resolved: 45, sla_breached: 12, escalated: 8,  resolution_rate: 66.2, avg_sentiment: -0.22 },
    { department: 'Marketing',   total: 42, open: 8,  resolved: 31, sla_breached: 6,  escalated: 4,  resolution_rate: 73.8, avg_sentiment: -0.08 },
    { department: 'Finance',     total: 35, open: 5,  resolved: 28, sla_breached: 4,  escalated: 2,  resolution_rate: 80.0, avg_sentiment:  0.05 },
    { department: 'HR',          total: 28, open: 6,  resolved: 20, sla_breached: 3,  escalated: 2,  resolution_rate: 71.4, avg_sentiment: -0.10 },
    { department: 'Sales',       total: 25, open: 7,  resolved: 16, sla_breached: 5,  escalated: 4,  resolution_rate: 64.0, avg_sentiment: -0.28 },
    { department: 'IT',          total: 22, open: 4,  resolved: 17, sla_breached: 3,  escalated: 2,  resolution_rate: 77.3, avg_sentiment:  0.10 },
    { department: 'Operations',  total: 18, open: 3,  resolved: 14, sla_breached: 2,  escalated: 1,  resolution_rate: 77.8, avg_sentiment:  0.02 },
    { department: 'Legal',       total: 12, open: 2,  resolved: 10, sla_breached: 1,  escalated: 1,  resolution_rate: 83.3, avg_sentiment:  0.08 },
  ];
}

// ── SLA Stats ─────────────────────────────────────────────────────────────────
export function generateMockSLAStats() {
  return [
    { priority: 'Critical', total: 34, breached: 12, breach_rate: 35.3, avg_resolution_h: 3.8,  sla_threshold_h: 4  },
    { priority: 'High',     total: 56, breached: 14, breach_rate: 25.0, avg_resolution_h: 7.2,  sla_threshold_h: 8  },
    { priority: 'Medium',   total: 95, breached: 18, breach_rate: 18.9, avg_resolution_h: 19.4, sla_threshold_h: 24 },
    { priority: 'Low',      total: 65, breached: 6,  breach_rate:  9.2, avg_resolution_h: 48.6, sla_threshold_h: 72 },
  ];
}

// ── AI Insights ───────────────────────────────────────────────────────────────
export function generateMockAIInsights() {
  return [
    { id: 'critical-open', type: 'critical', title: '7 Critical Tickets Need Immediate Action',
      description: '7 critical tickets unresolved. 3 approaching SLA breach within 2 hours. Engineering and IT most affected.',
      impact: 'high', action: 'Escalate and assign senior agents immediately', metric: 'critical_open', value: 7 },
    { id: 'top-category', type: 'warning', title: "Password Reset Dominates Queue (38 tickets)",
      description: 'Password Reset accounts for 15.2% of all tickets. Consider deploying self-service password reset portal.',
      impact: 'medium', action: 'Deploy self-service password reset', metric: 'top_category', value: 38 },
    { id: 'sla-risk', type: 'warning', title: 'SLA Breach Rate at 19.2%',
      description: '48 of 250 tickets breached SLA. Hardware and Data Recovery categories have 35%+ breach rates.',
      impact: 'high', action: 'Review resource allocation for hardware/data teams', metric: 'sla_breach_rate', value: 19.2 },
    { id: 'eng-dept', type: 'info', title: 'Engineering Has Highest Ticket Volume',
      description: 'Engineering accounts for 68 tickets (27.2%). VPN and Application Crash are top issues.',
      impact: 'medium', action: 'Schedule infrastructure review with Engineering leads', metric: 'dept_volume', value: 68 },
    { id: 'resolution', type: 'success', title: 'Finance & Legal Achieving 80%+ Resolution Rate',
      description: 'Finance (80%) and Legal (83.3%) teams show best resolution rates. Best practices to be shared.',
      impact: 'low', action: 'Document and share best practices across departments', metric: 'resolution_rate', value: 80 },
  ];
}

// ── Predictions ───────────────────────────────────────────────────────────────
export function generateMockPredictions() {
  return [
    { month: 'Jan 26', actual: 72,  predicted: 70 },
    { month: 'Feb 26', actual: 68,  predicted: 71 },
    { month: 'Mar 26', actual: 81,  predicted: 75 },
    { month: 'Apr 26', actual: 75,  predicted: 78 },
    { month: 'May 26', actual: 88,  predicted: 82 },
    { month: 'Jun 26', actual: null, predicted: 85 },
    { month: 'Jul 26', actual: null, predicted: 91 },
    { month: 'Aug 26', actual: null, predicted: 87 },
    { month: 'Sep 26', actual: null, predicted: 79 },
  ];
}

// ── MOCK_DATA Singleton ───────────────────────────────────────────────────────
const _tickets = generateMockTickets(250);
export const MOCK_DATA = {
  tickets:         _tickets,
  dashboardStats:  generateMockDashboardStats(_tickets),
  trends:          generateMockTrends(30),
  rootCauses:      generateMockRootCauses(),
  departmentStats: generateMockDepartmentStats(),
  slaStats:        generateMockSLAStats(),
  aiInsights:      generateMockAIInsights(),
  predictions:     generateMockPredictions(),
};
