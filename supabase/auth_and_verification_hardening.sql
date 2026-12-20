-- ==============================================================================
-- CAMPUS CONNECT: AUTHENTICATION, STUDENT VERIFICATION & PERFORMANCE HARDENING
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. SAFELY ADD MISSING PROFILE COLUMNS (IF NOT EXISTS)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_location TEXT,
  ADD COLUMN IF NOT EXISTS preferred_radius_km INTEGER DEFAULT 50,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 2. CREATE STUDENT_VERIFICATIONS TABLE (IF NOT EXISTS)
CREATE TABLE IF NOT EXISTS public.student_verifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    college_id UUID REFERENCES public.colleges(id) ON DELETE SET NULL,
    college_name TEXT,
    college_id_image_path TEXT NOT NULL,
    profile_photo_path TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'approved', 'rejected', 'resubmission_required')),
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ,
    reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_verification_profile FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

ALTER TABLE public.student_verifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own verifications or admin view all" ON public.student_verifications;
CREATE POLICY "Users can view their own verifications or admin view all"
    ON public.student_verifications FOR SELECT TO authenticated
    USING (
        auth.uid() = user_id OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

DROP POLICY IF EXISTS "Users can insert their own verification request" ON public.student_verifications;
CREATE POLICY "Users can insert their own verification request"
    ON public.student_verifications FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- 3. PERFORMANCE INDEXES
-- Boost user profile retrieval and prevent full-table scans
CREATE INDEX IF NOT EXISTS idx_profiles_onboarding_completed 
  ON public.profiles (onboarding_completed);

CREATE INDEX IF NOT EXISTS idx_profiles_verification_status 
  ON public.profiles (verification_status);

CREATE INDEX IF NOT EXISTS idx_profiles_role 
  ON public.profiles (role);

CREATE INDEX IF NOT EXISTS idx_profiles_college_id 
  ON public.profiles (college_id);

CREATE INDEX IF NOT EXISTS idx_student_verifications_user_status 
  ON public.student_verifications (user_id, status);

CREATE INDEX IF NOT EXISTS idx_events_status_date 
  ON public.events (status, event_date);

CREATE INDEX IF NOT EXISTS idx_events_organizer 
  ON public.events (organizer_id);

CREATE INDEX IF NOT EXISTS idx_profile_skills_lookup 
  ON public.profile_skills (profile_id, skill_id);

CREATE INDEX IF NOT EXISTS idx_profile_interests_lookup 
  ON public.profile_interests (profile_id, interest_id);

-- ------------------------------------------------------------------------------
-- 2. HARDEN RLS ON EVENTS TABLE
-- Prevent unverified students from publishing live events at the database level.
-- Unverified students may save drafts ('draft'), but only verified students or
-- administrators can publish events ('published').
-- ------------------------------------------------------------------------------

-- Ensure RLS is enabled on events table
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

-- Drop prior permissive insert policy if exists
DROP POLICY IF EXISTS "Authenticated users can create events" ON public.events;
DROP POLICY IF EXISTS "Verified users can create events" ON public.events;
DROP POLICY IF EXISTS "Verified users can publish events; others draft only" ON public.events;

-- New hardened Insert Policy
CREATE POLICY "Verified users can publish events; others draft only"
  ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = organizer_id AND (
      status = 'draft'
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND (
            p.role = 'admin'
            OR p.verification_status IN ('verified', 'approved')
            OR p.is_verified = true
          )
      )
    )
  );

-- Drop prior update policy if exists
DROP POLICY IF EXISTS "Organizers can update their own events" ON public.events;
DROP POLICY IF EXISTS "Verified organizers can publish updates" ON public.events;

-- New hardened Update Policy
CREATE POLICY "Verified organizers can publish updates"
  ON public.events
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = organizer_id OR EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  )
  WITH CHECK (
    -- If setting to published, verify user eligibility
    status = 'draft'
    OR status = 'cancelled'
    OR status = 'completed'
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND (
          p.role = 'admin'
          OR p.verification_status IN ('verified', 'approved')
          OR p.is_verified = true
        )
    )
  );

-- ------------------------------------------------------------------------------
-- 3. STORAGE BUCKET CONFIGURATION & RLS POLICIES
-- Ensure private 'college-id-verification' bucket and public 'avatars' bucket
-- ------------------------------------------------------------------------------

-- Ensure 'college-id-verification' bucket exists and is private
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'college-id-verification',
    'college-id-verification',
    false, -- STRICTLY PRIVATE
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE 
SET public = false,
    file_size_limit = 5242880;

-- Ensure 'avatars' bucket exists and is public
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars',
    'avatars',
    true,
    3145728, -- 3MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE 
SET public = true,
    file_size_limit = 3145728;

-- Storage RLS: allow authenticated users to view their own ID card or admins to view all
DROP POLICY IF EXISTS "Users can view their own college ID or admins can view all" ON storage.objects;
CREATE POLICY "Users can view their own college ID or admins can view all"
    ON storage.objects FOR SELECT TO authenticated
    USING (
        bucket_id = 'college-id-verification' AND (
            auth.uid()::text = (storage.foldername(name))[1]
            OR EXISTS (
                SELECT 1 FROM public.profiles
                WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
            )
        )
    );

-- Storage RLS: authenticated users can upload their college ID
DROP POLICY IF EXISTS "Authenticated users can upload their college ID" ON storage.objects;
CREATE POLICY "Authenticated users can upload their college ID"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'college-id-verification'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- Storage RLS: Avatars public read & user upload
DROP POLICY IF EXISTS "Public Avatars are viewable by everyone" ON storage.objects;
CREATE POLICY "Public Avatars are viewable by everyone"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
CREATE POLICY "Authenticated users can upload avatars"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'avatars');
