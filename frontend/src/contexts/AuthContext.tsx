import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase/client';

export type TeamRole = 'admin' | 'member';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  upi_id: string | null;
  theme_mode: 'light' | 'dark' | 'system';
  effects_level: 'full' | 'lite' | 'off';
  onboarding_completed: boolean;
}

export interface ActiveMembership {
  team_id: string;
  role: TeamRole;
  status: 'active' | 'inactive';
  team_name: string;
  currency: string;
  timezone: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  membership: ActiveMembership | null;
  isAdmin: boolean;
  loading: boolean;
  configured: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [membership, setMembership] = useState<ActiveMembership | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  const loadUserContext = useCallback(async (uid: string) => {
    if (!supabase) return;
    const [{ data: prof }, { data: memberRows }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase
        .from('team_members')
        .select('team_id, role, status, teams(name, currency, timezone)')
        .eq('user_id', uid)
        .eq('status', 'active')
        .limit(1),
    ]);

    if (prof) {
      setProfile(prof as UserProfile);
    }

    const first = memberRows?.[0] as
      | {
          team_id: string;
          role: TeamRole;
          status: 'active' | 'inactive';
          teams: { name: string; currency: string; timezone: string } | null;
        }
      | undefined;

    if (first) {
      setMembership({
        team_id: first.team_id,
        role: first.role,
        status: first.status,
        team_name: first.teams?.name ?? 'Team',
        currency: first.teams?.currency ?? 'INR',
        timezone: first.teams?.timezone ?? 'Asia/Kolkata',
      });
    } else {
      setMembership(null);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        loadUserContext(data.session.user.id).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        loadUserContext(nextSession.user.id);
      } else {
        setProfile(null);
        setMembership(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadUserContext]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setMembership(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (session?.user) {
      await loadUserContext(session.user.id);
    }
  }, [session, loadUserContext]);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        membership,
        isAdmin: membership?.role === 'admin',
        loading,
        configured: isSupabaseConfigured,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
