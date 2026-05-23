import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import RoleAvatarSwitcher from '../common/RoleAvatarSwitcher';
import { useAuth } from '../../context/AuthContext';
import './Header.css';

const PAGE_TITLES = {
  '/':           { title: 'Intelligence Dashboard', sub: 'Real-time AI-powered analytics', icon: '⚡' },
  '/tickets':    { title: 'Ticket Management',      sub: 'View, filter and manage all support tickets', icon: '🎫' },
  '/analytics':  { title: 'Advanced Analytics',     sub: 'Root cause analysis & predictive insights', icon: '📊' },
  '/root-cause': { title: 'Root Cause Analysis',    sub: 'AI-powered issue pattern detection', icon: '🔬' },
  '/create':     { title: 'Create New Ticket',      sub: 'Submit a new support request', icon: '✏️' },
  '/etl':        { title: 'ETL Pipeline',           sub: 'Data extraction, transformation and loading', icon: '🔄' },
};

export default function Header({ backendOnline, onRefresh, theme, toggleTheme }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { role } = useAuth();
  const [searchVal, setSearchVal] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const page = PAGE_TITLES[location.pathname] || { title: 'HDMS', sub: '', icon: '🚀' };

  const handleSearch = (e) => {
    if (e.key === 'Enter' && searchVal.trim()) {
      navigate(`/tickets?q=${encodeURIComponent(searchVal.trim())}`);
      setSearchVal('');
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh?.();
    setTimeout(() => setRefreshing(false), 800);
  };

  const statusLabel = backendOnline === true ? 'API Live'
    : backendOnline === false ? 'Demo Mode' : 'Connecting…';
  const statusClass = backendOnline === true ? 'online'
    : backendOnline === false ? 'offline' : 'checking';

  return (
    <header className="app-header">
      {/* Page title */}
      <div className="header-title-group">
        <span className="header-page-icon">{page.icon}</span>
        <div>
          <h1 className="header-title">{page.title}</h1>
          {page.sub && <p className="header-sub">{page.sub}</p>}
        </div>
      </div>

      {/* Center search */}
      <div className="header-search">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          placeholder="Search tickets, departments, categories…"
          value={searchVal}
          onChange={e => setSearchVal(e.target.value)}
          onKeyDown={handleSearch}
          className="header-search-input"
        />
        <kbd className="search-kbd">↵</kbd>
      </div>

      {/* Right actions */}
      <div className="header-actions">
        {/* Backend status chip */}
        <button
          className={`header-status-chip ${statusClass}`}
          onClick={handleRefresh}
          title="Click to refresh connection"
        >
          <span className={statusClass === 'online' ? 'live-dot' : ''} style={statusClass !== 'online' ? { width:8, height:8, borderRadius:'50%', background: statusClass==='offline'?'#f87171':'#fcd34d', display:'inline-block' } : {}} />
          <span>{statusLabel}</span>
        </button>

        {/* Refresh button */}
        <button
          className="header-refresh-btn"
          onClick={handleRefresh}
          title="Refresh data"
        >
          <span style={{ display:'inline-block', animation: refreshing ? 'spin 0.8s linear infinite' : 'none' }}>
            ↺
          </span>
        </button>

        {/* Theme toggle */}
        <button
          className="header-theme-btn"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        {/* Role switcher */}
        <RoleAvatarSwitcher />
      </div>
    </header>
  );
}
