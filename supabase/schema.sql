-- ==============================================================================
-- CAMPUS CONNECT - PRODUCTION POSTGRESQL / SUPABASE DATABASE SCHEMA
-- "ONE PLATFORM. EVERY CAMPUS. EVERY OPPORTUNITY."
-- ==============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ------------------------------------------------------------------------------
-- 1. COLLEGES TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.colleges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    location TEXT,
    city TEXT,
    state TEXT,
    website TEXT,
    logo_url TEXT,
    is_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for searching colleges
CREATE INDEX IF NOT EXISTS idx_colleges_name ON public.colleges(name);
CREATE INDEX IF NOT EXISTS idx_colleges_city ON public.colleges(city);

-- ------------------------------------------------------------------------------
-- 2. PROFILES TABLE (extends Supabase auth.users)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    college_id UUID REFERENCES public.colleges(id) ON DELETE SET NULL,
    college_name TEXT,
    college_domain TEXT,
    degree TEXT,
    branch TEXT,
    year TEXT,
    graduation_year TEXT,
    bio TEXT,
    avatar_url TEXT,
    college_id_card_url TEXT, -- Strictly private
    preferred_location TEXT,
    preferred_radius_km INTEGER DEFAULT 50,
    city TEXT,
    state TEXT,
    rejection_reason TEXT,
    verification_status TEXT DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected')),
    role TEXT DEFAULT 'student' CHECK (role IN ('student', 'faculty', 'organizer', 'admin')),
    is_verified BOOLEAN DEFAULT false,
    onboarding_completed BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_full_name ON public.profiles(full_name);
CREATE INDEX IF NOT EXISTS idx_profiles_college_name ON public.profiles(college_name);
CREATE INDEX IF NOT EXISTS idx_profiles_branch ON public.profiles(branch);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- ------------------------------------------------------------------------------
-- 3. SKILLS & PROFILE_SKILLS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.skills (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profile_skills (
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    skill_id UUID REFERENCES public.skills(id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, skill_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_skills_profile ON public.profile_skills(profile_id);
CREATE INDEX IF NOT EXISTS idx_profile_skills_skill ON public.profile_skills(skill_id);

-- ------------------------------------------------------------------------------
-- 4. INTERESTS & PROFILE_INTERESTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.interests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.profile_interests (
    profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    interest_id UUID REFERENCES public.interests(id) ON DELETE CASCADE,
    PRIMARY KEY (profile_id, interest_id)
);

CREATE INDEX IF NOT EXISTS idx_profile_interests_profile ON public.profile_interests(profile_id);
CREATE INDEX IF NOT EXISTS idx_profile_interests_interest ON public.profile_interests(interest_id);

-- ------------------------------------------------------------------------------
-- 5. EVENTS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL CHECK (category IN ('TECHNICAL', 'CULTURAL', 'ACADEMIC', 'SPORTS', 'CAREER', 'SOCIAL', 'OTHER')),
    subcategory TEXT,
    organizer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    college_id UUID REFERENCES public.colleges(id) ON DELETE SET NULL,
    event_date DATE NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT,
    registration_deadline TIMESTAMPTZ NOT NULL,
    venue TEXT,
    city TEXT,
    is_online BOOLEAN DEFAULT false,
    meeting_url TEXT,
    poster_url TEXT,
    registration_type TEXT DEFAULT 'internal' CHECK (registration_type IN ('internal', 'external')),
    registration_url TEXT,
    max_participants INTEGER,
    eligibility TEXT DEFAULT 'Open to all students',
    prize_benefits TEXT,
    status TEXT DEFAULT 'published' CHECK (status IN ('draft', 'published', 'cancelled', 'completed')),
    is_featured BOOLEAN DEFAULT false,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_events_title ON public.events(title);
CREATE INDEX IF NOT EXISTS idx_events_category ON public.events(category);
CREATE INDEX IF NOT EXISTS idx_events_event_date ON public.events(event_date);
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events(status);
CREATE INDEX IF NOT EXISTS idx_events_organizer ON public.events(organizer_id);
CREATE INDEX IF NOT EXISTS idx_events_college ON public.events(college_id);

-- ------------------------------------------------------------------------------
-- 6. EVENT REGISTRATIONS (RSVP)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_registrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'registered' CHECK (status IN ('registered', 'attended', 'cancelled')),
    registered_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_event_registration UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_registrations_event ON public.event_registrations(event_id);
CREATE INDEX IF NOT EXISTS idx_registrations_user ON public.event_registrations(user_id);

-- ------------------------------------------------------------------------------
-- 7. EVENT BOOKMARKS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_bookmarks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_event_bookmark UNIQUE (event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.event_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_bookmarks_event ON public.event_bookmarks(event_id);

-- ------------------------------------------------------------------------------
-- 8. EVENT COMMENTS / DISCUSSIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_event ON public.event_comments(event_id);

-- ------------------------------------------------------------------------------
-- 9. NOTIFICATIONS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN (
        'event_published',
        'event_updated',
        'event_cancelled',
        'registration',
        'connection_request',
        'connection_accepted',
        'message',
        'system'
    )),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    related_event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
    related_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, is_read);

-- ------------------------------------------------------------------------------
-- 10. CONNECTIONS TABLE
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'blocked')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_connection_pair UNIQUE (sender_id, receiver_id),
    CONSTRAINT prevent_self_connection CHECK (sender_id <> receiver_id)
);

CREATE INDEX IF NOT EXISTS idx_connections_sender ON public.connections(sender_id);
CREATE INDEX IF NOT EXISTS idx_connections_receiver ON public.connections(receiver_id);
CREATE INDEX IF NOT EXISTS idx_connections_status ON public.connections(status);

-- ------------------------------------------------------------------------------
-- 11. MESSAGES & CONVERSATIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.conversation_members (
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    PRIMARY KEY (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id);

-- ------------------------------------------------------------------------------
-- 12. EVENT REPORTS (ADMIN MODERATION)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.event_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    reason TEXT NOT NULL CHECK (reason IN ('Spam', 'Incorrect information', 'Inappropriate content', 'Fake event', 'Other')),
    details TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_event ON public.event_reports(event_id);
CREATE INDEX IF NOT EXISTS idx_reports_status ON public.event_reports(status);

-- ------------------------------------------------------------------------------
-- 13. PLATFORM ANNOUNCEMENTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_announcements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    author_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

ALTER TABLE public.colleges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_announcements ENABLE ROW LEVEL SECURITY;

-- Colleges: Anyone can view, only admin can insert/update
CREATE POLICY "Colleges are viewable by all authenticated users"
    ON public.colleges FOR SELECT TO authenticated, anon USING (true);

-- Profiles: Public fields viewable by all authenticated users
CREATE POLICY "Public profile fields viewable by everyone"
    ON public.profiles FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY "Users can insert their own profile"
    ON public.profiles FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
    ON public.profiles FOR UPDATE TO authenticated
    USING (auth.uid() = id);

-- Skills & Interests
CREATE POLICY "Skills viewable by all" ON public.skills FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Skills insertable by authenticated" ON public.skills FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Profile skills viewable by all" ON public.profile_skills FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Users can manage their profile skills" ON public.profile_skills FOR ALL TO authenticated USING (auth.uid() = profile_id);

CREATE POLICY "Interests viewable by all" ON public.interests FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Interests insertable by authenticated" ON public.interests FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Profile interests viewable by all" ON public.profile_interests FOR SELECT TO authenticated, anon USING (true);
CREATE POLICY "Users can manage their profile interests" ON public.profile_interests FOR ALL TO authenticated USING (auth.uid() = profile_id);

-- Events: Published viewable by all, drafts only by creator
CREATE POLICY "Events viewable by all"
    ON public.events FOR SELECT TO authenticated, anon
    USING (status = 'published' OR status = 'completed' OR status = 'cancelled' OR organizer_id = auth.uid());

CREATE POLICY "Authenticated users can create events"
    ON public.events FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = organizer_id);

CREATE POLICY "Organizers can update their own events"
    ON public.events FOR UPDATE TO authenticated
    USING (auth.uid() = organizer_id);

CREATE POLICY "Organizers can cancel/delete their own events"
    ON public.events FOR DELETE TO authenticated
    USING (auth.uid() = organizer_id);

-- Event Registrations
CREATE POLICY "Users can view their registrations or organizers can view their event registrations"
    ON public.event_registrations FOR SELECT TO authenticated
    USING (
        auth.uid() = user_id OR 
        EXISTS (SELECT 1 FROM public.events WHERE events.id = event_registrations.event_id AND events.organizer_id = auth.uid())
    );

CREATE POLICY "Users can register for events"
    ON public.event_registrations FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can cancel their own registrations"
    ON public.event_registrations FOR DELETE TO authenticated
    USING (auth.uid() = user_id);

-- Bookmarks
CREATE POLICY "Users can view their own bookmarks"
    ON public.event_bookmarks FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own bookmarks"
    ON public.event_bookmarks FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own bookmarks"
    ON public.event_bookmarks FOR DELETE TO authenticated
    USING (auth.uid() = user_id);

-- Comments
CREATE POLICY "Comments viewable by all"
    ON public.event_comments FOR SELECT TO authenticated, anon USING (true);

CREATE POLICY "Authenticated users can comment"
    ON public.event_comments FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own comments"
    ON public.event_comments FOR DELETE TO authenticated
    USING (auth.uid() = user_id);

-- Notifications: Only receiver can view and update
CREATE POLICY "Users can view their own notifications"
    ON public.notifications FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications"
    ON public.notifications FOR UPDATE TO authenticated
    USING (auth.uid() = user_id);

-- Connections
CREATE POLICY "Users can view connections they are involved in"
    ON public.connections FOR SELECT TO authenticated
    USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY "Users can create connection requests"
    ON public.connections FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = sender_id);

CREATE POLICY "Users can update connection status where they are recipient or sender"
    ON public.connections FOR UPDATE TO authenticated
    USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

-- Conversations & Members & Messages
CREATE POLICY "Members can view conversations"
    ON public.conversations FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = conversations.id AND user_id = auth.uid()));

CREATE POLICY "Authenticated users can create conversations"
    ON public.conversations FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Members can update conversations"
    ON public.conversations FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = conversations.id AND user_id = auth.uid()));

CREATE POLICY "Members can view conversation members"
    ON public.conversation_members FOR SELECT TO authenticated
    USING (user_id = auth.uid() OR true);

CREATE POLICY "Authenticated users can insert conversation members"
    ON public.conversation_members FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Members can view messages"
    ON public.messages FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()));

CREATE POLICY "Members can send messages"
    ON public.messages FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = sender_id AND EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()));

CREATE POLICY "Members can update messages"
    ON public.messages FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.conversation_members WHERE conversation_id = messages.conversation_id AND user_id = auth.uid()));

-- Reports
CREATE POLICY "Authenticated users can report events"
    ON public.event_reports FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admin can view all reports"
    ON public.event_reports FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'));

-- Platform Announcements
CREATE POLICY "Announcements viewable by all"
    ON public.platform_announcements FOR SELECT TO authenticated, anon USING (true);

-- ------------------------------------------------------------------------------
-- STORAGE BUCKETS SETUP (Execute in Supabase Storage SQL Editor)
-- ------------------------------------------------------------------------------
-- INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT DO NOTHING;
-- INSERT INTO storage.buckets (id, name, public) VALUES ('event-posters', 'event-posters', true) ON CONFLICT DO NOTHING;
-- INSERT INTO storage.buckets (id, name, public) VALUES ('college-documents', 'college-documents', false) ON CONFLICT DO NOTHING;

-- ------------------------------------------------------------------------------
-- AUTOMATIC PROFILE TRIGGER ON AUTH.USERS SIGNUP
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
    INSERT INTO public.profiles (
        id,
        user_id,
        email,
        full_name,
        role,
        avatar_url,
        created_at,
        updated_at
    )
    VALUES (
        new.id,
        new.id,
        new.email,
        COALESCE(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
        'student',
        COALESCE(new.raw_user_meta_data->>'avatar_url', ''),
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger definition
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ------------------------------------------------------------------------------
-- REALTIME REPLICATION CONFIGURATION
-- ------------------------------------------------------------------------------
-- Enable replication for realtime publications
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_registrations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.connections;
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
