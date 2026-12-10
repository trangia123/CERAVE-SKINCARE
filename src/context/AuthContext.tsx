import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAnalytics } from './AnalyticsContext';

export type AuthProviderType = 'email' | 'google' | 'facebook' | 'zalo';

export interface UserProfile {
  email: string;
  fullName: string;
  nickname: string;
  phone: string;
  address: string;
  avatarUrl: string;
  provider?: AuthProviderType;
}

interface StoredAccount extends UserProfile {
  password: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (data: {
    email: string;
    password: string;
    fullName: string;
    nickname: string;
  }) => Promise<{ error?: string }>;
  signInWithSocial: (data: {
    provider: Exclude<AuthProviderType, 'email'>;
    email: string;
    fullName: string;
    phone?: string;
  }) => Promise<void>;
  updateProfile: (patch: Partial<Omit<UserProfile, 'email'>>) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const ACCOUNTS_KEY = 'ceracare-accounts';
const SESSION_KEY = 'ceracare-session-email';

function readAccounts(): StoredAccount[] {
  try {
    const raw = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: StoredAccount[]) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function toPublicProfile(account: StoredAccount): UserProfile {
  const { password: _pw, ...profile } = account;
  return profile;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { syncCustomer } = useAnalytics();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const email = localStorage.getItem(SESSION_KEY);
    if (email) {
      const found = readAccounts().find((a) => a.email === email);
      if (found) {
        setUser(toPublicProfile(found));
      }
    }
    setLoading(false);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const accounts = readAccounts();
    const found = accounts.find((a) => a.email === normalized);
    if (!found || found.password !== password) {
      return { error: 'Email hoặc mật khẩu chưa đúng.' };
    }
    localStorage.setItem(SESSION_KEY, found.email);
    const profile = toPublicProfile(found);
    setUser(profile);
    void syncCustomer({
      name: profile.fullName,
      email: profile.email,
      phone: profile.phone,
      address: profile.address,
    });
    return {};
  }, [syncCustomer]);

  const signUp = useCallback(
    async ({
      email,
      password,
      fullName,
      nickname,
    }: {
      email: string;
      password: string;
      fullName: string;
      nickname: string;
    }) => {
      const normalized = email.trim().toLowerCase();
      if (password.length < 8) {
        return { error: 'Mật khẩu cần có ít nhất 8 ký tự.' };
      }
      const accounts = readAccounts();
      if (accounts.some((a) => a.email === normalized)) {
        return {
          error: 'Email này đã được đăng ký. Hãy chuyển sang đăng nhập.',
        };
      }
      const newAccount: StoredAccount = {
        email: normalized,
        password,
        fullName: fullName.trim(),
        nickname: nickname.trim(),
        phone: '',
        address: '',
        avatarUrl: '',
        provider: 'email',
      };
      writeAccounts([...accounts, newAccount]);
      localStorage.setItem(SESSION_KEY, normalized);
      const profile = toPublicProfile(newAccount);
      setUser(profile);
      void syncCustomer({
        name: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
      });
      return {};
    },
    [syncCustomer]
  );

  const signInWithSocial = useCallback(
    async ({
      provider,
      email,
      fullName,
      phone = '',
    }: {
      provider: Exclude<AuthProviderType, 'email'>;
      email: string;
      fullName: string;
      phone?: string;
    }) => {
      const normalized = email.trim().toLowerCase();
      const accounts = readAccounts();
      const existing = accounts.find((a) => a.email === normalized);

      if (existing) {
        const updated: StoredAccount = {
          ...existing,
          fullName: existing.fullName || fullName.trim(),
          phone: existing.phone || phone.trim(),
          provider,
        };
        writeAccounts(
          accounts.map((a) => (a.email === normalized ? updated : a))
        );
        localStorage.setItem(SESSION_KEY, updated.email);
        const profile = toPublicProfile(updated);
        setUser(profile);
        void syncCustomer({
          name: profile.fullName,
          email: profile.email,
          phone: profile.phone,
          address: profile.address,
        });
        return;
      }

      const firstWord = fullName.trim().split(/\s+/).slice(-1)[0] ?? '';
      const created: StoredAccount = {
        email: normalized,
        password: '',
        fullName: fullName.trim(),
        nickname: firstWord,
        phone: phone.trim(),
        address: '',
        avatarUrl: '',
        provider,
      };
      writeAccounts([...accounts, created]);
      localStorage.setItem(SESSION_KEY, created.email);
      const profile = toPublicProfile(created);
      setUser(profile);
      void syncCustomer({
        name: profile.fullName,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
      });
    },
    [syncCustomer]
  );

  const updateProfile = useCallback(
    (patch: Partial<Omit<UserProfile, 'email'>>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const updated: UserProfile = { ...prev, ...patch };
        const accounts = readAccounts();
        writeAccounts(
          accounts.map((acc) =>
            acc.email === prev.email ? { ...acc, ...updated } : acc
          )
        );
        void syncCustomer({
          name: updated.fullName,
          email: updated.email,
          phone: updated.phone,
          address: updated.address,
        });
        return updated;
      });
    },
    [syncCustomer]
  );

  const signOut = useCallback(async () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      signIn,
      signUp,
      signInWithSocial,
      updateProfile,
      signOut,
    }),
    [user, loading, signIn, signUp, signInWithSocial, updateProfile, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
