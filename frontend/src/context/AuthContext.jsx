import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  apiClient,
  getStoredAuthToken,
  setStoredAuthToken,
} from '../services/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredAuthToken());
  const [user, setUser] = useState(null);
  const [loginAnalytics, setLoginAnalytics] = useState(null);
  const [authStatus, setAuthStatus] = useState(() =>
    getStoredAuthToken() ? 'checking' : 'guest'
  ); // 'checking' | 'authenticated' | 'guest'
  const [serverOnline, setServerOnline] = useState(null); // null | true | false
  const [authError, setAuthError] = useState('');

  // Check backend reachability lightly on mount
  const checkServerHealth = useCallback(async () => {
    try {
      await apiClient.health();
      setServerOnline(true);
      return true;
    } catch {
      setServerOnline(false);
      return false;
    }
  }, []);

  const refreshLoginAnalytics = useCallback(async () => {
    if (!getStoredAuthToken()) return null;
    try {
      const data = await apiClient.getLoginAnalytics();
      setUser(data.user);
      setLoginAnalytics(data);
      setAuthStatus('authenticated');
      setServerOnline(true);
      return data;
    } catch (err) {
      if (err?.status === 401) {
        setStoredAuthToken('');
        setToken('');
        setUser(null);
        setLoginAnalytics(null);
        setAuthStatus('guest');
      } else if (err?.isNetworkError) {
        setServerOnline(false);
        // Keep token stored so user reconnects smoothly when backend returns
        setAuthStatus((prev) => (prev === 'checking' ? 'guest' : prev));
      }
      return null;
    }
  }, []);

  useEffect(() => {
    if (token) {
      refreshLoginAnalytics();
    } else {
      checkServerHealth();
    }
  }, [token, refreshLoginAnalytics, checkServerHealth]);

  const login = useCallback(async ({ email, password }) => {
    setAuthError('');
    const res = await apiClient.login({ email, password });
    setStoredAuthToken(res.token);
    setToken(res.token);
    setUser(res.user);
    setAuthStatus('authenticated');
    setServerOnline(true);
    // Load login analytics asynchronously right after signing in
    apiClient
      .getLoginAnalytics()
      .then((data) => {
        setLoginAnalytics(data);
        setUser(data.user);
      })
      .catch(() => {});
    return res;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    setAuthError('');
    const res = await apiClient.register({ name, email, password });
    setStoredAuthToken(res.token);
    setToken(res.token);
    setUser(res.user);
    setAuthStatus('authenticated');
    setServerOnline(true);
    apiClient
      .getLoginAnalytics()
      .then((data) => {
        setLoginAnalytics(data);
        setUser(data.user);
      })
      .catch(() => {});
    return res;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredAuthToken()) {
        await apiClient.logout();
      }
    } catch {
      // Clear local session even if server is temporarily offline
    } finally {
      setStoredAuthToken('');
      setToken('');
      setUser(null);
      setLoginAnalytics(null);
      setAuthStatus('guest');
      setAuthError('');
    }
  }, []);

  const logoutOtherDevices = useCallback(async () => {
    await apiClient.logoutOthers();
    await refreshLoginAnalytics();
  }, [refreshLoginAnalytics]);

  const updateProfile = useCallback(async ({ name }) => {
    const updatedUser = await apiClient.updateProfile({ name });
    setUser(updatedUser);
    setLoginAnalytics((prev) => (prev ? { ...prev, user: updatedUser } : prev));
    return updatedUser;
  }, []);

  const changePassword = useCallback(async ({ currentPassword, newPassword }) => {
    await apiClient.changePassword({ currentPassword, newPassword });
    await refreshLoginAnalytics();
  }, [refreshLoginAnalytics]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: authStatus === 'authenticated' && Boolean(user),
      authStatus,
      loginAnalytics,
      serverOnline,
      authError,
      setAuthError,
      checkServerHealth,
      refreshLoginAnalytics,
      login,
      register,
      logout,
      logoutOtherDevices,
      updateProfile,
      changePassword,
    }),
    [
      token,
      user,
      authStatus,
      loginAnalytics,
      serverOnline,
      authError,
      checkServerHealth,
      refreshLoginAnalytics,
      login,
      register,
      logout,
      logoutOtherDevices,
      updateProfile,
      changePassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
