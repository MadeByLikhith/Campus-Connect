-- ==============================================================================
-- CAMPUS CONNECT MIGRATION: ADD PREFERRED_LOCATION & STUDENT_VERIFICATIONS TABLE
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. SAFELY ADD MISSING COLUMNS TO public.profiles
-- Adds preferred_location, radius, city, state, and rejection_reason without dropping data
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS preferred_location TEXT,
  ADD COLUMN IF NOT EXISTS preferred_radius_km INTEGER DEFAULT 50,
  ADD COLUMN IF NOT EXISTS city TEXT,
  ADD COLUMN IF NOT EXISTS state TEXT,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

-- 2. CREATE student_verifications TABLE IF NOT EXISTS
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

-- 3. INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_profiles_preferred_location ON public.profiles(preferred_location);
CREATE INDEX IF NOT EXISTS idx_student_verifications_user_id ON public.student_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_student_verifications_status ON public.student_verifications(status);
CREATE INDEX IF NOT EXISTS idx_student_verifications_submitted ON public.student_verifications(submitted_at DESC);

-- 4. ROW LEVEL SECURITY (RLS) POLICIES FOR student_verifications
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

DROP POLICY IF EXISTS "Users or admins can update verifications" ON public.student_verifications;
CREATE POLICY "Users or admins can update verifications"
    ON public.student_verifications FOR UPDATE TO authenticated
    USING (
        (auth.uid() = user_id AND status IN ('rejected', 'resubmission_required')) OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    )
    WITH CHECK (
        (auth.uid() = user_id AND status = 'pending') OR
        EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
    );

-- 5. RELOAD POSTGREST SCHEMA CACHE
NOTIFY pgrst, 'reload schema';
