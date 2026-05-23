import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/AuthContext';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import Dashboard from './pages/Dashboard';
import Tickets from './pages/Tickets';
import Analytics from './pages/Analytics';
import RootCause from './pages/RootCause';
import CreateTicket from './pages/CreateTicket';
import TicketDetails from './pages/TicketDetails';
import ETLDashboard from './pages/ETLDashboard';
import AdminLogin from './pages/AdminLogin';
import { checkHealth } from './services/api';
import './App.css';

/* Protected route — redirects to /admin/login if not admin */
function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  const location = useLocation();
  if (!isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }
  return children;
}

function AppShell({ backendOnline, pingBackend, theme, toggleTheme }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="app-shell" data-sidebar-collapsed={sidebarCollapsed}>
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed(c => !c)}
        backendOnline={backendOnline}
      />
      <div className="app-main">
        <Header
          backendOnline={backendOnline}
          onRefresh={pingBackend}
          theme={theme}
          toggleTheme={toggleTheme}
        />
        <main className="app-content">
          <Routes>
            <Route path="/"             element={<Dashboard />} />
            <Route path="/tickets"      element={<Tickets />} />
            <Route path="/tickets/:id"  element={<TicketDetails />} />
            <Route path="/analytics"    element={<Analytics />} />
            <Route path="/root-cause"   element={<RootCause />} />
            <Route path="/create"       element={<CreateTicket />} />
            <Route path="/etl"          element={
              <AdminRoute>
                <ETLDashboard />
              </AdminRoute>
            } />
            <Route path="*"             element={<NotFound />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [backendOnline, setBackendOnline] = useState(null);
  const [theme, setTheme] = useState(() => localStorage.getItem('hdms_theme') || 'dark');

  /* Apply theme attribute to <html> whenever theme changes */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('hdms_theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(t => t === 'dark' ? 'light' : 'dark');
  }, []);

  const pingBackend = useCallback(async () => {
    try {
      await checkHealth();
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    pingBackend();
    const interval = setInterval(pingBackend, 30_000);
    return () => clearInterval(interval);
  }, [pingBackend]);

  return (
    <AuthProvider>
      <Routes>
        {/* Stand-alone admin login page (no sidebar/header) */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* All other routes use the full app shell */}
        <Route path="/*" element={
          <AppShell
            backendOnline={backendOnline}
            pingBackend={pingBackend}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        } />
      </Routes>
    </AuthProvider>
  );
}

function NotFound() {
  return (
    <div style={{ padding: '80px', textAlign: 'center' }}>
      <div style={{ fontSize: '72px', marginBottom: '16px', filter: 'drop-shadow(0 0 24px rgba(147,51,234,0.6))' }}>🌌</div>
      <h2 style={{ fontSize: '28px', fontWeight: 800, marginBottom: '8px', color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
        404 — Page Not Found
      </h2>
      <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '28px' }}>
        The page you're looking for doesn't exist.
      </p>
      <a href="/" className="btn btn-primary" style={{ textDecoration: 'none', padding: '12px 28px', fontSize: '14px' }}>
        ← Back to Dashboard
      </a>
    </div>
  );
}
