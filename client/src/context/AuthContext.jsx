import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    const token = localStorage.getItem('js_access_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.data);
    } catch (_) {
      localStorage.removeItem('js_access_token');
      localStorage.removeItem('js_refresh_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('js_access_token', data.data.accessToken);
    localStorage.setItem('js_refresh_token', data.data.refreshToken);
    setUser(data.data.user);
    return data.data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('js_access_token', data.data.accessToken);
    localStorage.setItem('js_refresh_token', data.data.refreshToken);
    setUser(data.data.user);
    return data.data.user;
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem('js_refresh_token');
    try {
      await api.post('/auth/logout', { refreshToken });
    } catch (_) {}
    localStorage.removeItem('js_access_token');
    localStorage.removeItem('js_refresh_token');
    setUser(null);
  };

  const hasPermission = (code) => {
    if (!user) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return user.permissions?.includes(code);
  };

  const isStaff = user && user.role !== 'CUSTOMER';

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser: fetchMe, hasPermission, isStaff }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
