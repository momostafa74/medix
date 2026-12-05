import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config';
import {
  api,
  clearRefreshToken,
  getAccessToken,
  loadRefreshToken,
  refreshAccessToken,
  saveRefreshToken,
  setAccessToken,
  setOnSessionExpired,
} from '../api/client';

export type User = {
  id: string;
  fullName: string | null;
  phone: string | null;
  email: string | null;
  roles: string[];
  permissions: string[];
  patientId: string | null;
  doctorId: string | null;
  providers: { id: string; type: string; nameAr: string; verificationStatus: string; isActive: boolean }[];
  twoFactorEnabled: boolean;
  twoFactorSetupRequired: boolean;
  subscription: { blocked: boolean; endsAt: string | null; providerId: string | null; canPay: boolean } | null;
};

type AuthResult = { accessToken: string; refreshToken?: string; user: User };
type TwoFactorChallenge = { twoFactorRequired: true; challengeToken: string };

type AuthContextValue = {
  user: User | null;
  ready: boolean;
  socket: Socket | null;
  sessionExpired: boolean;
  login: (identifier: string, password: string) => Promise<User | TwoFactorChallenge>;
  verifyTwoFactor: (challengeToken: string, code: string) => Promise<User>;
  register: (payload: { phone: string; password: string; fullName?: string }) => Promise<User>;
  logout: () => Promise<void>;
  reload: () => Promise<User>;
  can: (perm: string) => boolean;
  hasRole: (...roles: string[]) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const qc = useQueryClient();

  const connectSocket = useCallback(() => {
    socketRef.current?.disconnect();
    const token = getAccessToken();
    if (!token) return;
    const s = io(SOCKET_URL, { auth: { token }, transports: ['websocket'], reconnectionAttempts: 5 });
    s.on('chat:message', () => qc.invalidateQueries({ queryKey: ['chat'] }));
    s.on('lab:order', () => qc.invalidateQueries({ queryKey: ['lab-orders'] }));
    s.on('radiology:order', () => qc.invalidateQueries({ queryKey: ['radiology-orders'] }));
    s.on('payment:update', () => qc.invalidateQueries({ queryKey: ['payments'] }));
    s.on('notification', () => qc.invalidateQueries({ queryKey: ['notifications'] }));
    socketRef.current = s;
    setSocket(s);
  }, [qc]);

  const clear = useCallback(async () => {
    setAccessToken(null);
    await clearRefreshToken().catch(() => {});
    setUser(null);
    socketRef.current?.disconnect();
    socketRef.current = null;
    setSocket(null);
    qc.clear();
  }, [qc]);

  const loadMe = useCallback(async () => {
    const { data } = await api.get<User>('/auth/me');
    setUser(data);
    return data;
  }, []);

  // Restore the session from the refresh token kept in the Keystore.
  useEffect(() => {
    setOnSessionExpired(() => {
      clear();
      setSessionExpired(true);
    });
    (async () => {
      try {
        if (await loadRefreshToken()) {
          await refreshAccessToken();
          await loadMe();
          connectSocket();
        }
      } catch {
        await clear();
      } finally {
        setReady(true);
      }
    })();
    return () => {
      socketRef.current?.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyAuth = useCallback(
    async (data: AuthResult) => {
      if (!data.refreshToken) throw new Error('الخادم لم يُرجع رمز الجلسة. تأكد من تحديث الـ backend.');
      setAccessToken(data.accessToken);
      await saveRefreshToken(data.refreshToken);
      setSessionExpired(false);
      setUser(data.user);
      connectSocket();
      return data.user;
    },
    [connectSocket],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      ready,
      socket,
      sessionExpired,
      login: async (identifier, password) => {
        const { data } = await api.post('/auth/login', { identifier, password });
        return data.twoFactorRequired ? (data as TwoFactorChallenge) : applyAuth(data);
      },
      verifyTwoFactor: async (challengeToken, code) => applyAuth((await api.post('/auth/2fa/verify', { challengeToken, code })).data),
      register: async (payload) => applyAuth((await api.post('/auth/register', payload)).data),
      logout: async () => {
        try {
          const refreshToken = await loadRefreshToken();
          await api.post('/auth/logout', { refreshToken });
        } catch {
          // Logging out locally is what matters; the server session expires on its own.
        } finally {
          await clear();
        }
      },
      reload: loadMe,
      can: (perm) => !!user?.permissions?.includes(perm),
      hasRole: (...roles) => !!user?.roles?.some((r) => roles.includes(r)),
    }),
    [user, ready, socket, sessionExpired, applyAuth, clear, loadMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
