import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './AdminLogin.css';

const DIGITS = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

export default function AdminLogin() {
  const navigate = useNavigate();
  const { isAdmin, verifyPin, isLocked, lockoutSecondsLeft, attemptsLeft, resetPinToDefault } = useAuth();
  const [pin, setPin]         = useState('');
  const [shake, setShake]     = useState(false);
  const [error, setError]     = useState('');
  const [timer, setTimer]     = useState(0);
  const [success, setSuccess] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // Already admin? Redirect away
  useEffect(() => {
    if (isAdmin) navigate('/');
  }, [isAdmin, navigate]);

  // Lockout countdown
  useEffect(() => {
    if (!isLocked) { setTimer(0); return; }
    setTimer(lockoutSecondsLeft);
    const id = setInterval(() => {
      setTimer(t => {
        if (t <= 1) { clearInterval(id); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isLocked, lockoutSecondsLeft]);

  const handleDigit = useCallback((d) => {
    if (isLocked || pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    setError('');

    if (next.length === 4) {
      setTimeout(() => {
        const result = verifyPin(next);
        if (result === 'success') {
          setSuccess(true);
          setTimeout(() => navigate('/'), 900);
        } else if (result === 'locked') {
          setPin('');
          setError('Too many attempts. Account locked for 30 seconds.');
          setTimer(30);
        } else {
          setShake(true);
          setPin('');
          const left = attemptsLeft - 1;
          setError(`Incorrect PIN — ${left} attempt${left !== 1 ? 's' : ''} remaining`);
          setTimeout(() => setShake(false), 600);
        }
      }, 120);
    }
  }, [pin, isLocked, verifyPin, attemptsLeft, navigate]);

  const handleBackspace = useCallback(() => {
    setPin(p => p.slice(0, -1));
    setError('');
  }, []);

  const handleKey = useCallback((e) => {
    if (e.key === 'Escape') { navigate('/'); return; }
    if (e.key === 'Backspace') { handleBackspace(); return; }
    if (/^[0-9]$/.test(e.key)) handleDigit(e.key);
  }, [handleDigit, handleBackspace, navigate]);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  return (
    <div className="admin-login-page">
      {/* Animated background orbs */}
      <div className="login-orb login-orb-1" />
      <div className="login-orb login-orb-2" />
      <div className="login-orb login-orb-3" />

      <div className="login-container">
        {/* Brand */}
        <div className="login-brand">
          <div className="login-logo">
            <span className="login-logo-icon">🎫</span>
          </div>
          <h1 className="login-title">HDMS</h1>
          <p className="login-subtitle">Helpdesk Management System</p>
          <div className="login-divider">
            <span className="login-divider-text">Admin Authentication</span>
          </div>
        </div>

        {/* Card */}
        <div className={`login-card glass ${shake ? 'login-shake' : ''} ${success ? 'login-success-glow' : ''}`}>

          {success ? (
            <div className="login-success-state">
              <div className="login-success-icon">✓</div>
              <p>Welcome back, Admin</p>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>Redirecting to dashboard…</p>
            </div>
          ) : (
            <>
              <div className="login-card-header">
                <div className="login-shield">🛡️</div>
                <h2>Admin Access</h2>
                <p>Enter your secure 4-digit PIN</p>
              </div>

              {/* PIN dots */}
              <div className="login-pin-dots">
                {[0, 1, 2, 3].map(i => (
                  <div key={i} className={`login-pin-dot ${i < pin.length ? 'filled' : ''}`} />
                ))}
              </div>

              {/* Error / locked */}
              <div className="login-message-area">
                {isLocked && timer > 0 ? (
                  <div className="login-error locked">
                    <span>🔒</span>
                    <span>Account locked — {timer}s remaining</span>
                  </div>
                ) : error ? (
                  <div className="login-error">
                    <span>⚠</span>
                    <span>{error}</span>
                  </div>
                ) : (
                  <div className="login-hint-placeholder" />
                )}
              </div>

              {/* Numpad */}
              <div className={`login-numpad ${isLocked ? 'numpad-locked' : ''}`}>
                {DIGITS.map((d, i) => {
                  if (d === '') return <div key={i} className="numpad-spacer" />;
                  if (d === '⌫') return (
                    <button key={i} className="numpad-key backspace-key" onClick={handleBackspace} disabled={isLocked}>
                      {d}
                    </button>
                  );
                  return (
                    <button key={i} className="numpad-key" onClick={() => handleDigit(d)} disabled={isLocked}>
                      {d}
                    </button>
                  );
                })}
              </div>

              {/* Hint toggle */}
              <button
                className="login-hint-toggle"
                onClick={() => setShowHint(h => !h)}
              >
                {showHint ? '▲ Hide hint' : '? Need help with the PIN?'}
              </button>

              {showHint && (
                <div className="login-hint-box">
                  Default PIN is <strong>1234</strong>. Contact your system admin if locked out.
                  <button className="login-reset-btn" onClick={resetPinToDefault}>Reset to default</button>
                </div>
              )}

              {/* Footer */}
              <div className="login-footer">
                <button className="login-cancel-btn" onClick={() => navigate('/')}>
                  ← Back to Dashboard
                </button>
                <div className="login-security-badge">
                  <span>🔐</span>
                  <span>Session-secured</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Metadata */}
        <div className="login-meta">
          <span>HDMS v2.0</span>
          <span>·</span>
          <span>AFDE_MAY26</span>
          <span>·</span>
          <span>Phase 2</span>
        </div>
      </div>
    </div>
  );
}
