import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [business, setBusiness] = useState(null);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((data) => {
    if (data?.token) {
      setAuthToken(data.token);
    }
    setUser(data?.user || null);
    setBusiness(data?.business || null);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      applySession(res.data);
      return res.data;
    } catch {
      setAuthToken('');
      setUser(null);
      setBusiness(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, [applySession]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const login = useCallback(
    async (credentials) => {
      const res = await api.post('/auth/login', credentials);
      applySession(res.data);
      return res.data;
    },
    [applySession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.post('/auth/register', payload);
      applySession(res.data);
      return res.data;
    },
    [applySession]
  );

  const demoLogin = useCallback(async () => {
    const res = await api.post('/auth/demo');
    applySession(res.data);
    return res.data;
  }, [applySession]);

  const claimAdmin = useCallback(
    async (payload) => {
      const res = await api.post('/auth/claim-admin', payload);
      applySession(res.data);
      return res.data;
    },
    [applySession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAuthToken('');
      setUser(null);
      setBusiness(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        loading,
        setUser,
        setBusiness,
        login,
        register,
        demoLogin,
        claimAdmin,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
