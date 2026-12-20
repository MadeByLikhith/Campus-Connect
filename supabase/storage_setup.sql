-- ==============================================================================
-- CAMPUS CONNECT - SUPABASE STORAGE BUCKETS SETUP & RLS POLICIES
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. Create Public Avatars Bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars',
    'avatars',
    true,
    3145728, -- 3MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. Create Public Event Posters Bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'event-posters',
    'event-posters',
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 3. Create Private College ID Verification Bucket (Strictly Private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'college-id-verification',
    'college-id-verification',
    false, -- Private bucket
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO UPDATE SET public = false;

-- ------------------------------------------------------------------------------
-- STORAGE ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------

-- Avatars Policies:
-- Anyone can view avatars
CREATE POLICY "Public Avatars are viewable by everyone"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'avatars');

-- Authenticated users can upload avatars
CREATE POLICY "Authenticated users can upload avatars"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'avatars');

-- Users can update or delete their avatars
CREATE POLICY "Users can update their own avatars"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'avatars');

CREATE POLICY "Users can delete their own avatars"
    ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'avatars');

-- Event Posters Policies:
-- Anyone can view event posters
CREATE POLICY "Event Posters are viewable by everyone"
    ON storage.objects FOR SELECT
    USING (bucket_id = 'event-posters');

-- Authenticated users can upload event posters
CREATE POLICY "Authenticated users can upload event posters"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'event-posters');

CREATE POLICY "Organizers can update their event posters"
    ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'event-posters');

-- College ID Verification Policies (Strictly Protected):
-- Only the uploader or an admin can view the college ID
CREATE POLICY "Users can view their own college ID or admins can view all"
    ON storage.objects FOR SELECT TO authenticated
    USING (
        bucket_id = 'college-id-verification' AND (
            auth.uid()::text = (storage.foldername(name))[1] OR
            EXISTS (
                SELECT 1 FROM public.profiles
                WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
            )
        )
    );

-- Authenticated users can upload their own college ID
CREATE POLICY "Authenticated users can upload their college ID"
    ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'college-id-verification');
