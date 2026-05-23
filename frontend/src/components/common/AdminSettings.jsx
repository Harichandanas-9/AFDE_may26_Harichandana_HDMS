import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import './AdminSettings.css';

export default function AdminSettings({ onClose }) {
  const { changePin, switchToParticipant, isAdmin } = useAuth();

  const [currentPin, setCurrentPin] = useState('');
  const [newPin,     setNewPin]     = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [message,    setMessage]    = useState(null); // { type: 'success'|'error', text }
  const [tab,        setTab]        = useState('pin'); // 'pin' | 'info'

  if (!isAdmin) return null;

  const handleChangePin = (e) => {
    e.preventDefault();
    setMessage(null);

    if (!/^\d{4}$/.test(newPin)) {
      setMessage({ type: 'error', text: 'New PIN must be exactly 4 digits.' });
      return;
    }
    if (newPin !== confirmPin) {
      setMessage({ type: 'error', text: 'New PIN and confirmation do not match.' });
      return;
    }

    const result = changePin(currentPin, newPin);
    if (result === 'success') {
      setMessage({ type: 'success', text: '✅ PIN changed successfully!' });
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
    } else if (result === 'wrong_current') {
      setMessage({ type: 'error', text: 'Current PIN is incorrect.' });
    } else {
      setMessage({ type: 'error', text: 'Unauthorized.' });
    }
  };

  const handleLogout = () => {
    switchToParticipant();
    onClose();
  };

  return (
    <div className="admin-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="admin-settings-modal">

        {/* Header */}
        <div className="admin-modal-header">
          <div className="admin-modal-title">
            <span className="admin-modal-icon">🛡️</span>
            <div>
              <h2>Admin Panel</h2>
              <p>Manage your administrator settings</p>
            </div>
          </div>
          <button className="admin-close-btn" onClick={onClose}>✕</button>
        </div>

        {/* Tabs */}
        <div className="admin-tabs">
          <button className={`admin-tab ${tab === 'pin' ? 'active' : ''}`} onClick={() => setTab('pin')}>
            🔑 Change PIN
          </button>
          <button className={`admin-tab ${tab === 'info' ? 'active' : ''}`} onClick={() => setTab('info')}>
            ℹ️ Role Info
          </button>
        </div>

        {/* PIN change tab */}
        {tab === 'pin' && (
          <form className="admin-form" onSubmit={handleChangePin}>
            <div className="admin-form-group">
              <label>Current PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={currentPin}
                onChange={e => setCurrentPin(e.target.value.replace(/\D/g,'').slice(0,4))}
                placeholder="••••"
                className="admin-input"
                autoFocus
              />
            </div>

            <div className="admin-form-group">
              <label>New PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={e => setNewPin(e.target.value.replace(/\D/g,'').slice(0,4))}
                placeholder="••••"
                className="admin-input"
              />
            </div>

            <div className="admin-form-group">
              <label>Confirm New PIN</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g,'').slice(0,4))}
                placeholder="••••"
                className="admin-input"
              />
            </div>

            {message && (
              <div className={`admin-msg ${message.type}`}>{message.text}</div>
            )}

            <button type="submit" className="admin-submit-btn">
              Update PIN
            </button>

            <p className="admin-hint">Default PIN is 1234. Use "Reset to default" on the login screen if locked out.</p>
          </form>
        )}

        {/* Role info tab */}
        {tab === 'info' && (
          <div className="admin-info">
            <div className="role-card admin-role">
              <div className="role-card-icon">🛡️</div>
              <div>
                <strong>Admin</strong>
                <p>Full access: view all tickets, edit/delete any ticket, run ETL pipeline, manage settings, change PIN.</p>
              </div>
            </div>
            <div className="role-card participant-role">
              <div className="role-card-icon">👤</div>
              <div>
                <strong>User</strong>
                <p>Can create and view own tickets. Cannot edit, delete, run ETL, or access admin settings.</p>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="admin-modal-footer">
          <button className="admin-logout-btn" onClick={handleLogout}>
            🚪 Sign out as Admin
          </button>
        </div>
      </div>
    </div>
  );
}
