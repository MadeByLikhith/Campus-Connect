-- ==============================================================================
-- CAMPUS CONNECT - CERTIFICATES & ACHIEVEMENTS DATABASE & STORAGE SETUP
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. Create Profile Certificates Table
CREATE TABLE IF NOT EXISTS public.profile_certificates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    issuer TEXT,
    category TEXT DEFAULT 'Technical',
    certificate_date DATE,
    description TEXT,
    image_path TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT fk_profile FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE
);

-- Indexes for fast querying by student profile
CREATE INDEX IF NOT EXISTS idx_profile_certificates_user_id ON public.profile_certificates(user_id);
CREATE INDEX IF NOT EXISTS idx_profile_certificates_date ON public.profile_certificates(certificate_date DESC);
CREATE INDEX IF NOT EXISTS idx_profile_certificates_category ON public.profile_certificates(category);

-- Enable Row Level Security (RLS)
ALTER TABLE public.profile_certificates ENABLE ROW LEVEL SECURITY;

-- 2. Database RLS Policies
-- Allow anyone to view certificates (for public student profile display)
DROP POLICY IF EXISTS "Certificates are viewable by everyone" ON public.profile_certificates;
CREATE POLICY "Certificates are viewable by everyone"
    ON public.profile_certificates FOR SELECT
    USING (true);

-- Allow authenticated users to insert their own certificates
DROP POLICY IF EXISTS "Users can insert their own certificates" ON public.profile_certificates;
CREATE POLICY "Users can insert their own certificates"
    ON public.profile_certificates FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to update their own certificates
DROP POLICY IF EXISTS "Users can update their own certificates" ON public.profile_certificates;
CREATE POLICY "Users can update their own certificates"
    ON public.profile_certificates FOR UPDATE TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Allow authenticated users to delete their own certificates
DROP POLICY IF EXISTS "Users can delete their own certificates" ON public.profile_certificates;
CREATE POLICY "Users can delete their own certificates"
    ON public.profile_certificates FOR DELETE TO authenticated
    USING (auth.uid() = user_id);

-- ==============================================================================
-- 3. SUPABASE STORAGE BUCKET: certificates
-- ==============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'certificates',
    'certificates',
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage RLS Policies
DROP POLICY IF EXISTS "Certificates bucket public read" ON storage.objects;
CREATE POLICY "Certificates bucket public read"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'certificates');

DROP POLICY IF EXISTS "Authenticated users can upload certificates" ON storage.objects;
CREATE POLICY "Authenticated users can upload certificates"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'certificates');

DROP POLICY IF EXISTS "Users can update their certificates" ON storage.objects;
CREATE POLICY "Users can update their certificates"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'certificates' AND (auth.uid()::text = (storage.foldername(name))[1] OR auth.uid() = owner));

DROP POLICY IF EXISTS "Users can delete their certificates" ON storage.objects;
CREATE POLICY "Users can delete their certificates"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'certificates' AND (auth.uid()::text = (storage.foldername(name))[1] OR auth.uid() = owner));
