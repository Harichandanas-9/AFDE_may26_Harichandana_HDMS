import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import './Sidebar.css';

const NAV_ITEMS = [
  { path: '/',           label: 'Dashboard',    participantLabel: 'Dashboard',    icon: '⚡', end: true,        adminOnly: false },
  { path: '/tickets',    label: 'Tickets',      participantLabel: 'My Tickets',   icon: '🎫',                   adminOnly: false },
  { path: '/analytics',  label: 'Analytics',    icon: '📊',                                                     adminOnly: true  },
  { path: '/root-cause', label: 'Root Cause',   icon: '🔬',                                                     adminOnly: true  },
  { path: '/create',     label: 'New Ticket',   participantLabel: 'Raise Ticket', icon: '✏️', highlight: true,  adminOnly: false },
  { path: '/etl',        label: 'ETL Pipeline', icon: '🔄',                                                     adminOnly: true  },
];

export default function Sidebar({ collapsed, onToggle }) {
  const { isAdmin } = useAuth();

  const visibleItems = isAdmin
    ? NAV_ITEMS
    : NAV_ITEMS.filter(item => item.participantLabel !== undefined);

  return (
    <aside className="app-sidebar" data-collapsed={collapsed}>

      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">H</div>
        {!collapsed && (
          <div className="sidebar-logo-text">
            <span className="sidebar-logo-title">
              <span className="logo-line1">HelpDesk</span>
              <span className="logo-line2">Management System</span>
            </span>
            <span className="sidebar-logo-sub">AI Support Hub for IT</span>
          </div>
        )}
        <button className="sidebar-toggle" onClick={onToggle} aria-label="Toggle sidebar">
          {collapsed ? '›' : '‹'}
        </button>
      </div>

      {/* Live status */}
      {!collapsed && (
        <div className="sidebar-live">
          <span className="live-dot" />
          <span style={{ fontSize:'11px', color:'var(--text-muted)' }}>Live Dashboard</span>
        </div>
      )}

      {/* Role badge */}
      <div className="sidebar-role-badge">
        {isAdmin
          ? <span className="role-badge-admin">{collapsed ? '🛡️' : '🛡️ Admin'}</span>
          : <span className="role-badge-participant">{collapsed ? '👤' : '👤 User'}</span>
        }
      </div>

      {/* Divider */}
      <div className="sidebar-divider" />

      {/* Navigation */}
      <nav className="sidebar-nav">
        {visibleItems.map(item => {
          const displayLabel = isAdmin ? item.label : (item.participantLabel || item.label);
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `sidebar-item ${isActive ? 'active' : ''} ${item.highlight ? 'highlight' : ''}`
              }
            >
              <span className="sidebar-icon">{item.icon}</span>
              {!collapsed && (
                <>
                  <span className="sidebar-label">{displayLabel}</span>
                  {item.adminOnly && isAdmin && <span className="sidebar-item-badge">Admin</span>}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="sidebar-footer">
          <div style={{ fontSize:'10px', color:'var(--text-muted)', opacity:0.6 }}>
            AFDE_MAY26 · Phase 2
          </div>
        </div>
      )}
    </aside>
  );
}
