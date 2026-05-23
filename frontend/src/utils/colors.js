/**
 * HDMS — Priority & Status Color System
 * Enterprise-grade, accessible color mapping used consistently across the entire application.
 */

// ── Priority ────────────────────────────────────────────────────────────────

export const PRIORITY_CONFIG = {
  Critical: {
    color:   '#ef4444',
    bg:      'rgba(239,68,68,0.12)',
    border:  'rgba(239,68,68,0.3)',
    text:    '#f87171',
    glow:    '0 0 20px rgba(239,68,68,0.3)',
    badge:   'badge-critical',
    dot:     '#ef4444',
    gradient:'linear-gradient(135deg, #ef4444, #dc2626)',
    rank: 1,
  },
  High: {
    color:   '#f97316',
    bg:      'rgba(249,115,22,0.12)',
    border:  'rgba(249,115,22,0.3)',
    text:    '#fb923c',
    glow:    '0 0 20px rgba(249,115,22,0.3)',
    badge:   'badge-high',
    dot:     '#f97316',
    gradient:'linear-gradient(135deg, #f97316, #ea580c)',
    rank: 2,
  },
  Medium: {
    color:   '#eab308',
    bg:      'rgba(234,179,8,0.12)',
    border:  'rgba(234,179,8,0.3)',
    text:    '#facc15',
    glow:    '0 0 20px rgba(234,179,8,0.3)',
    badge:   'badge-medium',
    dot:     '#eab308',
    gradient:'linear-gradient(135deg, #eab308, #ca8a04)',
    rank: 3,
  },
  Low: {
    color:   '#22c55e',
    bg:      'rgba(34,197,94,0.12)',
    border:  'rgba(34,197,94,0.3)',
    text:    '#4ade80',
    glow:    '0 0 20px rgba(34,197,94,0.3)',
    badge:   'badge-low',
    dot:     '#22c55e',
    gradient:'linear-gradient(135deg, #22c55e, #16a34a)',
    rank: 4,
  },
};

// ── Status ───────────────────────────────────────────────────────────────────

export const STATUS_CONFIG = {
  Open: {
    color:   '#3b82f6',
    bg:      'rgba(59,130,246,0.12)',
    border:  'rgba(59,130,246,0.3)',
    text:    '#60a5fa',
    badge:   'badge-open',
    icon:    '○',
    gradient:'linear-gradient(135deg, #3b82f6, #2563eb)',
  },
  'In Progress': {
    color:   '#8b5cf6',
    bg:      'rgba(139,92,246,0.12)',
    border:  'rgba(139,92,246,0.3)',
    text:    '#a78bfa',
    badge:   'badge-in-progress',
    icon:    '◑',
    gradient:'linear-gradient(135deg, #8b5cf6, #7c3aed)',
  },
  Resolved: {
    color:   '#10b981',
    bg:      'rgba(16,185,129,0.12)',
    border:  'rgba(16,185,129,0.3)',
    text:    '#34d399',
    badge:   'badge-resolved',
    icon:    '✓',
    gradient:'linear-gradient(135deg, #10b981, #059669)',
  },
  Closed: {
    color:   '#64748b',
    bg:      'rgba(100,116,139,0.12)',
    border:  'rgba(100,116,139,0.3)',
    text:    '#94a3b8',
    badge:   'badge-closed',
    icon:    '✗',
    gradient:'linear-gradient(135deg, #64748b, #475569)',
  },
  Escalated: {
    color:   '#ef4444',
    bg:      'rgba(239,68,68,0.12)',
    border:  'rgba(239,68,68,0.3)',
    text:    '#f87171',
    badge:   'badge-escalated',
    icon:    '⚠',
    gradient:'linear-gradient(135deg, #ef4444, #dc2626)',
  },
};

// ── Chart Colors ─────────────────────────────────────────────────────────────

export const CHART_COLORS = [
  '#7c3aed', '#06b6d4', '#10b981', '#f59e0b',
  '#f43f5e', '#3b82f6', '#ec4899', '#8b5cf6',
  '#22c55e', '#ef4444', '#a78bfa', '#34d399',
];

export const PRIORITY_CHART_COLORS = {
  Critical: '#ef4444',
  High:     '#f97316',
  Medium:   '#eab308',
  Low:      '#22c55e',
};

export const STATUS_CHART_COLORS = {
  Open:          '#3b82f6',
  'In Progress': '#8b5cf6',
  Resolved:      '#10b981',
  Closed:        '#64748b',
};

// ── Insight Type Colors ───────────────────────────────────────────────────────

export const INSIGHT_CONFIG = {
  critical: { color: '#ef4444', bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)', icon: '🚨' },
  warning:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)', icon: '⚠️' },
  info:     { color: '#06b6d4', bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.2)', icon: '💡' },
  success:  { color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)', icon: '✅' },
};

// ── Helpers ──────────────────────────────────────────────────────────────────

export const getPriorityConfig = (priority) =>
  PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.Medium;

export const getStatusConfig = (status) =>
  STATUS_CONFIG[status] || STATUS_CONFIG.Open;

export const getPriorityColor = (priority) =>
  PRIORITY_CONFIG[priority]?.color || '#8b9fc7';

export const getStatusColor = (status) =>
  STATUS_CONFIG[status]?.color || '#8b9fc7';

export const getPriorityBadgeClass = (priority) =>
  PRIORITY_CONFIG[priority]?.badge || 'badge-medium';

export const getStatusBadgeClass = (status) => {
  const key = (status || '').replace(/\s+/g, '-').toLowerCase();
  return `badge-${key}`;
};

export const getTrendColor = (trend) => ({
  rising:  '#ef4444',
  falling: '#10b981',
  stable:  '#8b9fc7',
})[trend] || '#8b9fc7';

export const getTrendIcon = (trend) => ({
  rising:  '↑',
  falling: '↓',
  stable:  '→',
})[trend] || '→';

export const getSentimentLabel = (score) => {
  if (score === null || score === undefined) return 'Neutral';
  if (score >= 0.3)  return 'Positive';
  if (score >= -0.2) return 'Neutral';
  if (score >= -0.5) return 'Frustrated';
  return 'Very Frustrated';
};

export const getSentimentColor = (score) => {
  if (score === null || score === undefined) return '#8b9fc7';
  if (score >= 0.3)  return '#10b981';
  if (score >= -0.2) return '#8b9fc7';
  if (score >= -0.5) return '#f59e0b';
  return '#ef4444';
};
