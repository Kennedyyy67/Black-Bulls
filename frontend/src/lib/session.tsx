import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "./api";
import { BRGY_KEY, CHAT_KEY } from "./storageKeys";
import type { ChecklistItem, User } from "./types";

interface SessionValue {
  user: User | null;
  ready: boolean;
  checklist: ChecklistItem[];
  login: (email: string, password: string) => Promise<User>;
  signup: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshChecklist: () => Promise<void>;
  setChecklist: (items: ChecklistItem[]) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);

  const refreshChecklist = useCallback(async () => {
    try {
      const { items } = await api.checklist();
      setChecklist(items);
    } catch {
      setChecklist([]);
    }
  }, []);

  useEffect(() => {
    api
      .me()
      .then(({ user }) => {
        setUser(user);
        if (user) return refreshChecklist();
      })
      .catch(() => setUser(null))
      .finally(() => setReady(true));
  }, [refreshChecklist]);

  const value = useMemo<SessionValue>(
    () => ({
      user,
      ready,
      checklist,
      setChecklist,
      refreshChecklist,
      login: async (email, password) => {
        const { user } = await api.login(email, password);
        setUser(user);
        await refreshChecklist();
        return user;
      },
      signup: async (email, password) => {
        const { user } = await api.signup(email, password);
        setUser(user);
        setChecklist([]);
        return user;
      },
      // throws when the server can't be reached: only the server can remove the sign-in cookie, so the caller says so
      logout: async () => {
        await api.logout();
        try {
          sessionStorage.removeItem(CHAT_KEY);
          localStorage.removeItem(BRGY_KEY);
        } catch {
          /* storage blocked: nothing was saved there either */
        }
        setUser(null);
        setChecklist([]);
      },
    }),
    [user, ready, checklist, refreshChecklist],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const v = useContext(SessionContext);
  if (!v) throw new Error("useSession must be used inside <SessionProvider>");
  return v;
}
