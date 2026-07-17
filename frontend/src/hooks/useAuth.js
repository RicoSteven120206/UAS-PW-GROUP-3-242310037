'use client';
import { useState, useEffect } from 'react';
import { getCurrentUser, isAuthenticated, logout as doLogout } from '../services/authService';

export function useAuth() {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setUser(getCurrentUser());
    setLoading(false);
  }, []);

  const logout = () => {
    doLogout();
    setUser(null);
    window.location.href = '/login';
  };

  return {
    user,
    loading,
    isAuthenticated: isAuthenticated(),
    isAdmin: user?.role === 'admin',
    logout,
  };
}
