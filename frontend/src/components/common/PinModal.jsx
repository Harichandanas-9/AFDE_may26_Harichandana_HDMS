import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import './PinModal.css';

const DIGITS = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

export default function PinModal({ onClose }) {
  const { verifyPin, isLocked, lockoutSecondsLeft, attemptsLeft, resetPinToDefault } = useAuth();
  const [pin, setPin]         = useState('');
  const [shake, setShake]     = useState(false);
  const [error, setError]     = useState('');
  const [timer, setTimer]     = useState(lockoutSecondsLeft);
  const [success, setSuccess] = useState(false);

  // Countdown timer when locked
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
          setTimeout(onClose, 600);
        } else if (result === 'locked') {
          setPin('');
          setError('Too many attempts. Locked for 30 seconds.');
          setTimer(30);
        } else {
          setShake(true);
          setPin('');
          setError(`Incorrect PIN. ${attemptsLeft - 1} attempt${attemptsLeft - 1 !== 1 ? 's' : ''} left.`);
          setTimeout(() => setShake(false), 600);
        }
      }, 120);
    }
  }, [pin, isLocked, verifyPin, attemptsLeft, onClose]);

  const handleBackspace = useCallback(() => {
    setPin(p => p.slice(0, -1));
    setError('');
  }, []);

  const handleKey = useCallback((e) => {
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === 'Backspace') { handleBackspace(); return; }
    if (/^[0-9]$/.test(e.key)) handleDigit(e.key);
  }, [handleDigit, handleBackspace, onClose]);

  useEffect(() => {
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleKey]);

  return (
    <div className="pin-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className={`pin-modal ${shake ? 'pin-shake' : ''} ${success ? 'pin-success' : ''}`}>

        <div className="pin-header">
          <div className="pin-icon">🛡️</div>
          <h2>Admin Access</h2>
          <p>Enter your 4-digit PIN to continue</p>
        </div>

        {/* Dots */}
        <div className="pin-dots">
          {[0,1,2,3].map(i => (
            <div key={i} className={`pin-dot ${i < pin.length ? 'filled' : ''} ${success ? 'success' : ''}`} />
          ))}
        </div>

        {/* Error / locked message */}
        {isLocked && timer > 0 ? (
          <div className="pin-error locked">
            🔒 Locked — try again in {timer}s
          </div>
        ) : error ? (
          <div className="pin-error">{error}</div>
        ) : null}

        {/* Numpad */}
        <div className={`pin-numpad ${isLocked ? 'numpad-disabled' : ''}`}>
          {DIGITS.map((d, i) => {
            if (d === '') return <div key={i} />;
            if (d === '⌫') return (
              <button key={i} className="pin-key pin-backspace" onClick={handleBackspace} disabled={isLocked}>
                {d}
              </button>
            );
            return (
              <button key={i} className="pin-key" onClick={() => handleDigit(d)} disabled={isLocked}>
                {d}
              </button>
            );
          })}
        </div>

        <div className="pin-footer">
          <button className="pin-cancel" onClick={onClose}>Cancel</button>
          <button className="pin-reset" onClick={resetPinToDefault}>
            Reset to default
          </button>
        </div>
      </div>
    </div>
  );
}
