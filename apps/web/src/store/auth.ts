import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, setAccessToken, configureApi } from '@/lib/api';
import { clearSessionData } from './session';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  hue: number;
  /** True while the user is still on the one-time password they were handed. */
  mustChangePassword?: boolean;
}

type Status = 'loading' | 'authed' | 'guest';

interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  status: Status;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<string | null>;
  init: () => Promise<void>;
  /** Drop local auth state without calling the API (the server already revoked us). */
  forgetSession: () => void;
}

/**
 * The single in-flight refresh, shared by every caller.
 *
 * Refresh tokens ROTATE: the server deletes the old one the moment it is used.
 * A page like Overview fires several queries at once, so when the access token
 * expires each 401 would call refresh() with the same (now consumed) token —
 * the first succeeds, the rest get 401 back, return null, and sign the user
 * out. Everyone awaits this one promise instead; it is cleared in `finally`
 * so the next genuine expiry starts a fresh attempt.
 */
let refreshPromise: Promise<string | null> | null = null;

export const useAuth = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      status: 'loading',

      login: async (email, password) => {
        const r = await api<LoginResponse>('/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        // A previous user may still be cached in this tab — never let their
        // data flash into the new session.
        clearSessionData();
        setAccessToken(r.accessToken);
        set({
          accessToken: r.accessToken,
          refreshToken: r.refreshToken,
          user: r.user,
          status: 'authed',
        });
      },

      logout: async () => {
        const rt = get().refreshToken;
        if (rt) {
          await api('/auth/logout', { method: 'POST', body: { refreshToken: rt } }).catch(() => undefined);
        }
        get().forgetSession();
      },

      forgetSession: () => {
        setAccessToken(null);
        set({ accessToken: null, refreshToken: null, user: null, status: 'guest' });
        clearSessionData();
      },

      refresh: async () => {
        if (refreshPromise) return refreshPromise;
        const rt = get().refreshToken;
        if (!rt) return null;
        refreshPromise = (async () => {
          try {
            const r = await api<{ accessToken: string; refreshToken: string }>('/auth/refresh', {
              method: 'POST',
              body: { refreshToken: rt },
            });
            set({ accessToken: r.accessToken, refreshToken: r.refreshToken });
            return r.accessToken;
          } catch {
            return null;
          }
        })();
        try {
          return await refreshPromise;
        } finally {
          refreshPromise = null;
        }
      },

      init: async () => {
        const token = get().accessToken;
        if (!token) {
          set({ status: 'guest' });
          return;
        }
        setAccessToken(token);
        try {
          // A 401 here is retried with a refreshed token by the API client, so
          // an expired access token no longer costs the user their session.
          const me = await api<AuthUser>('/auth/me');
          set({ user: me, status: 'authed' });
        } catch {
          get().forgetSession();
        }
      },
    }),
    {
      name: 'bs.auth',
      partialize: (s) => ({ accessToken: s.accessToken, refreshToken: s.refreshToken }),
    },
  ),
);

// Wire the API client's refresh + auth-fail handlers to the store.
configureApi({
  refreshFn: () => useAuth.getState().refresh(),
  onAuthFail: () => {
    void useAuth.getState().logout();
  },
});
