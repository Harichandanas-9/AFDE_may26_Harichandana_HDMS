import { createContext, useContext, useState, useCallback, useEffect } from 'react';

const AuthContext = createContext(null);

const PIN_KEY       = 'hdms_admin_pin';
const DEFAULT_PIN   = '1234';
const MAX_ATTEMPTS  = 3;
const LOCKOUT_MS    = 30_000; // 30 seconds

export function AuthProvider({ children }) {
  const [role, setRole]             = useState('participant'); // 'participant' | 'admin'
  const [attempts, setAttempts]     = useState(0);
  const [lockedUntil, setLockedUntil] = useState(null);

  // Persist lockout across refresh
  useEffect(() => {
    const stored = localStorage.getItem('hdms_lockout_until');
    if (stored) {
      const t = Number(stored);
      if (t > Date.now()) setLockedUntil(t);
      else localStorage.removeItem('hdms_lockout_until');
    }
  }, []);

  const getPin = useCallback(() => {
    return localStorage.getItem(PIN_KEY) || DEFAULT_PIN;
  }, []);

  const isLocked = lockedUntil && lockedUntil > Date.now();
  const lockoutSecondsLeft = isLocked ? Math.ceil((lockedUntil - Date.now()) / 1000) : 0;

  // Returns: 'success' | 'wrong' | 'locked'
  const verifyPin = useCallback((input) => {
    if (isLocked) return 'locked';

    if (input === getPin()) {
      setAttempts(0);
      setLockedUntil(null);
      localStorage.removeItem('hdms_lockout_until');
      setRole('admin');
      return 'success';
    }

    const next = attempts + 1;
    setAttempts(next);

    if (next >= MAX_ATTEMPTS) {
      const until = Date.now() + LOCKOUT_MS;
      setLockedUntil(until);
      localStorage.setItem('hdms_lockout_until', String(until));
      setAttempts(0);
      return 'locked';
    }

    return 'wrong';
  }, [attempts, isLocked, getPin]);

  const switchToParticipant = useCallback(() => {
    setRole('participant');
  }, []);

  // Returns: 'success' | 'wrong_current' — only admins can call this
  const changePin = useCallback((currentPin, newPin) => {
    if (role !== 'admin') return 'unauthorized';
    if (currentPin !== getPin()) return 'wrong_current';
    localStorage.setItem(PIN_KEY, newPin);
    return 'success';
  }, [role, getPin]);

  const resetPinToDefault = useCallback(() => {
    localStorage.setItem(PIN_KEY, DEFAULT_PIN);
    setAttempts(0);
    setLockedUntil(null);
    localStorage.removeItem('hdms_lockout_until');
  }, []);

  return (
    <AuthContext.Provider value={{
      role,
      isAdmin: role === 'admin',
      verifyPin,
      switchToParticipant,
      changePin,
      resetPinToDefault,
      isLocked,
      lockoutSecondsLeft,
      attemptsLeft: MAX_ATTEMPTS - attempts,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
