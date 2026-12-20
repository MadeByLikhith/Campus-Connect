-- ==============================================================================
-- CAMPUS CONNECT - DELETE USER ACCOUNT RPC & ROW LEVEL SECURITY POLICY
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. Ensure authenticated users have DELETE permission on public.profiles
DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;
CREATE POLICY "Users can delete their own profile"
    ON public.profiles FOR DELETE TO authenticated
    USING (auth.uid() = id);

-- 2. Create RPC function to completely delete account from auth.users
-- This allows an authenticated user to invoke deletion of their own Supabase Auth record,
-- which automatically cascades to public.profiles and all linked records.
CREATE OR REPLACE FUNCTION delete_user_account()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_user_id UUID;
BEGIN
    -- Get current authenticated caller ID
    v_user_id := auth.uid();
    
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    -- Clean up profile and cascading records explicitly first
    DELETE FROM public.student_verifications WHERE user_id = v_user_id;
    DELETE FROM public.profile_certificates WHERE user_id = v_user_id;
    DELETE FROM public.event_registrations WHERE user_id = v_user_id;
    DELETE FROM public.event_bookmarks WHERE user_id = v_user_id;
    DELETE FROM public.event_comments WHERE user_id = v_user_id;
    DELETE FROM public.notifications WHERE user_id = v_user_id;
    DELETE FROM public.connections WHERE sender_id = v_user_id OR receiver_id = v_user_id;
    DELETE FROM public.profile_skills WHERE profile_id = v_user_id;
    DELETE FROM public.profile_interests WHERE profile_id = v_user_id;
    DELETE FROM public.events WHERE organizer_id = v_user_id;
    DELETE FROM public.profiles WHERE id = v_user_id;

    -- Delete auth user from auth.users (requires SECURITY DEFINER)
    DELETE FROM auth.users WHERE id = v_user_id;

    RETURN true;
EXCEPTION
    WHEN OTHERS THEN
        RAISE;
END;
$$;

-- 3. Grant execute permission on the RPC function to authenticated users
GRANT EXECUTE ON FUNCTION delete_user_account() TO authenticated;
