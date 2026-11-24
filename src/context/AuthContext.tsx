'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '../lib/types';
import api from '../lib/api';

const ALLOWED_ADMIN_ROLES = ['admin', 'super_admin', 'moderator'];

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = localStorage.getItem('civarimda_admin_token');
        if (!token) {
          setUser(null);
          return;
        }

        // Oturumu yerel önbelleğe güvenerek değil, sunucudan teyit ederek başlat
        const freshUser = await api.getMe();
        if (!ALLOWED_ADMIN_ROLES.includes(freshUser.role)) {
          api.removeToken();
          setUser(null);
          return;
        }

        setUser(freshUser);
        localStorage.setItem('civarimda_admin_user', JSON.stringify(freshUser));
      } catch {
        api.removeToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = useCallback(async (email: string, pass: string) => {
    const res = await api.login(email, pass);
    if (!ALLOWED_ADMIN_ROLES.includes(res.user.role)) {
      api.removeToken();
      throw new Error('Erişim reddedildi: Bu panele sadece yöneticiler giriş yapabilir.');
    }
    setUser(res.user);
    router.push('/');
  }, [router]);

  const logout = useCallback(() => {
    api.removeToken();
    setUser(null);
    router.push('/login');
  }, [router]);

  const value = useMemo<AuthContextType>(() => ({
    user,
    loading,
    login,
    logout,
    isAuthenticated: !!user,
    isAdmin: ['admin', 'super_admin'].includes(user?.role || ''),
  }), [user, loading, login, logout]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
