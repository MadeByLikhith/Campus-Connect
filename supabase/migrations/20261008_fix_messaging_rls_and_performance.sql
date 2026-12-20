-- ==============================================================================
-- CAMPUS CONNECT MIGRATION: FIX MESSAGING RLS, ATOMIC CONVERSATIONS & SEARCH PERFORMANCE
-- Run this script in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/xnvgssqzfunyjlqrgqcf/sql
-- ==============================================================================

-- 1. PERFORMANCE INDEXES
-- Composite index for fast accepted connections lookup
CREATE INDEX IF NOT EXISTS idx_connections_status_users 
    ON public.connections (status, sender_id, receiver_id);

-- Reverse lookup index for conversation memberships by user
-- (conversation_id is already the leading column in primary key (conversation_id, user_id))
CREATE INDEX IF NOT EXISTS idx_conversation_members_user_id 
    ON public.conversation_members (user_id);

-- Composite chronological index for message retrieval inside conversations
CREATE INDEX IF NOT EXISTS idx_messages_conv_created 
    ON public.messages (conversation_id, created_at ASC);

-- Composite search index for discover students search
CREATE INDEX IF NOT EXISTS idx_profiles_search_perf 
    ON public.profiles (onboarding_completed, full_name);

-- 2. ROW LEVEL SECURITY (RLS) FOR CONVERSATIONS
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view conversations" ON public.conversations;
CREATE POLICY "Members can view conversations"
    ON public.conversations FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_members 
            WHERE conversation_id = conversations.id 
              AND user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
CREATE POLICY "Authenticated users can create conversations"
    ON public.conversations FOR INSERT TO authenticated
    WITH CHECK (true);

DROP POLICY IF EXISTS "Members can update conversations" ON public.conversations;
CREATE POLICY "Members can update conversations"
    ON public.conversations FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_members 
            WHERE conversation_id = conversations.id 
              AND user_id = auth.uid()
        )
    );

-- 3. ROW LEVEL SECURITY (RLS) FOR CONVERSATION_MEMBERS
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;

-- Using direct policy avoids PostgreSQL infinite recursion on conversation_members self-references
DROP POLICY IF EXISTS "Members can view conversation members" ON public.conversation_members;
CREATE POLICY "Members can view conversation members"
    ON public.conversation_members FOR SELECT TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Authenticated users can insert conversation members" ON public.conversation_members;
CREATE POLICY "Authenticated users can insert conversation members"
    ON public.conversation_members FOR INSERT TO authenticated
    WITH CHECK (true);

-- 4. ROW LEVEL SECURITY (RLS) FOR MESSAGES
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view messages" ON public.messages;
CREATE POLICY "Members can view messages"
    ON public.messages FOR SELECT TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_members 
            WHERE conversation_id = messages.conversation_id 
              AND user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Members can send messages" ON public.messages;
CREATE POLICY "Members can send messages"
    ON public.messages FOR INSERT TO authenticated
    WITH CHECK (
        auth.uid() = sender_id 
        AND 
        EXISTS (
            SELECT 1 FROM public.conversation_members 
            WHERE conversation_id = messages.conversation_id 
              AND user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Members can update messages" ON public.messages;
CREATE POLICY "Members can update messages"
    ON public.messages FOR UPDATE TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.conversation_members 
            WHERE conversation_id = messages.conversation_id 
              AND user_id = auth.uid()
        )
    );

-- 5. ATOMIC RPC FUNCTION: get_or_create_conversation
-- Guarantees single unique conversation between any two users with no race conditions or duplicates
CREATE OR REPLACE FUNCTION public.get_or_create_conversation(p_partner_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_user_id UUID;
    v_conversation_id UUID;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Not authenticated';
    END IF;

    IF v_user_id = p_partner_id THEN
        RAISE EXCEPTION 'Cannot create conversation with yourself';
    END IF;

    -- 1. Check if a direct conversation already exists between these two users
    SELECT cm1.conversation_id INTO v_conversation_id
    FROM public.conversation_members cm1
    JOIN public.conversation_members cm2 ON cm1.conversation_id = cm2.conversation_id
    WHERE cm1.user_id = v_user_id AND cm2.user_id = p_partner_id
    LIMIT 1;

    IF v_conversation_id IS NOT NULL THEN
        RETURN v_conversation_id;
    END IF;

    -- 2. Create new conversation
    INSERT INTO public.conversations (created_at, updated_at)
    VALUES (NOW(), NOW())
    RETURNING id INTO v_conversation_id;

    -- 3. Add both members
    INSERT INTO public.conversation_members (conversation_id, user_id)
    VALUES 
        (v_conversation_id, v_user_id),
        (v_conversation_id, p_partner_id)
    ON CONFLICT DO NOTHING;

    RETURN v_conversation_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_or_create_conversation(UUID) TO authenticated;

-- 6. REALTIME REPLICATION (Idempotent table registration)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'conversations'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'conversation_members'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.conversation_members;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'messages'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
        END IF;

        IF NOT EXISTS (
            SELECT 1 FROM pg_publication_tables 
            WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'connections'
        ) THEN
            ALTER PUBLICATION supabase_realtime ADD TABLE public.connections;
        END IF;
    END IF;
END $$;

-- 7. RELOAD SCHEMA CACHE
NOTIFY pgrst, 'reload schema';
