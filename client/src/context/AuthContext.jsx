import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, householdApi, notificationApi, onUnauthorized, setCsrfToken } from '../services/api';
import { formatMoney } from '../utils/format';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

/** Holds the logged-in user, their household and the unread-notification count for the whole app. */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [household, setHousehold] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadHousehold = useCallback(async () => {
    const res = await householdApi.get();
    setHousehold(res.data);
    return res.data;
  }, []);

  const refreshUnread = useCallback(async () => {
    try {
      const res = await notificationApi.unreadCount();
      setUnreadCount(res.data.unreadCount);
    } catch { /* the badge is not critical */ }
  }, []);

  const clearSession = useCallback(() => {
    setUser(null); setHousehold(null); setUnreadCount(0);
  }, []);

  // On first load, ask the server whether a valid session cookie exists.
  useEffect(() => {
    onUnauthorized(clearSession);
    (async () => {
      try {
        const res = await authApi.me();
        setCsrfToken(res.data.csrfToken);
        setUser(res.data.user);
        const hh = await loadHousehold();
        if (hh) refreshUnread();
      } catch { /* not logged in */ }
      setLoading(false);
    })();
  }, [clearSession, loadHousehold, refreshUnread]);

  // Poll the unread badge every 30 seconds while logged in.
  useEffect(() => {
    if (!user || !household) return undefined;
    const timer = setInterval(refreshUnread, 30000);
    return () => clearInterval(timer);
  }, [user, household, refreshUnread]);

  const startSession = async (res) => {
    setCsrfToken(res.data.csrfToken);
    setUser(res.data.user);
    const hh = await loadHousehold();
    if (hh) refreshUnread();
    return hh;
  };

  const login = async (data) => startSession(await authApi.login(data));
  const register = async (data) => startSession(await authApi.register(data));
  const logout = async () => {
    try { await authApi.logout(); } finally { setCsrfToken(null); clearSession(); }
  };

  const currency = household?.currency || 'PKR';
  const value = useMemo(() => ({
    user, setUser, household, setHousehold, loading, currency,
    fmt: (amount) => formatMoney(amount, currency),
    unreadCount, refreshUnread, loadHousehold, login, register, logout,
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [user, household, loading, currency, unreadCount]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
