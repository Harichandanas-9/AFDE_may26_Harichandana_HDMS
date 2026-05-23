import { useState } from 'react';
import { INSIGHT_CONFIG } from '../../utils/colors';
import './AIInsightWidget.css';

export default function AIInsightWidget({ insights = [], loading }) {
  const [expanded, setExpanded] = useState(null);

  if (loading) {
    return (
      <div className="ai-widget glass">
        <div className="ai-widget-header">
          <div className="skeleton" style={{ height: '16px', width: '160px' }} />
        </div>
        {[1,2,3].map(i => (
          <div key={i} className="ai-insight-skeleton">
            <div className="skeleton" style={{ height: '12px', width: '40%', marginBottom: '6px' }} />
            <div className="skeleton" style={{ height: '10px', width: '80%' }} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="ai-widget glass">
      {/* Header */}
      <div className="ai-widget-header">
        <div className="ai-widget-title-group">
          <div className="ai-brain-icon">🧠</div>
          <div>
            <h3 className="ai-widget-title">AI Intelligence Feed</h3>
            <p className="ai-widget-sub">{insights.length} insights detected · Updated now</p>
          </div>
        </div>
        <span className="live-dot" style={{ marginLeft: 'auto' }} />
      </div>

      {/* Insights */}
      <div className="ai-insights-list">
        {insights.map((insight, i) => {
          const cfg = INSIGHT_CONFIG[insight.type] || INSIGHT_CONFIG.info;
          const isOpen = expanded === insight.id;
          return (
            <div
              key={insight.id || i}
              className={`ai-insight-item ${isOpen ? 'open' : ''}`}
              style={{ borderColor: cfg.border, '--insight-color': cfg.color }}
              onClick={() => setExpanded(isOpen ? null : insight.id)}
            >
              {/* Left accent */}
              <div className="insight-accent" style={{ background: cfg.color }} />

              {/* Content */}
              <div className="insight-body">
                <div className="insight-top">
                  <span className="insight-icon">{cfg.icon}</span>
                  <div className="insight-title-row">
                    <span className="insight-title">{insight.title}</span>
                    <span className={`insight-impact ${insight.impact}`}>{insight.impact}</span>
                  </div>
                  <span className="insight-toggle">{isOpen ? '▴' : '▾'}</span>
                </div>

                {isOpen && (
                  <div className="insight-expanded">
                    <p className="insight-desc">{insight.description}</p>
                    <div className="insight-action">
                      <span className="insight-action-label">Recommended Action</span>
                      <span className="insight-action-text">→ {insight.action}</span>
                    </div>
                    {insight.value !== undefined && (
                      <div className="insight-metric">
                        <span className="insight-metric-val" style={{ color: cfg.color }}>
                          {typeof insight.value === 'number' && insight.value % 1 !== 0
                            ? insight.value.toFixed(1)
                            : insight.value}
                          {insight.metric?.includes('rate') ? '%' : ''}
                        </span>
                        <span className="insight-metric-label">current metric</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {insights.length === 0 && (
          <div className="ai-empty">
            <span>✨</span>
            <p>No critical insights at this time. System operating normally.</p>
          </div>
        )}
      </div>
    </div>
  );
}
