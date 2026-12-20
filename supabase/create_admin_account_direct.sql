-- ==============================================================================
-- CAMPUS CONNECT - COMPLETE 1-CLICK DEDICATED ADMIN CREATION SCRIPT
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Insert or update the user in Supabase auth.users
-- Replace the email and password placeholder below before running in Supabase SQL Editor.
-- DO NOT commit a real production admin password to this repository.
INSERT INTO auth.users (
    instance_id,
    id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at
) VALUES (
    '00000000-0000-0000-0000-000000000000',
    gen_random_uuid(),
    'authenticated',
    'authenticated',
    'admin@campusconnect.com',
    crypt('CHANGE_ME_STRONG_PASSWORD', gen_salt('bf')),
    NOW(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Campus Administrator"}',
    NOW(),
    NOW()
)
ON CONFLICT (email) DO UPDATE SET
    encrypted_password = crypt('CHANGE_ME_STRONG_PASSWORD', gen_salt('bf')),
    email_confirmed_at = NOW(),
    updated_at = NOW();

-- 3. Insert or update public.profiles with the ADMIN role
INSERT INTO public.profiles (
    id,
    user_id,
    email,
    full_name,
    college_name,
    role,
    is_verified,
    verification_status,
    onboarding_completed,
    created_at,
    updated_at
)
SELECT 
    id,
    id,
    email,
    'Campus Administrator',
    'Campus Connect Headquarters',
    'admin',
    true,
    'verified',
    true,
    NOW(),
    NOW()
FROM auth.users
WHERE email = 'admin@campusconnect.com'
ON CONFLICT (id) DO UPDATE SET
    role = 'admin',
    is_verified = true,
    verification_status = 'verified',
    onboarding_completed = true,
    updated_at = NOW();

-- 4. Verify that the admin account is successfully created
SELECT 
    p.id, 
    p.full_name, 
    p.email, 
    p.role, 
    p.is_verified, 
    p.verification_status, 
    u.email_confirmed_at
FROM public.profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.email = 'admin@campusconnect.com';
