import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, ApiError } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/auth/me')
      .then((response) => setUser(response.data.user))
      .catch((error) => {
        if (!(error instanceof ApiError) || error.status !== 401) {
          console.error(error);
        }
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (credentials) => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    setUser(response.data.user);
    return response.data.user;
  };

  const register = async (details) => {
    const response = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    });
    setUser(response.data.user);
    return response.data.user;
  };

  const logout = async () => {
    await apiRequest('/auth/logout', {
      method: 'POST',
    });
    setUser(null);
  };

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
