import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { AuthSession, authService, ADMIN_EMAILS } from '../services/authService';
import { Profile } from '../types';
import { supabase, isSupabaseConfigured, realtimeBus } from '../lib/supabase';
import { loadOfflineDB } from '../lib/offlineStore';

interface AuthContextType {
  session: AuthSession | null;
  user: AuthSession['user'] | null;
  profile: Profile | null;
  loading: boolean;
  emailVerified: boolean;
  onboardingComplete: boolean;
  isAdmin: boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'none';
  signIn: (email: string, pass: string) => Promise<AuthSession>;
  signUp: (email: string, pass: string, name: string, college: string) => Promise<{ requiresVerification: boolean; email: string }>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateLocalProfile: (newProfile: Profile) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);

  // Track currently active user ID to avoid duplicate parallel fetches
  const currentUserIdRef = React.useRef<string | null>(null);

  const loadSessionForUser = useCallback(async (sbUser: any, forceRefresh = false) => {
    if (!sbUser?.id) return;

    // Skip if already loaded and not force-refreshing
    if (!forceRefresh && currentUserIdRef.current === sbUser.id && session?.profile?.id === sbUser.id) {
      return;
    }

    currentUserIdRef.current = sbUser.id;

    try {
      const profile = await authService.fetchOrCreateProfile(sbUser);
      const authSession: AuthSession = {
        user: {
          id: sbUser.id,
          email: sbUser.email!,
          email_confirmed_at: sbUser.email_confirmed_at,
        },
        profile,
      };
      setSession(authSession);
      authService.setSession(authSession);
    } catch (err) {
      console.error('Error loading session for user:', err);
    }
  }, [session?.profile?.id]);

  // Initialize DB and load session from Supabase
  useEffect(() => {
    let isMounted = true;
    let initialized = false;

    async function initAuth() {
      try {
        if (isSupabaseConfigured) {
          // 1. Check active Supabase session - Supabase is the single source of truth
          const { data: { session: sbSession } } = await supabase.auth.getSession();
          if (sbSession?.user) {
            await loadSessionForUser(sbSession.user);
          } else {
            // No active session in Supabase
            if (isMounted) {
              setSession(null);
              currentUserIdRef.current = null;
            }
            localStorage.removeItem('campus_connect_auth_session');
          }
        } else {
          // Supabase not configured: fallback to local session
          const cached = authService.getCurrentSession();
          if (cached && isMounted) {
            setSession(cached);
            currentUserIdRef.current = cached.user.id;
          }
        }
      } catch (err) {
        console.error('Failed to init auth:', err);
        if (isMounted) {
          setSession(null);
          currentUserIdRef.current = null;
        }
      } finally {
        if (isMounted) {
          initialized = true;
          setLoading(false);
        }
      }
    }

    initAuth();

    // 2. Listen to Supabase auth state changes (Google OAuth redirect, token refresh, sign-in, sign-out)
    let authSubscription: { unsubscribe: () => void } | null = null;
    if (isSupabaseConfigured) {
      const { data } = supabase.auth.onAuthStateChange(async (event, sbSession) => {
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          if (sbSession?.user) {
            // Only re-fetch if user ID changed or explicitly signed in
            const isDifferentUser = currentUserIdRef.current !== sbSession.user.id;
            await loadSessionForUser(sbSession.user, isDifferentUser || event === 'SIGNED_IN');
          }
        } else if (event === 'SIGNED_OUT') {
          if (isMounted) {
            setSession(null);
            currentUserIdRef.current = null;
          }
          localStorage.removeItem('campus_connect_auth_session');
        }
        if (isMounted) {
          setLoading(false);
        }
      });
      authSubscription = data.subscription;
    }

    // 3. Listen for realtime profile updates
    const handleRealtime = (event: MessageEvent) => {
      const data = event.data;
      if (data?.topic === 'profile_updated' && session && data.payload?.id === session.user.id) {
        setSession(prev => prev ? { ...prev, profile: data.payload } : null);
      }
    };

    if ('addEventListener' in realtimeBus) {
      realtimeBus.addEventListener('message', handleRealtime as EventListener);
    }

    return () => {
      isMounted = false;
      if (authSubscription) {
        authSubscription.unsubscribe();
      }
      if ('removeEventListener' in realtimeBus) {
        realtimeBus.removeEventListener('message', handleRealtime as EventListener);
      }
    };
  }, [loadSessionForUser]);

  // Subscribe to real-time profile table changes for this user with debounce
  useEffect(() => {
    if (!session?.user?.id || !isSupabaseConfigured) return;

    let debounceTimer: any = null;

    const channel = supabase
      .channel(`profile-sync-${session.user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${session.user.id}`,
        },
        () => {
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => {
            refreshProfile();
          }, 300);
        }
      )
      .subscribe();

    return () => {
      clearTimeout(debounceTimer);
      supabase.removeChannel(channel);
    };
  }, [session?.user?.id]);

  const refreshProfile = useCallback(async () => {
    if (!session?.user?.id) return;
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const fresh = db.profiles.find(p => p.id === session.user.id);
      if (fresh) {
        setSession(prev => {
          if (!prev) return null;
          const updated = { ...prev, profile: fresh };
          authService.setSession(updated);
          return updated;
        });
      }
      return;
    }
    try {
      const { data: updatedProfile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (updatedProfile && !error) {
        const [skillsRes, interestsRes] = await Promise.all([
          supabase.from('profile_skills').select('skills(name)').eq('profile_id', session.user.id),
          supabase.from('profile_interests').select('interests(name)').eq('profile_id', session.user.id),
        ]);

        updatedProfile.skills = skillsRes.data?.map((s: any) => s.skills?.name).filter(Boolean) || [];
        updatedProfile.interests = interestsRes.data?.map((i: any) => i.interests?.name).filter(Boolean) || [];

        setSession(prev => {
          if (!prev) return null;
          const updated = { ...prev, profile: updatedProfile as Profile };
          authService.setSession(updated);
          return updated;
        });
      }
    } catch (err) {
      console.error('Error refreshing profile:', err);
    }
  }, [session?.user?.id]);

  const updateLocalProfile = useCallback((newProfile: Profile) => {
    setSession(prev => {
      if (!prev) return null;
      const updated = { ...prev, profile: newProfile };
      authService.setSession(updated);
      return updated;
    });
  }, []);

  const signIn = useCallback(async (email: string, pass: string) => {
    const s = await authService.signIn(email, pass);
    currentUserIdRef.current = s.user.id;
    setSession(s);
    return s;
  }, []);

  const signUp = useCallback(async (email: string, pass: string, name: string, college: string) => {
    const res = await authService.signUp(email, pass, name, college);
    if (!isSupabaseConfigured && !res.requiresVerification) {
      const cached = authService.getCurrentSession();
      if (cached) {
        currentUserIdRef.current = cached.user.id;
        setSession(cached);
      }
    }
    return res;
  }, []);

  const signOut = useCallback(async () => {
    await authService.signOut();
    currentUserIdRef.current = null;
    setSession(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!session?.user?.id) return;
    await authService.deleteAccount(session.user.id);
    currentUserIdRef.current = null;
    setSession(null);
  }, [session?.user?.id]);

  // Derived authorization states
  const emailVerified = Boolean(session?.user?.email_confirmed_at);
  const userEmail = (session?.user?.email || session?.profile?.email || '').toLowerCase().trim();
  const isAdmin = Boolean(
    session?.profile?.role === 'admin' ||
    (userEmail && ADMIN_EMAILS.includes(userEmail))
  );
  const onboardingComplete = Boolean(session?.profile?.onboarding_completed || isAdmin);
  const verificationStatus: 'pending' | 'verified' | 'rejected' | 'none' =
    (session?.profile?.verification_status as any) || (isAdmin ? 'verified' : 'none');

  const contextValue = useMemo<AuthContextType>(() => ({
    session,
    user: session?.user || null,
    profile: session?.profile || null,
    loading,
    emailVerified,
    onboardingComplete,
    isAdmin,
    verificationStatus,
    signIn,
    signUp,
    signOut,
    deleteAccount,
    refreshProfile,
    updateLocalProfile,
  }), [
    session,
    loading,
    emailVerified,
    onboardingComplete,
    isAdmin,
    verificationStatus,
    signIn,
    signUp,
    signOut,
    deleteAccount,
    refreshProfile,
    updateLocalProfile,
  ]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
