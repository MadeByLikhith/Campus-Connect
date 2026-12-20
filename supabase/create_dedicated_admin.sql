-- ==============================================================================
-- CAMPUS CONNECT - DEDICATED ADMIN ACTIVATION SCRIPT
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. Auto-confirm the email in auth.users (so you don't need a real email inbox)
UPDATE auth.users
SET 
    email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
    updated_at = NOW()
WHERE email = 'admin@campusconnect.com';

-- 2. Promote the account to Super Administrator
UPDATE public.profiles
SET 
    role = 'admin',
    is_verified = true,
    verification_status = 'verified',
    onboarding_completed = true,
    full_name = 'Platform Administrator',
    college_name = 'Campus Connect Headquarters',
    updated_at = NOW()
WHERE email = 'admin@campusconnect.com';

-- 3. Confirm activation
SELECT id, full_name, email, role, is_verified, verification_status, onboarding_completed 
FROM public.profiles 
WHERE email = 'admin@campusconnect.com';
