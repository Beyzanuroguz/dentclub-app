import type { Permission } from '@dentclub/shared';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, type SessionUser } from './api';

interface Session {
  user: SessionUser | null;
  ready: boolean;
  login(email: string, password: string): Promise<void>;
  logout(): void;
  can(p: Permission): boolean;
}

const Ctx = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api.restore().then((u) => {
      setUser(u);
      setReady(true);
    });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setUser(await api.login(email, password));
  }, []);
  const logout = useCallback(() => {
    api.logout();
    setUser(null);
  }, []);
  const can = useCallback((p: Permission) => !!user?.permissions.includes(p), [user]);

  return <Ctx.Provider value={{ user, ready, login, logout, can }}>{children}</Ctx.Provider>;
}

export function useSession(): Session {
  const s = useContext(Ctx);
  if (!s) throw new Error('SessionProvider eksik');
  return s;
}

/** Basit hash yönlendirme: #pano, #takvim … */
export function useRoute(fallback: string): [string, (r: string) => void] {
  const read = () => location.hash.replace(/^#/, '') || fallback;
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const on = () => setRoute(read());
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  });
  return [route, (r) => (location.hash = r)];
}
