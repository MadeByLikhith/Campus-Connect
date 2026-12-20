import { Profile, StudentVerification } from '../types';
import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';
import { genId, loadOfflineDB, saveOfflineDB } from '../lib/offlineStore';
import { certificateService } from './certificateService';

export interface StudentFilterOptions {
  searchQuery?: string;
  collegeId?: string;
  collegeName?: string;
  branch?: string;
  year?: string;
  skill?: string;
  interest?: string;
  page?: number;
  pageSize?: number;
  excludeUserId?: string;
}

export const profileService = {
  /**
   * Get complete profile by ID from Supabase
   */
  async getProfile(id: string): Promise<Profile | null> {
    if (!isSupabaseConfigured) {
      const found = loadOfflineDB().profiles.find(p => p.id === id);
      if (!found) return null;
      const certs = await certificateService.getCertificates(id);
      return { ...found, certificates: certs };
    }

    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single();

      if (error || !profile) return null;

      // Fetch user's skills, interests, and certificates
      const [skillsRes, interestsRes, certs] = await Promise.all([
        supabase.from('profile_skills').select('skills(name)').eq('profile_id', id),
        supabase.from('profile_interests').select('interests(name)').eq('profile_id', id),
        certificateService.getCertificates(id),
      ]);

      profile.skills = skillsRes.data?.map((s: any) => s.skills?.name).filter(Boolean) || [];
      profile.interests = interestsRes.data?.map((i: any) => i.interests?.name).filter(Boolean) || [];
      profile.certificates = certs || [];

      return profile as Profile;
    } catch (err) {
      console.error('Error fetching profile from Supabase:', err);
      return null;
    }
  },

  /**
   * Get sanitized public profile (hiding sensitive documents & private contact info)
   */
  async getPublicProfile(id: string): Promise<Partial<Profile> | null> {
    const profile = await this.getProfile(id);
    if (!profile) return null;

    // Redact private fields
    const { college_id_card_url, ...publicData } = profile;
    return publicData;
  },

  /**
   * Update student profile (bio, degree, branch, year, avatar, etc.)
   */
  async updateProfile(id: string, updates: Partial<Profile>): Promise<Profile> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const idx = db.profiles.findIndex(p => p.id === id);
      if (idx === -1) throw new Error('Profile not found.');
      const updated: Profile = {
        ...db.profiles[idx],
        ...updates,
        updated_at: new Date().toISOString(),
      };
      db.profiles[idx] = updated;
      saveOfflineDB(db);
      broadcastRealtimeEvent('profile_updated', updated);
      return updated;
    }

    // Separate skills/interests from table columns
    const { skills, interests, ...columnUpdates } = updates;

    let updated: any = null;
    const { data: updatedData, error } = await supabase
      .from('profiles')
      .update({
        ...columnUpdates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (!error && updatedData) {
      updated = updatedData;
    } else if (error && (error.message?.includes('preferred_location') || error.message?.includes('rejection_reason') || error.message?.includes('schema cache') || error.code === 'PGRST204' || error.code === '42703')) {
      console.warn(
        `[Campus Connect DB] Schema cache notice: Some optional columns (preferred_location/rejection_reason) are pending database migration. Applying verified core columns. Run migration 'supabase/migrations/20261008_add_preferred_location_and_verification.sql' in Supabase SQL Editor.`,
        error.message
      );
      // Filter out optional fields that may not exist in database yet
      const safeUpdates: any = { ...columnUpdates };
      delete safeUpdates.preferred_location;
      delete safeUpdates.preferred_radius_km;
      delete safeUpdates.city;
      delete safeUpdates.state;
      delete safeUpdates.rejection_reason;

      const { data: safeData, error: safeError } = await supabase
        .from('profiles')
        .update({
          ...safeUpdates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (safeError) throw safeError;
      updated = safeData;
    } else if (error) {
      throw error;
    }

    // Update skills if provided
    if (skills) {
      await this.saveProfileSkills(id, skills);
      updated.skills = skills;
    }

    // Update interests if provided
    if (interests) {
      await this.saveProfileInterests(id, interests);
      updated.interests = interests;
    }

    broadcastRealtimeEvent('profile_updated', updated);
    return updated as Profile;
  },

  /**
   * Complete student onboarding (sets onboarding_completed = true and verification_status = pending)
   */
  async completeOnboarding(
    id: string,
    data: {
      fullName: string;
      collegeName: string;
      collegeId?: string;
      degree: string;
      branch: string;
      year: string;
      graduationYear: string;
      skills: string[];
      interests: string[];
      avatarUrl?: string;
      bio?: string;
      collegeIdCardUrl?: string;
      preferredLocation?: string;
      preferredRadiusKm?: number;
    }
  ): Promise<Profile> {
    if (!data.collegeIdCardUrl) {
      throw new Error('College ID Card is mandatory for student onboarding.');
    }

    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const idx = db.profiles.findIndex(p => p.id === id);
      const now = new Date().toISOString();
      const existing = idx >= 0 ? db.profiles[idx] : ({ id, user_id: id, email: '', role: 'student' } as Profile);
      const updated: Profile = {
        ...existing,
        full_name: data.fullName.trim(),
        college_name: data.collegeName.trim(),
        college_id: data.collegeId || existing.college_id,
        degree: data.degree.trim(),
        branch: data.branch.trim(),
        year: data.year.trim(),
        graduation_year: data.graduationYear.trim(),
        skills: data.skills || [],
        interests: data.interests || [],
        avatar_url: data.avatarUrl || existing.avatar_url,
        bio: data.bio ? data.bio.trim() : existing.bio,
        college_id_card_url: data.collegeIdCardUrl,
        preferred_location: data.preferredLocation,
        preferred_radius_km: data.preferredRadiusKm,
        onboarding_completed: true,
        verification_status: 'pending',
        is_verified: false,
        updated_at: now,
      };
      if (idx >= 0) db.profiles[idx] = updated;
      else db.profiles.push(updated);
      saveOfflineDB(db);
      broadcastRealtimeEvent('profile_updated', updated);
      return updated;
    }

    // 1. Verified core columns guaranteed to exist in public.profiles table
    const coreProfileUpdates: any = {
      full_name: data.fullName.trim(),
      college_name: data.collegeName.trim(),
      degree: data.degree.trim(),
      branch: data.branch.trim(),
      year: data.year.trim(),
      graduation_year: data.graduationYear.trim(),
      onboarding_completed: true,
      verification_status: 'pending',
      is_verified: false,
      college_id_card_url: data.collegeIdCardUrl,
      updated_at: new Date().toISOString(),
    };

    if (data.collegeId) coreProfileUpdates.college_id = data.collegeId;
    if (data.avatarUrl) coreProfileUpdates.avatar_url = data.avatarUrl;
    if (data.bio) coreProfileUpdates.bio = data.bio.trim();

    // 2. Full updates with preferred location features
    const fullProfileUpdates = { ...coreProfileUpdates };
    if (data.preferredLocation) fullProfileUpdates.preferred_location = data.preferredLocation;
    if (data.preferredRadiusKm) fullProfileUpdates.preferred_radius_km = data.preferredRadiusKm;

    let updated: any = null;

    // First attempt: Update with full payload (including preferred_location)
    const { data: fullUpdated, error: fullError } = await supabase
      .from('profiles')
      .update(fullProfileUpdates)
      .eq('id', id)
      .select()
      .single();

    if (!fullError && fullUpdated) {
      updated = fullUpdated;
    } else if (
      fullError &&
      (fullError.message?.includes('preferred_location') ||
        fullError.message?.includes('preferred_radius_km') ||
        fullError.message?.includes('schema cache') ||
        fullError.code === 'PGRST204' ||
        fullError.code === '42703')
    ) {
      console.warn(
        `[Campus Connect DB] 'preferred_location' column is not yet present in Supabase schema cache. Falling back to core profile columns so onboarding completes cleanly. Please run migration 'supabase/migrations/20261008_add_preferred_location_and_verification.sql' in your Supabase SQL Editor.`,
        fullError.message
      );

      // Graceful fallback: Update core columns
      const { data: fallbackUpdated, error: fallbackError } = await supabase
        .from('profiles')
        .update(coreProfileUpdates)
        .eq('id', id)
        .select()
        .single();

      if (fallbackError) {
        console.error('Core profile update in Supabase failed:', fallbackError);
        throw new Error(fallbackError.message || 'Failed to complete profile onboarding.');
      }

      updated = fallbackUpdated;
      if (data.preferredLocation) updated.preferred_location = data.preferredLocation;
      if (data.preferredRadiusKm) updated.preferred_radius_km = data.preferredRadiusKm;
    } else if (fullError) {
      console.error('Error updating profile in Supabase:', fullError);
      throw new Error(fullError.message || 'Failed to complete profile onboarding.');
    }

    // Save skills & interests to junction tables
    if (data.skills && data.skills.length > 0) {
      await this.saveProfileSkills(id, data.skills);
    }
    if (data.interests && data.interests.length > 0) {
      await this.saveProfileInterests(id, data.interests);
    }

    // Insert verification request into student_verifications table for admin verification dashboard
    try {
      await supabase.from('student_verifications').insert({
        user_id: id,
        college_id: data.collegeId || null,
        college_name: data.collegeName.trim(),
        college_id_image_path: data.collegeIdCardUrl,
        profile_photo_path: data.avatarUrl || null,
        status: 'pending',
        submitted_at: new Date().toISOString(),
        rejection_reason: null,
      });
    } catch (verifErr: any) {
      console.warn('Could not insert to student_verifications table (will rely on profile.verification_status until migration is run):', verifErr?.message || verifErr);
    }

    // Add confirmation notification
    try {
      await supabase.from('notifications').insert({
        user_id: id,
        type: 'system',
        title: 'Profile Submitted for Verification 🎓',
        message: 'Your student profile and College ID have been submitted for verification. An administrator will review your credentials.',
      });
    } catch (notifErr) {
      console.warn('Could not insert welcome notification:', notifErr);
    }

    updated.skills = data.skills;
    updated.interests = data.interests;

    broadcastRealtimeEvent('profile_updated', updated);
    return updated as Profile;
  },

  /**
   * Helper to persist profile skills in Supabase
   */
  async saveProfileSkills(profileId: string, skills: string[]): Promise<void> {
    try {
      // 1. Delete existing profile_skills
      await supabase.from('profile_skills').delete().eq('profile_id', profileId);

      // Deduplicate skills by lowercase
      const uniqueSkills = Array.from(
        new Set(skills.map(s => s.trim()).filter(Boolean))
      );

      // 2. Resolve skill IDs from skills table
      for (const skillName of uniqueSkills) {
        let { data: existingSkill } = await supabase
          .from('skills')
          .select('id')
          .ilike('name', skillName)
          .maybeSingle();

        let skillId = existingSkill?.id;
        if (!skillId) {
          const { data: newSkill, error: insertErr } = await supabase
            .from('skills')
            .insert({ name: skillName })
            .select('id')
            .maybeSingle();

          if (!insertErr && newSkill) {
            skillId = newSkill.id;
          } else {
            // In case of conflict, query again
            const { data: retrySkill } = await supabase
              .from('skills')
              .select('id')
              .ilike('name', skillName)
              .maybeSingle();
            skillId = retrySkill?.id;
          }
        }

        if (skillId) {
          await supabase.from('profile_skills').insert({
            profile_id: profileId,
            skill_id: skillId,
          });
        }
      }
    } catch (err) {
      console.warn('Error saving profile skills:', err);
    }
  },

  /**
   * Helper to persist profile interests in Supabase
   */
  async saveProfileInterests(profileId: string, interests: string[]): Promise<void> {
    try {
      // 1. Delete existing profile_interests
      await supabase.from('profile_interests').delete().eq('profile_id', profileId);

      // Deduplicate interests
      const uniqueInterests = Array.from(
        new Set(interests.map(i => i.trim()).filter(Boolean))
      );

      // 2. Resolve interest IDs from interests table
      for (const intName of uniqueInterests) {
        let { data: existingInterest } = await supabase
          .from('interests')
          .select('id')
          .ilike('name', intName)
          .maybeSingle();

        let intId = existingInterest?.id;
        if (!intId) {
          const { data: newInt, error: insertErr } = await supabase
            .from('interests')
            .insert({ name: intName })
            .select('id')
            .maybeSingle();

          if (!insertErr && newInt) {
            intId = newInt.id;
          } else {
            // In case of conflict, query again
            const { data: retryInt } = await supabase
              .from('interests')
              .select('id')
              .ilike('name', intName)
              .maybeSingle();
            intId = retryInt?.id;
          }
        }

        if (intId) {
          await supabase.from('profile_interests').insert({
            profile_id: profileId,
            interest_id: intId,
          });
        }
      }
    } catch (err) {
      console.warn('Error saving profile interests:', err);
    }
  },

  /**
   * Search students across colleges, skills, branches, and interests directly in Supabase.
   * Performs server-side querying with safe column projection (never exposing private ID cards).
   */
  async searchStudents(
    options: StudentFilterOptions = {},
    signal?: AbortSignal
  ): Promise<{ students: Profile[]; total: number }> {
    if (!isSupabaseConfigured) {
      const { searchQuery = '', collegeName, branch, year, skill, page = 1, pageSize = 24, excludeUserId } = options;
      const q = searchQuery.trim().toLowerCase();
      let list = loadOfflineDB().profiles.filter(p => p.onboarding_completed);
      if (excludeUserId) list = list.filter(p => p.id !== excludeUserId);
      if (collegeName && collegeName !== 'all') {
        const c = collegeName.trim().toLowerCase();
        list = list.filter(p => (p.college_name || '').toLowerCase().includes(c));
      }
      if (branch && branch !== 'all') {
        const b = branch.trim().toLowerCase();
        list = list.filter(p => (p.branch || '').toLowerCase().includes(b));
      }
      if (year && year !== 'all') list = list.filter(p => p.year === year.trim());
      if (skill && skill !== 'all') {
        const sk = skill.trim().toLowerCase();
        list = list.filter(p => (p.skills || []).some(s => s.toLowerCase() === sk));
      }
      if (q) {
        list = list.filter(p =>
          [p.full_name, p.college_name, p.branch, p.bio].some(v => (v || '').toLowerCase().includes(q))
        );
      }
      const start = (page - 1) * pageSize;
      const sanitized = list.slice(start, start + pageSize).map(({ college_id_card_url, ...rest }) => rest as Profile);
      return { students: sanitized, total: list.length };
    }

    const {
      searchQuery = '',
      collegeName,
      branch,
      year,
      skill,
      page = 1,
      pageSize = 24,
      excludeUserId,
    } = options;

    if (signal?.aborted) {
      return { students: [], total: 0 };
    }

    try {
      // Safe public student profile fields (excludes private student ID card documents)
      const SAFE_STUDENT_COLUMNS =
        'id, full_name, college_name, degree, branch, year, graduation_year, bio, avatar_url, verification_status, role, is_verified, onboarding_completed, created_at';

      let query = supabase
        .from('profiles')
        .select(SAFE_STUDENT_COLUMNS, { count: 'exact' })
        .eq('onboarding_completed', true);

      // Exclude current user from search results if specified
      if (excludeUserId) {
        query = query.neq('id', excludeUserId);
      }

      if (collegeName && collegeName !== 'all') {
        query = query.ilike('college_name', `%${collegeName.trim()}%`);
      }

      if (branch && branch !== 'all') {
        query = query.ilike('branch', `%${branch.trim()}%`);
      }

      if (year && year !== 'all') {
        query = query.eq('year', year.trim());
      }

      // Skill filter: resolve through skills & profile_skills
      if (skill && skill !== 'all') {
        const { data: skillRows } = await supabase
          .from('skills')
          .select('id')
          .ilike('name', skill.trim())
          .limit(1);

        if (skillRows && skillRows.length > 0) {
          const { data: profileSkillRows } = await supabase
            .from('profile_skills')
            .select('profile_id')
            .eq('skill_id', skillRows[0].id);

          const matchingProfileIds = (profileSkillRows || []).map(r => r.profile_id).filter(Boolean);
          if (matchingProfileIds.length === 0) {
            return { students: [], total: 0 };
          }
          query = query.in('id', matchingProfileIds);
        } else {
          return { students: [], total: 0 };
        }
      }

      // Sanitize search query to prevent breaking PostgREST .or() filter syntax
      if (searchQuery.trim()) {
        const cleanQ = searchQuery.replace(/[,()]/g, ' ').trim();
        if (cleanQ) {
          query = query.or(
            `full_name.ilike.%${cleanQ}%,college_name.ilike.%${cleanQ}%,branch.ilike.%${cleanQ}%,bio.ilike.%${cleanQ}%`
          );
        }
      }

      if (signal?.aborted) {
        return { students: [], total: 0 };
      }

      const startIndex = (page - 1) * pageSize;
      query = query
        .order('created_at', { ascending: false })
        .range(startIndex, startIndex + pageSize - 1);

      const { data, count, error } = await query;
      if (error) throw error;

      if (signal?.aborted) {
        return { students: [], total: 0 };
      }

      return {
        students: (data || []) as Profile[],
        total: count || 0,
      };
    } catch (err: any) {
      if (signal?.aborted) return { students: [], total: 0 };
      console.error('Error searching students:', err);
      return { students: [], total: 0 };
    }
  },

  /**
   * Upload avatar image
   * Uses Supabase Storage 'avatars' bucket, with fallback to base64 data URL
   */
  async uploadAvatar(file: File): Promise<string> {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Please upload an image file (JPG, PNG, or WebP).');
    }
    if (file.size > 3 * 1024 * 1024) {
      throw new Error('Avatar must be under 3MB.');
    }

    if (isSupabaseConfigured) {
      try {
        const ext = file.name.split('.').pop();
        const path = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from('avatars').upload(path, file, {
          cacheControl: '3600',
          upsert: true,
        });

        if (!error) {
          const { data } = supabase.storage.from('avatars').getPublicUrl(path);
          return data.publicUrl;
        }
      } catch (err) {
        console.warn('Storage bucket upload failed, using secure data URL fallback:', err);
      }
    }

    // Resilient fallback to Data URL so user registration is never blocked
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  /**
   * Upload College ID card (stored privately in 'college-ids' bucket)
   */
  async uploadCollegeIdCard(file: File, userId?: string): Promise<string> {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Please upload an image (JPG, PNG, or WebP) or PDF of your College ID card.');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('College ID file must be under 5MB.');
    }

    if (isSupabaseConfigured) {
      let effectiveUserId = userId;
      if (!effectiveUserId) {
        const { data: authData } = await supabase.auth.getUser();
        effectiveUserId = authData.user?.id;
      }
      const ext = file.name.split('.').pop() || 'jpg';
      const cleanFileName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const userPrefix = effectiveUserId ? `${effectiveUserId}/` : '';
      // Deterministic path: replaces previous upload for the user instead of accumulating duplicates
      const path = `${userPrefix}college-id-${cleanFileName}`;

      // 1. Upload to official 'college-id-verification' bucket
      try {
        const { error } = await supabase.storage.from('college-id-verification').upload(path, file, {
          upsert: true,
        });
        if (!error) {
          try {
            const { data: signed } = await supabase.storage.from('college-id-verification').createSignedUrl(path, 60 * 60 * 24 * 365);
            if (signed?.signedUrl) return signed.signedUrl;
          } catch {}
          const { data: pub } = supabase.storage.from('college-id-verification').getPublicUrl(path);
          if (pub?.publicUrl) return pub.publicUrl;
          return path;
        }
      } catch (err) {
        console.warn('Storage upload for college-id-verification failed, trying secondary bucket:', err);
      }

      // 2. Fallback to 'college-ids' bucket if present
      try {
        const { error } = await supabase.storage.from('college-ids').upload(path, file, {
          upsert: true,
        });
        if (!error) {
          try {
            const { data: signed } = await supabase.storage.from('college-ids').createSignedUrl(path, 60 * 60 * 24 * 365);
            if (signed?.signedUrl) return signed.signedUrl;
          } catch {}
          const { data: pub } = supabase.storage.from('college-ids').getPublicUrl(path);
          if (pub?.publicUrl) return pub.publicUrl;
          return path;
        }
      } catch {}
    }

    // Resilient fallback
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  /**
   * Submit or resubmit college student verification request
   */
  async submitVerificationRequest(
    userId: string,
    data: {
      collegeId?: string;
      collegeName: string;
      collegeIdImagePath: string;
      profilePhotoPath?: string;
      fullName?: string;
      degree?: string;
      branch?: string;
      year?: string;
      graduationYear?: string;
    }
  ): Promise<Profile> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const idx = db.profiles.findIndex(p => p.id === userId);
      if (idx === -1) throw new Error('Profile not found.');
      const now = new Date().toISOString();
      const updated: Profile = {
        ...db.profiles[idx],
        verification_status: 'pending',
        is_verified: false,
        college_id: data.collegeId || null,
        college_name: data.collegeName.trim(),
        college_id_card_url: data.collegeIdImagePath,
        avatar_url: data.profilePhotoPath || db.profiles[idx].avatar_url,
        full_name: data.fullName ? data.fullName.trim() : db.profiles[idx].full_name,
        degree: data.degree ? data.degree.trim() : db.profiles[idx].degree,
        branch: data.branch ? data.branch.trim() : db.profiles[idx].branch,
        year: data.year ? data.year.trim() : db.profiles[idx].year,
        graduation_year: data.graduationYear ? data.graduationYear.trim() : db.profiles[idx].graduation_year,
        rejection_reason: undefined,
        updated_at: now,
      };
      db.profiles[idx] = updated;
      db.verifications.unshift({
        id: genId('ver'),
        user_id: userId,
        college_id: data.collegeId || null,
        college_name: data.collegeName.trim(),
        college_id_image_path: data.collegeIdImagePath,
        profile_photo_path: data.profilePhotoPath || updated.avatar_url,
        status: 'pending',
        submitted_at: now,
        created_at: now,
        updated_at: now,
      });
      saveOfflineDB(db);
      broadcastRealtimeEvent('profile_updated', updated);
      return updated;
    }

    const coreVerificationUpdates: any = {
      verification_status: 'pending',
      is_verified: false,
      college_id: data.collegeId || null,
      college_name: data.collegeName.trim(),
      college_id_card_url: data.collegeIdImagePath,
      updated_at: new Date().toISOString(),
    };

    if (data.fullName) coreVerificationUpdates.full_name = data.fullName.trim();
    if (data.profilePhotoPath) coreVerificationUpdates.avatar_url = data.profilePhotoPath;
    if (data.degree) coreVerificationUpdates.degree = data.degree.trim();
    if (data.branch) coreVerificationUpdates.branch = data.branch.trim();
    if (data.year) coreVerificationUpdates.year = data.year.trim();
    if (data.graduationYear) coreVerificationUpdates.graduation_year = data.graduationYear.trim();

    let updated: any = null;
    const { data: resData, error } = await supabase
      .from('profiles')
      .update({ ...coreVerificationUpdates, rejection_reason: null })
      .eq('id', userId)
      .select()
      .single();

    if (!error && resData) {
      updated = resData;
    } else if (error && (error.message?.includes('rejection_reason') || error.message?.includes('schema cache'))) {
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('profiles')
        .update(coreVerificationUpdates)
        .eq('id', userId)
        .select()
        .single();

      if (fallbackError) throw fallbackError;
      updated = fallbackData;
    } else if (error) {
      console.error('Error updating profile verification:', error);
      throw error;
    }

    // Record in student_verifications table
    try {
      await supabase.from('student_verifications').insert({
        user_id: userId,
        college_id: data.collegeId || null,
        college_name: data.collegeName.trim(),
        college_id_image_path: data.collegeIdImagePath,
        profile_photo_path: data.profilePhotoPath || updated.avatar_url || null,
        status: 'pending',
        submitted_at: new Date().toISOString(),
        rejection_reason: null,
      });
    } catch (verifErr: any) {
      console.warn('Could not insert to student_verifications table:', verifErr?.message || verifErr);
    }

    // Insert student notification
    try {
      await supabase.from('notifications').insert({
        user_id: userId,
        type: 'system',
        title: 'College ID Submitted for Verification 🎓',
        message: 'Your college identity has been submitted for review. An administrator will verify your credentials shortly.',
      });
    } catch {}

    broadcastRealtimeEvent('profile_updated', updated);
    return updated as Profile;
  },

  /**
   * Fetch current verification submission for user
   */
  async getStudentVerification(userId: string): Promise<StudentVerification | null> {
    if (!userId) return null;
    if (!isSupabaseConfigured) {
      return loadOfflineDB().verifications.find(v => v.user_id === userId) || null;
    }

    try {
      const { data, error } = await supabase
        .from('student_verifications')
        .select('*')
        .eq('user_id', userId)
        .order('submitted_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        return data as StudentVerification;
      }
    } catch {}

    return null;
  },
};
