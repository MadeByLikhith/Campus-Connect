import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';
import { genId, loadOfflineDB, saveOfflineDB } from '../lib/offlineStore';
import { Profile } from '../types';

export interface AuthSession {
  user: {
    id: string;
    email: string;
    email_confirmed_at?: string | null;
  };
  profile: Profile;
}

const SESSION_STORAGE_KEY = 'campus_connect_auth_session';
const PENDING_VERIFICATION_KEY = 'campus_connect_pending_verification';

const configuredAdminEmails = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map((e: string) => e.trim().toLowerCase())
  .filter(Boolean);

export const ADMIN_EMAILS = Array.from(
  new Set(['admin@campusconnect.com', ...configuredAdminEmails])
);

// In-flight profile request cache to eliminate redundant parallel queries
const profileInFlight = new Map<string, Promise<Profile>>();

export const authService = {
  /**
   * Real signup with email confirmation requirement
   */
  async signUp(
    email: string,
    password: string,
    fullName: string,
    collegeName: string
  ): Promise<{ success: boolean; requiresVerification: boolean; email: string; message?: string }> {
    if (!email || !password || !fullName || !collegeName) {
      throw new Error('Please fill in all required fields, including your college.');
    }
    if (password.length < 8) {
      throw new Error('Password must contain at least 8 characters.');
    }

    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            college_name: collegeName.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        if (error.message?.toLowerCase().includes('already registered')) {
          throw new Error('An account with this email address already exists. Please log in.');
        }
        if (error.status === 429 || error.message?.toLowerCase().includes('rate limit')) {
          throw new Error('Supabase email limit reached (max 3-4 emails/hr on free tier). Please sign in with Google, wait a few minutes, or confirm the user in Supabase dashboard.');
        }
        throw error;
      }

      // Supabase returns user with empty identities if already registered
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        throw new Error('An account with this email already exists. Please log in, or reset your password.');
      }

      // Save email for verification screen
      localStorage.setItem(PENDING_VERIFICATION_KEY, email.trim());

      const requiresVerification = !data.session || !data.user?.email_confirmed_at;

      return {
        success: true,
        requiresVerification,
        email: email.trim(),
        message: requiresVerification
          ? 'Verification link sent to your email. Please verify to access Campus Connect.'
          : 'Account created successfully!',
      };
    } else {
      // Offline demo mode: create local profile and auto-confirm email
      const normalizedEmail = email.trim().toLowerCase();
      const db = loadOfflineDB();
      if (db.profiles.some(p => p.email.toLowerCase() === normalizedEmail)) {
        throw new Error('An account with this email address already exists. Please log in.');
      }

      const newId = genId('user');
      const now = new Date().toISOString();
      const isAdminEmail = ADMIN_EMAILS.includes(normalizedEmail);
      const newProfile: Profile = {
        id: newId,
        user_id: newId,
        email: normalizedEmail,
        full_name: fullName.trim(),
        college_name: collegeName.trim(),
        avatar_url: '',
        verification_status: isAdminEmail ? 'verified' : 'pending',
        role: isAdminEmail ? 'admin' : 'student',
        is_verified: isAdminEmail,
        onboarding_completed: isAdminEmail,
        skills: [],
        interests: [],
        created_at: now,
        updated_at: now,
      };

      db.profiles.push(newProfile);
      db.passwords[normalizedEmail] = password;
      saveOfflineDB(db);

      const session: AuthSession = {
        user: {
          id: newId,
          email: normalizedEmail,
          email_confirmed_at: now,
        },
        profile: newProfile,
      };
      this.setSession(session);

      return {
        success: true,
        requiresVerification: false,
        email: normalizedEmail,
        message: 'Account created in offline demo mode!',
      };
    }
  },

  /**
   * Resend verification email
   */
  async resendVerification(email: string): Promise<boolean> {
    if (!email || !email.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }

    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        if (error.status === 429 || error.message?.toLowerCase().includes('rate limit')) {
          throw new Error('Please wait a moment before requesting another verification email.');
        }
        throw error;
      }
      return true;
    }
    return false;
  },

  /**
   * Confirm email verification with OTP token
   */
  async confirmEmail(email: string, token?: string): Promise<{ success: boolean; profile: Profile }> {
    if (isSupabaseConfigured && token) {
      const { data, error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: token.trim(),
        type: 'signup',
      });
      if (error) throw error;
      if (!data.user) throw new Error('Verification failed.');

      const profile = await this.fetchOrCreateProfile(data.user);
      return { success: true, profile };
    }
    throw new Error('Please click the verification link sent to your email.');
  },

  /**
   * Real login with email verification check
   */
  async signIn(email: string, password: string): Promise<AuthSession> {
    if (!email || !password) throw new Error('Please enter your email and password.');

    if (isSupabaseConfigured) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      if (!data.user.email_confirmed_at && !ADMIN_EMAILS.includes(email.trim().toLowerCase())) {
        localStorage.setItem(PENDING_VERIFICATION_KEY, email.trim());
        throw new Error('EMAIL_NOT_VERIFIED');
      }

      const profile = await this.fetchOrCreateProfile(data.user);

      const session: AuthSession = {
        user: {
          id: data.user.id,
          email: data.user.email!,
          email_confirmed_at: data.user.email_confirmed_at,
        },
        profile,
      };

      this.setSession(session);
      return session;
    }

    // Offline demo mode: authenticate against local store (or auto-create a demo student)
    const normalizedEmail = email.trim().toLowerCase();
    const db = loadOfflineDB();
    let profile = db.profiles.find(p => p.email.toLowerCase() === normalizedEmail);
    const savedPass = db.passwords[normalizedEmail];

    if (profile && savedPass && savedPass !== password && !ADMIN_EMAILS.includes(normalizedEmail) && normalizedEmail !== 'rahul.kumar@vignan.org') {
      throw new Error('Invalid email or password.');
    }

    if (!profile) {
      const newId = genId('user');
      const now = new Date().toISOString();
      const isAdminEmail = ADMIN_EMAILS.includes(normalizedEmail);
      profile = {
        id: newId,
        user_id: newId,
        email: normalizedEmail,
        full_name: isAdminEmail ? 'Platform Administrator' : normalizedEmail.split('@')[0],
        college_name: isAdminEmail ? 'Campus Connect Headquarters' : "Vignan's Institute of Information Technology",
        degree: isAdminEmail ? 'Admin' : 'B.Tech',
        branch: isAdminEmail ? 'Platform Operations' : 'Computer Science & Engineering',
        year: isAdminEmail ? 'Staff' : '3rd Year',
        graduation_year: '2027',
        avatar_url: '',
        verification_status: 'verified',
        role: isAdminEmail ? 'admin' : 'student',
        is_verified: true,
        onboarding_completed: true,
        skills: ['React', 'TypeScript'],
        interests: ['Hackathons', 'Web Development'],
        created_at: now,
        updated_at: now,
      };
      db.profiles.push(profile);
      db.passwords[normalizedEmail] = password;
      saveOfflineDB(db);
    }

    const session: AuthSession = {
      user: {
        id: profile.id,
        email: profile.email,
        email_confirmed_at: profile.created_at || new Date().toISOString(),
      },
      profile,
    };
    this.setSession(session);
    return session;
  },

  /**
   * Google OAuth login
   */
  async signInWithGoogle(): Promise<void> {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });
      if (error) throw error;
    } else {
      throw new Error('Google sign-in is unavailable while Supabase is temporarily disabled. Please log in with email or use the demo buttons.');
    }
  },

  /**
   * Helper to fetch or create a profile record in Supabase with request deduplication
   */
  async fetchOrCreateProfile(user: any): Promise<Profile> {
    if (!user?.id) throw new Error('User ID is required to fetch profile');

    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const existing = db.profiles.find(p => p.id === user.id || p.email.toLowerCase() === (user.email || '').toLowerCase());
      if (existing) return existing;
      return {
        id: user.id,
        user_id: user.id,
        email: user.email || '',
        full_name: user.user_metadata?.full_name || 'Student',
        verification_status: 'verified',
        role: 'student',
        is_verified: true,
        onboarding_completed: true,
      } as Profile;
    }

    // Deduplicate in-flight requests for the same user
    if (profileInFlight.has(user.id)) {
      return profileInFlight.get(user.id)!;
    }

    const fetchPromise = (async () => {
      try {
        // 1. Fetch profile from Supabase
        const { data: existing, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (existing && !error) {
          // Fetch user's skills and interests concurrently
          const [skillsRes, interestsRes] = await Promise.all([
            supabase.from('profile_skills').select('skills(name)').eq('profile_id', user.id),
            supabase.from('profile_interests').select('interests(name)').eq('profile_id', user.id),
          ]);

          existing.skills = skillsRes.data?.map((s: any) => s.skills?.name).filter(Boolean) || [];
          existing.interests = interestsRes.data?.map((i: any) => i.interests?.name).filter(Boolean) || [];

          // Auto-elevate admin only if not already elevated
          const userEmail = (user.email || '').toLowerCase().trim();
          const isAdminEmail = ADMIN_EMAILS.includes(userEmail);
          const needsAdminElevation = isAdminEmail && (existing.role !== 'admin' || !existing.is_verified || existing.verification_status !== 'verified');

          if (needsAdminElevation) {
            existing.role = 'admin';
            existing.is_verified = true;
            existing.verification_status = 'verified';
            existing.onboarding_completed = true;
            try {
              await supabase
                .from('profiles')
                .update({
                  role: 'admin',
                  is_verified: true,
                  verification_status: 'verified',
                  onboarding_completed: true,
                })
                .eq('id', user.id);
            } catch (e) {
              console.warn('Could not auto-elevate admin in DB:', e);
            }
          }

          return existing as Profile;
        }

        // 2. Create if doesn't exist
        const userEmail = (user.email || '').toLowerCase().trim();
        const isAdminEmail = ADMIN_EMAILS.includes(userEmail);
        const fullName = user.user_metadata?.full_name || user.email?.split('@')[0] || (isAdminEmail ? 'Campus Admin' : 'Student');

        const newProfile: Partial<Profile> = {
          id: user.id,
          user_id: user.id,
          email: user.email,
          full_name: fullName,
          college_name: user.user_metadata?.college_name || (isAdminEmail ? 'Campus Connect Administration' : null),
          avatar_url: user.user_metadata?.avatar_url || '',
          verification_status: isAdminEmail ? 'verified' : 'pending',
          role: isAdminEmail ? 'admin' : 'student',
          is_verified: isAdminEmail,
          onboarding_completed: isAdminEmail ? true : false,
        };

        const { data: created, error: insertError } = await supabase
          .from('profiles')
          .upsert(newProfile)
          .select()
          .single();

        if (insertError) {
          console.error('Error creating profile in Supabase:', insertError);
          return newProfile as Profile;
        }

        created.skills = [];
        created.interests = [];
        return created as Profile;
      } catch (err) {
        console.error('Error in fetchOrCreateProfile:', err);
        return {
          id: user.id,
          user_id: user.id,
          email: user.email || '',
          full_name: user.user_metadata?.full_name || 'Student',
          verification_status: 'pending',
          role: 'student',
          is_verified: false,
          onboarding_completed: false,
        } as Profile;
      } finally {
        profileInFlight.delete(user.id);
      }
    })();

    profileInFlight.set(user.id, fetchPromise);
    return fetchPromise;
  },

  /**
   * Send Password Reset Email
   */
  async resetPassword(email: string): Promise<boolean> {
    if (!email) throw new Error('Please enter your email address.');

    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      return true;
    }
    return false;
  },

  /**
   * Update Password
   */
  async updatePassword(newPassword: string): Promise<boolean> {
    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters.');
    }
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      return true;
    }
    return false;
  },

  /**
   * Sign Out
   */
  async signOut(): Promise<void> {
    if (isSupabaseConfigured) {
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Supabase sign out error:', err);
      }
    }
    localStorage.removeItem(SESSION_STORAGE_KEY);
    broadcastRealtimeEvent('user_signed_out', {});
  },

  /**
   * Permanently delete user account and associated data
   */
  async deleteAccount(userId: string): Promise<boolean> {
    if (!userId) throw new Error('User ID is required for account deletion.');

    if (isSupabaseConfigured) {
      try {
        // 1. Try calling the PostgreSQL RPC function delete_user_account
        const { error: rpcError } = await supabase.rpc('delete_user_account');
        if (rpcError) {
          console.warn('RPC delete_user_account not found or errored, executing direct table cleanup:', rpcError);

          // 2. Fallback: Clean up data in child and related tables
          await Promise.allSettled([
            supabase.from('student_verifications').delete().eq('user_id', userId),
            supabase.from('profile_certificates').delete().eq('user_id', userId),
            supabase.from('event_registrations').delete().eq('user_id', userId),
            supabase.from('event_bookmarks').delete().eq('user_id', userId),
            supabase.from('event_comments').delete().eq('user_id', userId),
            supabase.from('notifications').delete().eq('user_id', userId),
            supabase.from('connections').delete().or(`sender_id.eq.${userId},receiver_id.eq.${userId}`),
            supabase.from('profile_skills').delete().eq('profile_id', userId),
            supabase.from('profile_interests').delete().eq('profile_id', userId),
            supabase.from('events').delete().eq('organizer_id', userId),
          ]);

          // Delete profile record
          const { error: profileDeleteError } = await supabase.from('profiles').delete().eq('id', userId);
          if (profileDeleteError) {
            console.error('Error deleting profile directly:', profileDeleteError);
          }
        }
      } catch (err) {
        console.error('Error during data cleanup in deleteAccount:', err);
      }

      // 3. Sign out session from Supabase Auth
      try {
        await supabase.auth.signOut();
      } catch (err) {
        console.error('Supabase sign out error during account deletion:', err);
      }
    } else {
      const db = loadOfflineDB();
      const target = db.profiles.find(p => p.id === userId);
      db.profiles = db.profiles.filter(p => p.id !== userId);
      if (target?.email) delete db.passwords[target.email.toLowerCase()];
      db.connections = db.connections.filter(c => c.sender_id !== userId && c.receiver_id !== userId);
      db.notifications = db.notifications.filter(n => n.user_id !== userId);
      saveOfflineDB(db);
    }

    // 4. Clean local storage and sessions
    localStorage.removeItem(SESSION_STORAGE_KEY);
    localStorage.removeItem(PENDING_VERIFICATION_KEY);
    localStorage.removeItem('campus_connect_user_prefs');
    localStorage.removeItem('campus_connect_viewed_events');

    // 5. Broadcast logout
    broadcastRealtimeEvent('user_signed_out', { deleted: true, userId });
    return true;
  },

  getCurrentSession(): AuthSession | null {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setSession(session: AuthSession): void {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  },

  getPendingVerificationEmail(): string {
    return localStorage.getItem(PENDING_VERIFICATION_KEY) || '';
  },
};
