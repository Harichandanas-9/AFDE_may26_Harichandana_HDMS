import AnimatedCounter from '../common/AnimatedCounter';
import './StatsCard.css';

export default function StatsCard({ title, value, subtext, icon, gradient, change, changeType, suffix = '', decimals = 0, loading }) {
  if (loading) {
    return (
      <div className="stats-card">
        <div className="skeleton" style={{ height: '14px', width: '60%', marginBottom: '16px' }} />
        <div className="skeleton" style={{ height: '36px', width: '80%', marginBottom: '8px' }} />
        <div className="skeleton" style={{ height: '12px', width: '50%' }} />
      </div>
    );
  }

  return (
    <div className="stats-card glass glass-hover" style={{ '--card-gradient': gradient }}>
      {/* Gradient top bar */}
      <div className="stats-card-bar" style={{ background: gradient }} />

      {/* Icon */}
      <div className="stats-card-icon" style={{ background: gradient }}>
        {icon}
      </div>

      {/* Value */}
      <div className="stats-card-body">
        <div className="stats-value">
          <AnimatedCounter value={value} decimals={decimals} suffix={suffix} />
        </div>
        <div className="stats-title">{title}</div>
        {(subtext || change !== undefined) && (
          <div className="stats-footer">
            {change !== undefined && (
              <span className={`stats-change ${changeType}`}>
                {change > 0 ? '↑' : '↓'} {Math.abs(change)}%
              </span>
            )}
            {subtext && <span className="stats-sub">{subtext}</span>}
          </div>
        )}
      </div>

      {/* Background glow */}
      <div className="stats-card-glow" style={{ background: gradient }} />
    </div>
  );
}
