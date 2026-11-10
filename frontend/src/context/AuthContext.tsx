'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '@/lib/api';

export interface User {
  id?: string;
  email: string;
  full_name: string;
  role: 'USER' | 'SUPER_ADMIN';
  organization_type: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string, orgType?: string) => Promise<void>;
  logout: () => void;
  demoSwitch: (targetRole: 'USER' | 'SUPER_ADMIN') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Hydrate user on mount, or auto-login with demo account for judges
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('pactarena_token');
      if (savedToken) {
        setToken(savedToken);
        try {
          const res = await api.get('/api/auth/me');
          setUser(res.data);
        } catch (e) {
          // Token expired, auto-switch to demo account
          await autoDemoLogin();
        }
      } else {
        await autoDemoLogin();
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  const autoDemoLogin = async () => {
    try {
      const res = await api.post('/api/auth/demo-switch', { target_role: 'USER' });
      const data = res.data;
      localStorage.setItem('pactarena_token', data.access_token);
      setToken(data.access_token);
      setUser({
        email: data.email,
        full_name: data.full_name,
        role: data.role,
        organization_type: data.organization_type
      });
    } catch (err) {
      console.warn('Auto demo login failed:', err);
    }
  };

  const login = async (email: string, password: string) => {
    const res = await api.post('/api/auth/login', { email, password });
    const data = res.data;
    localStorage.setItem('pactarena_token', data.access_token);
    setToken(data.access_token);
    setUser({
      email: data.email,
      full_name: data.full_name,
      role: data.role,
      organization_type: data.organization_type
    });
  };

  const register = async (fullName: string, email: string, password: string, orgType = 'AGENCY') => {
    const res = await api.post('/api/auth/register', {
      full_name: fullName,
      email,
      password,
      organization_type: orgType
    });
    const data = res.data;
    localStorage.setItem('pactarena_token', data.access_token);
    setToken(data.access_token);
    setUser({
      email: data.email,
      full_name: data.full_name,
      role: data.role,
      organization_type: data.organization_type
    });
  };

  const demoSwitch = async (targetRole: 'USER' | 'SUPER_ADMIN') => {
    const res = await api.post('/api/auth/demo-switch', { target_role: targetRole });
    const data = res.data;
    localStorage.setItem('pactarena_token', data.access_token);
    setToken(data.access_token);
    setUser({
      email: data.email,
      full_name: data.full_name,
      role: data.role,
      organization_type: data.organization_type
    });
  };

  const logout = () => {
    localStorage.removeItem('pactarena_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, demoSwitch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

