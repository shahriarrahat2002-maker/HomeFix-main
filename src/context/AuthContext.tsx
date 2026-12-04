import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { UserRole } from '../types/models';
import type { DemoAccount } from '../types/dashboard';
import { apiRequest, getAuthToken, setAuthToken } from '../services/apiClient';
import { directoryService } from '../services/directoryService';

export interface RegisterAccountPayload {
  role: 'customer' | 'technician' | 'shop';
  name: string;
  email: string;
  phone: string;
  password: string;
  areaId: string;
  specialty?: string;
  serviceId?: string;
  experienceYears?: string;
  shopName?: string;
  shopAddress?: string;
}

interface AuthContextValue {
  user: DemoAccount | null;
  authLoading: boolean;
  loginWithCredentials: (params: {
    identifier: string;
    password: string;
    role: 'customer' | 'technician' | 'shop';
  }) => Promise<DemoAccount>;
  registerAccount: (payload: RegisterAccountPayload) => Promise<DemoAccount>;
  loginAdmin: (params: { identifier: string; password: string }) => Promise<DemoAccount>;
  updateProfile: (
    patch: Partial<Pick<DemoAccount, 'name' | 'phone' | 'areaId' | 'photoUrl'>>,
  ) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<DemoAccount | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();
    if (!token) {
      setAuthLoading(false);
      return;
    }
    apiRequest<{ user: DemoAccount }>('/api/auth/me')
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        setAuthToken(null);
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const loginWithCredentials: AuthContextValue['loginWithCredentials'] = async ({
    identifier,
    password,
    role,
  }) => {
    const res = await apiRequest<{ token: string; user: DemoAccount }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password, role }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const registerAccount: AuthContextValue['registerAccount'] = async (payload) => {
    const res = await apiRequest<{ token: string; user: DemoAccount }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    setUser(res.user);
    await directoryService.refreshFromApi();
    return res.user;
  };

  const loginAdmin: AuthContextValue['loginAdmin'] = async ({ identifier, password }) => {
    const res = await apiRequest<{ token: string; user: DemoAccount }>('/api/auth/admin-login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const updateProfile: AuthContextValue['updateProfile'] = async (patch) => {
    const res = await apiRequest<{ user: DemoAccount }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setUser(res.user);
    if (res.user.role === 'technician' || res.user.role === 'shop') {
      await directoryService.refreshFromApi();
    }
  };

  const logout = async () => {
    setAuthToken(null);
    setUser(null);
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network issues on logout
    }
  };

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authLoading,
      loginWithCredentials,
      registerAccount,
      loginAdmin,
      updateProfile,
      logout,
    }),
    [user, authLoading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
