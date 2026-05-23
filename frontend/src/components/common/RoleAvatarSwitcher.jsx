import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../context/AuthContext';
import PinModal from './PinModal';
import AdminSettings from './AdminSettings';
import './RoleAvatarSwitcher.css';

export default function RoleAvatarSwitcher() {
  const { isAdmin, switchToParticipant } = useAuth();
  const [open,         setOpen]         = useState(false);
  const [showPin,      setShowPin]      = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const wrapperRef = useRef(null);

  /* Close dropdown on outside click */
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleUserOption = () => {
    setOpen(false);
    switchToParticipant();
  };

  const handleAdminOption = () => {
    setOpen(false);
    if (isAdmin) {
      setShowSettings(true);
    } else {
      setShowPin(true);
    }
  };

  return (
    <>
      {/* ── Dropdown trigger + menu ── */}
      <div className="role-dropdown-wrapper" ref={wrapperRef}>
        <button
          className={`role-dropdown-trigger ${isAdmin ? 'is-admin' : 'is-user'}`}
          onClick={() => setOpen(o => !o)}
          aria-haspopup="true"
          aria-expanded={open}
        >
          <span className="role-trigger-icon">{isAdmin ? '🛡️' : '👤'}</span>
          <span className="role-trigger-label">{isAdmin ? 'Admin' : 'User'}</span>
          <span className={`role-trigger-arrow ${open ? 'open' : ''}`}>▾</span>
        </button>

        {open && (
          <div className="role-dropdown-menu" role="menu">
            <div className="role-dropdown-header">Switch Role</div>

            {/* User option */}
            <button
              className={`role-dropdown-item ${!isAdmin ? 'active' : ''}`}
              onClick={handleUserOption}
              role="menuitem"
            >
              <span className="role-item-icon">👤</span>
              <div className="role-item-text">
                <span className="role-item-name">User</span>
                <span className="role-item-desc">Standard access · view own tickets</span>
              </div>
              {!isAdmin && <span className="role-item-check">✓</span>}
            </button>

            {/* Admin option */}
            <button
              className={`role-dropdown-item admin-option ${isAdmin ? 'active' : ''}`}
              onClick={handleAdminOption}
              role="menuitem"
            >
              <span className="role-item-icon">🛡️</span>
              <div className="role-item-text">
                <span className="role-item-name">Admin</span>
                <span className="role-item-desc">
                  {isAdmin ? 'Open settings' : 'Requires PIN'}
                </span>
              </div>
              {isAdmin
                ? <span className="role-item-check">✓</span>
                : <span className="role-item-lock">🔒</span>
              }
            </button>
          </div>
        )}
      </div>

      {/* ── Portals: render at document.body to escape header stacking context ── */}
      {showPin && createPortal(
        <PinModal onClose={() => setShowPin(false)} />,
        document.body
      )}
      {showSettings && createPortal(
        <AdminSettings onClose={() => setShowSettings(false)} />,
        document.body
      )}
    </>
  );
}
