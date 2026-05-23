import { getPriorityConfig, getStatusConfig } from '../../utils/colors';

export function PriorityBadge({ priority, size = 'sm' }) {
  const cfg = getPriorityConfig(priority);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: size === 'lg' ? '4px 12px' : '2px 8px',
        borderRadius: '20px',
        fontSize: size === 'lg' ? '12px' : '11px',
        fontWeight: 600,
        letterSpacing: '0.3px',
        background: cfg.bg,
        color: cfg.text,
        border: `1px solid ${cfg.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: cfg.color, flexShrink: 0, display: 'inline-block' }} />
      {priority}
    </span>
  );
}

export function StatusBadge({ status, size = 'sm' }) {
  const cfg = getStatusConfig(status);
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        padding: size === 'lg' ? '4px 12px' : '2px 8px',
        borderRadius: '20px',
        fontSize: size === 'lg' ? '12px' : '11px',
        fontWeight: 600,
        background: cfg.bg,
        color: cfg.text,
        border: `1px solid ${cfg.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ fontSize: '10px' }}>{cfg.icon}</span>
      {status}
    </span>
  );
}

export function EscalatedBadge() {
  return (
    <span className="badge badge-escalated" style={{ gap: '4px' }}>
      ⚠ Escalated
    </span>
  );
}

export function SLABadge({ breached }) {
  return breached ? (
    <span className="badge badge-critical" style={{ fontSize: '10px' }}>SLA ⚡</span>
  ) : (
    <span className="badge badge-success" style={{ fontSize: '10px' }}>SLA ✓</span>
  );
}
