import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { getAuthToken, setAuthToken } from '../services/apiClient';

const AuthContext = createContext(null);

function extractUser(payload) {
  if (!payload) return null;
  if (payload.user) return payload.user;
  if (payload.data?.user) return payload.data.user;
  if (payload.data && (payload.data.email || payload.data.id || payload.data._id)) {
    return payload.data;
  }
  if (payload.email || payload.id || payload._id) return payload;
  return null;
}

function extractToken(payload) {
  return (
    payload?.token ||
    payload?.data?.token ||
    payload?.accessToken ||
    ''
  );
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getAuthToken());
  const [loading, setLoading] = useState(true);

  const restoreSession = useCallback(async () => {
    const existingToken = getAuthToken();
    if (!existingToken) {
      setUser(null);
      setToken('');
      setLoading(false);
      return;
    }

    setToken(existingToken);
    try {
      const res = await authService.getMe();
      const restoredUser = extractUser(res);
      if (restoredUser) {
        setUser(restoredUser);
      } else {
        setUser({ name: 'Solar Owner' });
      }
    } catch (err) {
      if (err?.status === 401) {
        setAuthToken('');
        setUser(null);
        setToken('');
      } else {
        setUser((prev) => prev || { name: 'Solar Owner' });
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = async (credentials) => {
    const res = await authService.login(credentials);
    const nextToken = extractToken(res);
    const nextUser = extractUser(res);

    if (nextToken) {
      setAuthToken(nextToken);
      setToken(nextToken);
    }
    setUser(nextUser);
    return { ...res, token: nextToken, user: nextUser };
  };

  const register = async (payload) => {
    const res = await authService.register(payload);
    const nextToken = extractToken(res);
    const nextUser = extractUser(res);

    if (nextToken) {
      setAuthToken(nextToken);
      setToken(nextToken);
    }
    setUser(nextUser);
    return { ...res, token: nextToken, user: nextUser };
  };

  const logout = () => {
    setAuthToken('');
    setToken('');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token || user),
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}