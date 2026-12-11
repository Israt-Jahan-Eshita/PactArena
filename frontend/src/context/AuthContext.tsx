'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { api, clearApiCache } from '@/lib/api';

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
  isDemoAccount: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string, orgType?: string) => Promise<void>;
  logout: () => void;
  demoSwitch: (targetRole: 'USER' | 'SUPER_ADMIN') => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Clean up display names (removes legacy demo prefixes)
const normalizeUserData = (data: any): User => {
  let name = data.full_name || '';
  if (name.toLowerCase().includes('lead judge') || name.toLowerCase().includes('judge')) {
    name = 'Super Admin';
  } else if (name.toLowerCase().includes('demo developer')) {
    name = 'Demo User';
  }

  return {
    id: data.id,
    email: data.email,
    full_name: name,
    role: data.role === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : 'USER',
    organization_type: data.organization_type || 'AGENCY',
  };
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('pactarena_token');
      const savedUserRaw = localStorage.getItem('pactarena_user');

      if (savedToken) {
        setToken(savedToken);

        // Instant 0ms hydration from cached user profile so pages render immediately without waiting on /api/auth/me
        if (savedUserRaw) {
          try {
            const parsed = JSON.parse(savedUserRaw);
            setUser(normalizeUserData(parsed));
            setLoading(false);
          } catch {
            // ignore corrupted cache
          }
        }

        // Verify JWT silently in background and refresh user details
        try {
          const res = await api.get('/api/auth/me');
          const norm = normalizeUserData(res.data);
          localStorage.setItem('pactarena_user', JSON.stringify(norm));
          setUser(norm);
        } catch {
          localStorage.removeItem('pactarena_token');
          localStorage.removeItem('pactarena_user');
          clearApiCache();
          setUser(null);
          setToken(null);
        }
      } else {
        setUser(null);
        setToken(null);
      }
      setLoading(false);
    };

    initAuth();

    const handleUnauthorized = () => {
      localStorage.removeItem('pactarena_token');
      localStorage.removeItem('pactarena_user');
      clearApiCache();
      setToken(null);
      setUser(null);
    };

    window.addEventListener('pactarena:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('pactarena:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email: string, password: string) => {
    localStorage.removeItem('pactarena_logged_out');
    clearApiCache();
    const res = await api.post('/api/auth/login', { email, password });
    const data = res.data;
    const norm = normalizeUserData(data);
    localStorage.setItem('pactarena_token', data.access_token);
    localStorage.setItem('pactarena_user', JSON.stringify(norm));
    setToken(data.access_token);
    setUser(norm);
  };

  const register = async (fullName: string, email: string, password: string, orgType = 'AGENCY') => {
    localStorage.removeItem('pactarena_logged_out');
    clearApiCache();
    const res = await api.post('/api/auth/register', {
      full_name: fullName,
      email,
      password,
      organization_type: orgType,
    });
    const data = res.data;
    const norm = normalizeUserData(data);
    localStorage.setItem('pactarena_token', data.access_token);
    localStorage.setItem('pactarena_user', JSON.stringify(norm));
    setToken(data.access_token);
    setUser(norm);
  };

  const demoSwitch = async (targetRole: 'USER' | 'SUPER_ADMIN') => {
    localStorage.removeItem('pactarena_logged_out');
    clearApiCache();
    const res = await api.post('/api/auth/demo-switch', { target_role: targetRole });
    const data = res.data;
    const norm = normalizeUserData(data);
    localStorage.setItem('pactarena_token', data.access_token);
    localStorage.setItem('pactarena_user', JSON.stringify(norm));
    setToken(data.access_token);
    setUser(norm);
  };

  const logout = () => {
    localStorage.setItem('pactarena_logged_out', 'true');
    localStorage.removeItem('pactarena_token');
    localStorage.removeItem('pactarena_user');
    clearApiCache();
    setToken(null);
    setUser(null);
  };

  const isDemoAccount =
    user?.email === 'demo@pactarena.ai' || user?.email === 'admin@pactarena.ai';

  return (
    <AuthContext.Provider
      value={{ user, token, loading, isDemoAccount, login, register, logout, demoSwitch }}
    >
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
