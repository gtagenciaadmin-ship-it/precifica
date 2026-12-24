'use client';

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { aguardarEnvio } from '@/lib/dados';

const ADMIN_EMAIL = 'gtagenciaadmin@gmail.com';

export type AuthProfile = {
  id: string;
  full_name: string;
  email: string;
  role: string;
  is_active: boolean;
  last_seen_at: string | null;
};

type AuthContextValue = {
  user: User | null;
  profile: AuthProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = useMemo(() => createClient(), []);

  const refreshProfile = async () => {
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    setUser(currentUser);
    if (!currentUser) {
      setProfile(null);
      return;
    }

    const { data } = await supabase.from('profiles').select('id, full_name, email, role, is_active, last_seen_at').eq('id', currentUser.id).maybeSingle();
    if (data) {
      setProfile(data as AuthProfile);
    } else if (currentUser.email?.toLowerCase() === ADMIN_EMAIL) {
      setProfile({ id: currentUser.id, full_name: 'Gustavo Silva', email: ADMIN_EMAIL, role: 'super_admin', is_active: true, last_seen_at: null });
    } else {
      setProfile(null);
    }
  };

  useEffect(() => {
    refreshProfile().finally(() => setLoading(false));
    const { data: listener } = supabase.auth.onAuthStateChange(() => {
      refreshProfile();
    });
    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  const value = useMemo(() => ({
    user,
    profile,
    loading,
    refreshProfile,
    signOut: async () => {
      if (!(await aguardarEnvio()) && !confirm('Há alterações que ainda não foram salvas. Sair mesmo assim e perdê-las?')) return;
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
    },
  }), [loading, profile, supabase, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}
