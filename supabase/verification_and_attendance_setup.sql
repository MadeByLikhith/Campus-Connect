-- ==============================================================================
-- CAMPUS CONNECT - VERIFICATION & ATTENDANCE SCHEMA & RLS SETUP
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. ADD COLUMNS TO PROFILES & EVENT_REGISTRATIONS IF MISSING
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS rejection_reason TEXT;

ALTER TABLE public.event_registrations
ADD COLUMN IF NOT EXISTS attended_at TIMESTAMPTZ;

-- Ensure check constraint on event_registrations includes 'no_show'
DO $$
BEGIN
    ALTER TABLE public.event_registrations DROP CONSTRAINT IF EXISTS event_registrations_status_check;
    ALTER TABLE public.event_registrations ADD CONSTRAINT event_registrations_status_check
    CHECK (status IN ('registered', 'attended', 'cancelled', 'no_show'));
EXCEPTION
    WHEN OTHERS THEN NULL;
END $$;

-- 2. CREATE STUDENT_VERIFICATIONS TABLE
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

CREATE INDEX IF NOT EXISTS idx_student_verifications_user_id ON public.student_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_student_verifications_status ON public.student_verifications(status);
CREATE INDEX IF NOT EXISTS idx_student_verifications_submitted ON public.student_verifications(submitted_at DESC);

-- Enable RLS on student_verifications
ALTER TABLE public.student_verifications ENABLE ROW LEVEL SECURITY;

-- student_verifications RLS Policies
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

-- 3. DATABASE-LEVEL EVENT PUBLISHING SECURITY (RLS)
-- Unverified users can only create draft events. Only verified users can insert/update status = 'published'.
DROP POLICY IF EXISTS "Authenticated users can create events" ON public.events;
DROP POLICY IF EXISTS "Verified users can publish events; others can only create drafts" ON public.events;
CREATE POLICY "Verified users can publish events; others can only create drafts"
    ON public.events FOR INSERT TO authenticated
    WITH CHECK (
        auth.uid() = organizer_id AND (
            status = 'draft' OR
            EXISTS (
                SELECT 1 FROM public.profiles
                WHERE profiles.id = auth.uid()
                AND (profiles.verification_status IN ('verified', 'approved') OR profiles.is_verified = true OR profiles.role = 'admin')
            )
        )
    );

DROP POLICY IF EXISTS "Organizers can update their own events" ON public.events;
DROP POLICY IF EXISTS "Organizers can update their own events (verified to publish)" ON public.events;
CREATE POLICY "Organizers can update their own events (verified to publish)"
    ON public.events FOR UPDATE TO authenticated
    USING (auth.uid() = organizer_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
    WITH CHECK (
        (auth.uid() = organizer_id OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')) AND (
            status != 'published' OR
            EXISTS (
                SELECT 1 FROM public.profiles
                WHERE profiles.id = auth.uid()
                AND (profiles.verification_status IN ('verified', 'approved') OR profiles.is_verified = true OR profiles.role = 'admin')
            )
        )
    );

-- 4. EVENT REGISTRATIONS & ATTENDANCE RLS POLICIES
DROP POLICY IF EXISTS "Users can view registrations or organizers view attendees" ON public.event_registrations;
CREATE POLICY "Users can view registrations or organizers view attendees"
    ON public.event_registrations FOR SELECT TO authenticated
    USING (
        auth.uid() = user_id OR
        EXISTS (
            SELECT 1 FROM public.events
            WHERE events.id = event_registrations.event_id
            AND (events.organizer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
        )
    );

DROP POLICY IF EXISTS "Organizers can update registration attendance status" ON public.event_registrations;
CREATE POLICY "Organizers can update registration attendance status"
    ON public.event_registrations FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.events
            WHERE events.id = event_registrations.event_id
            AND (events.organizer_id = auth.uid() OR EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'))
        )
    );

-- 5. STORAGE BUCKET: college-ids (STRICTLY PRIVATE)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'college-ids',
    'college-ids',
    false, -- Private bucket
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = false;

-- Storage RLS Policies for college-ids
DROP POLICY IF EXISTS "Students view own ID or admin view all" ON storage.objects;
CREATE POLICY "Students view own ID or admin view all"
    ON storage.objects FOR SELECT TO authenticated
    USING (
        bucket_id = 'college-ids' AND (
            auth.uid()::text = (storage.foldername(name))[1] OR
            EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin')
        )
    );

DROP POLICY IF EXISTS "Students upload own college ID" ON storage.objects;
CREATE POLICY "Students upload own college ID"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'college-ids' AND (
            auth.uid()::text = (storage.foldername(name))[1] OR
            auth.uid() = owner
        )
    );

DROP POLICY IF EXISTS "Students update own college ID" ON storage.objects;
CREATE POLICY "Students update own college ID"
    ON storage.objects FOR UPDATE TO authenticated
    USING (
        bucket_id = 'college-ids' AND (
            auth.uid()::text = (storage.foldername(name))[1] OR
            auth.uid() = owner
        )
    );
