-- ==============================================================================
-- CAMPUS CONNECT - PROMOTE USER TO ADMINISTRATOR
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. Promote an existing user account to Administrator
-- Replace 'your-admin-email@example.com' with the account email you want to promote.
UPDATE public.profiles
SET 
    role = 'admin',
    is_verified = true,
    verification_status = 'verified',
    onboarding_completed = true,
    updated_at = NOW()
WHERE email = 'your-admin-email@example.com';

-- 2. Verify the update
SELECT id, full_name, email, role, is_verified, verification_status 
FROM public.profiles 
WHERE role = 'admin';

-- ==============================================================================
-- OPTIONAL: If you want to create a brand new dedicated admin account:
-- 1. Sign up on http://localhost:5173/signup with email (e.g. admin@campusconnect.com)
-- 2. Run this command:
-- UPDATE public.profiles
-- SET role = 'admin', is_verified = true, verification_status = 'verified'
-- WHERE email = 'admin@campusconnect.com';
-- ==============================================================================
