import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getUser, onAuthChange, signInWithGoogle, signOut } from '../services/auth';
import { migrarDadosLocais, setUser } from '../services/userData';

interface AuthState {
  user: User | null;
  loading: boolean;
  signIn: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  signIn: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const apply = (u: User | null) => {
      if (!mounted) return;
      setUserState(u);
      setUser(u?.id ?? null);
      setLoading(false);
      if (u) migrarDadosLocais(u.id).catch(() => {});
    };
    getUser().then(apply);
    const unsub = onAuthChange(apply);
    return () => { mounted = false; unsub(); };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn: signInWithGoogle, logout: signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
