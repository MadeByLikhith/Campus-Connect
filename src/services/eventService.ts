import { Event, EventCategory, EventComment, EventRegistration, EventReport, Profile } from '../types';
import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';
import { genId, hydrateEvent, loadOfflineDB, saveOfflineDB } from '../lib/offlineStore';

export interface EventFilterOptions {
  category?: EventCategory | 'ALL';
  searchQuery?: string;
  collegeId?: string;
  city?: string;
  isOnline?: boolean | null;
  status?: string;
  sortBy?: 'upcoming' | 'recent' | 'trending';
  onlyMyRsvps?: boolean;
  onlySaved?: boolean;
  userId?: string;
  page?: number;
  pageSize?: number;
}

export const eventService = {
  /**
   * Fetch events with filters and real database records
   */
  async getEvents(options: EventFilterOptions = {}): Promise<{ events: Event[]; total: number }> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const {
        category = 'ALL',
        searchQuery = '',
        collegeId,
        city,
        isOnline,
        status = 'published',
        sortBy = 'upcoming',
        onlyMyRsvps = false,
        onlySaved = false,
        userId,
        page = 1,
        pageSize = 20,
      } = options;

      let list = db.events.map(e => hydrateEvent(db, e, userId));
      if (status && status !== 'all') list = list.filter(e => e.status === status);
      if (onlyMyRsvps && userId) list = list.filter(e => e.is_registered);
      if (onlySaved && userId) list = list.filter(e => e.is_bookmarked);
      if (category && category !== 'ALL') list = list.filter(e => e.category === category);
      if (collegeId && collegeId !== 'all') list = list.filter(e => e.college_id === collegeId);
      if (city) list = list.filter(e => (e.city || '').toLowerCase().includes(city.toLowerCase()));
      if (isOnline !== undefined && isOnline !== null) list = list.filter(e => e.is_online === isOnline);
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        list = list.filter(e =>
          [e.title, e.description, e.venue].some(v => (v || '').toLowerCase().includes(q))
        );
      }
      if (sortBy === 'upcoming') {
        list.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
      } else if (sortBy === 'trending') {
        list.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
      } else {
        list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      }
      const from = (page - 1) * pageSize;
      return { events: list.slice(from, from + pageSize), total: list.length };
    }

    const {
      category = 'ALL',
      searchQuery = '',
      collegeId,
      city,
      isOnline,
      status = 'published',
      sortBy = 'upcoming',
      onlyMyRsvps = false,
      onlySaved = false,
      userId,
      page = 1,
      pageSize = 20,
    } = options;

    try {
      // 1. If onlyMyRsvps is requested, find the event IDs the user registered for
      let registeredEventIds: string[] | null = null;
      if (onlyMyRsvps && userId) {
        const { data: regData } = await supabase
          .from('event_registrations')
          .select('event_id')
          .eq('user_id', userId)
          .eq('status', 'registered');
        registeredEventIds = regData?.map(r => r.event_id) || [];
        if (registeredEventIds.length === 0) {
          return { events: [], total: 0 };
        }
      }

      // 2. If onlySaved is requested, find the event IDs the user bookmarked
      let bookmarkedEventIds: string[] | null = null;
      if (onlySaved && userId) {
        const { data: bmData } = await supabase
          .from('event_bookmarks')
          .select('event_id')
          .eq('user_id', userId);
        bookmarkedEventIds = bmData?.map(b => b.event_id) || [];
        if (bookmarkedEventIds.length === 0) {
          return { events: [], total: 0 };
        }
      }

      let query = supabase
        .from('events')
        .select('*, organizer:profiles(*), college:colleges(*)', { count: 'exact' });

      // Status filter
      if (status && status !== 'all') {
        query = query.eq('status', status);
      }

      // Registered filter
      if (registeredEventIds) {
        query = query.in('id', registeredEventIds);
      }

      // Bookmarked filter
      if (bookmarkedEventIds) {
        query = query.in('id', bookmarkedEventIds);
      }

      // Category filter
      if (category && category !== 'ALL') {
        query = query.eq('category', category);
      }

      // College filter
      if (collegeId && collegeId !== 'all') {
        query = query.eq('college_id', collegeId);
      }

      // City filter
      if (city) {
        query = query.ilike('city', `%${city}%`);
      }

      // Online / Offline filter
      if (isOnline !== undefined && isOnline !== null) {
        query = query.eq('is_online', isOnline);
      }

      // Search query (title or description)
      if (searchQuery.trim()) {
        const q = searchQuery.trim();
        query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%,venue.ilike.%${q}%`);
      }

      // Sort
      if (sortBy === 'upcoming') {
        query = query.order('event_date', { ascending: true });
      } else if (sortBy === 'trending') {
        query = query.order('view_count', { ascending: false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      // Pagination
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      query = query.range(from, to);

      const { data: rawEvents, count, error } = await query;
      if (error) throw error;

      if (!rawEvents || rawEvents.length === 0) {
        return { events: [], total: 0 };
      }

      const eventIds = rawEvents.map(e => e.id);

      // Fetch registration counts for these events
      const { data: allRegs } = await supabase
        .from('event_registrations')
        .select('event_id, user_id, status')
        .in('event_id', eventIds)
        .eq('status', 'registered');

      // Fetch user's bookmarks for these events if userId provided
      let userBookmarksSet = new Set<string>();
      if (userId) {
        const { data: bms } = await supabase
          .from('event_bookmarks')
          .select('event_id')
          .eq('user_id', userId)
          .in('event_id', eventIds);
        userBookmarksSet = new Set(bms?.map(b => b.event_id) || []);
      }

      // Count registrations per event
      const regCountMap: Record<string, number> = {};
      const userRegSet = new Set<string>();

      (allRegs || []).forEach(r => {
        regCountMap[r.event_id] = (regCountMap[r.event_id] || 0) + 1;
        if (userId && r.user_id === userId) {
          userRegSet.add(r.event_id);
        }
      });

      const events: Event[] = rawEvents.map(e => ({
        ...e,
        registration_count: regCountMap[e.id] || 0,
        is_registered: userRegSet.has(e.id),
        is_bookmarked: userBookmarksSet.has(e.id),
      }));

      return { events, total: count || events.length };
    } catch (err) {
      console.error('Error fetching events from Supabase:', err);
      return { events: [], total: 0 };
    }
  },

  /**
   * Get single event by ID with full details
   */
  async getEventById(id: string, currentUserId?: string): Promise<Event | null> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const evt = db.events.find(e => e.id === id);
      if (!evt) return null;
      evt.view_count = (evt.view_count || 0) + 1;
      saveOfflineDB(db);
      return hydrateEvent(db, evt, currentUserId);
    }

    try {
      const { data: evt, error } = await supabase
        .from('events')
        .select('*, organizer:profiles(*), college:colleges(*)')
        .eq('id', id)
        .single();

      if (error || !evt) return null;

      // Count registrations
      const { count: regCount } = await supabase
        .from('event_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', id)
        .eq('status', 'registered');

      // Check current user's registration
      let isRegistered = false;
      let isBookmarked = false;

      if (currentUserId) {
        const [regCheck, bmCheck] = await Promise.all([
          supabase
            .from('event_registrations')
            .select('id')
            .eq('event_id', id)
            .eq('user_id', currentUserId)
            .eq('status', 'registered')
            .maybeSingle(),
          supabase
            .from('event_bookmarks')
            .select('id')
            .eq('event_id', id)
            .eq('user_id', currentUserId)
            .maybeSingle(),
        ]);

        isRegistered = Boolean(regCheck.data);
        isBookmarked = Boolean(bmCheck.data);
      }

      // Increment view count asynchronously
      try {
        await supabase
          .from('events')
          .update({ view_count: (evt.view_count || 0) + 1 })
          .eq('id', id);
      } catch {}

      return {
        ...evt,
        registration_count: regCount || 0,
        is_registered: isRegistered,
        is_bookmarked: isBookmarked,
      } as Event;
    } catch (err) {
      console.error('Error fetching event by ID:', err);
      return null;
    }
  },

  /**
   * Discover campus events matching a student's configured interests
   */
  async getEventsMatchingInterests(interests: string[], limit = 6): Promise<Event[]> {
    if (!interests || interests.length === 0) return [];
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const terms = interests.map(i => i.trim().toLowerCase()).filter(Boolean);
      return db.events
        .filter(e => e.status === 'published')
        .filter(e =>
          terms.some(t => [e.title, e.description, e.subcategory].some(v => (v || '').toLowerCase().includes(t)))
        )
        .sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime())
        .slice(0, limit)
        .map(e => hydrateEvent(db, e));
    }

    try {
      const conditions = interests
        .map(i => i.trim())
        .filter(Boolean)
        .flatMap(i => [
          `title.ilike.%${i}%`,
          `description.ilike.%${i}%`,
          `subcategory.ilike.%${i}%`,
        ]);

      if (conditions.length === 0) return [];

      const { data, error } = await supabase
        .from('events')
        .select('*, organizer:profiles(*), college:colleges(*)')
        .eq('status', 'published')
        .or(conditions.join(','))
        .order('event_date', { ascending: true })
        .limit(limit);

      if (error) throw error;
      return (data || []) as Event[];
    } catch (err) {
      console.warn('Error fetching interest-matched events:', err);
      return [];
    }
  },

  /**
   * Create new event in Supabase
   */
  async createEvent(
    eventData: Omit<Event, 'id' | 'view_count' | 'created_at' | 'organizer_id' | 'is_featured'> & {
      organizer_id?: string;
      is_featured?: boolean;
    },
    organizerId?: string
  ): Promise<Event> {
    const actualOrganizerId = organizerId || eventData.organizer_id;
    if (!actualOrganizerId) throw new Error('Organizer ID is required to create an event.');

    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const organizerProfile = db.profiles.find(p => p.id === actualOrganizerId);
      if (
        eventData.status === 'published' &&
        organizerProfile?.role !== 'admin' &&
        organizerProfile?.verification_status !== 'verified' &&
        organizerProfile?.verification_status !== 'approved' &&
        !organizerProfile?.is_verified
      ) {
        throw new Error(
          'Student Verification Pending: Only verified students and faculty organizers can publish campus events.'
        );
      }
      const now = new Date().toISOString();
      const created: Event = {
        ...eventData,
        id: genId('evt'),
        organizer_id: actualOrganizerId,
        is_featured: false,
        view_count: 0,
        status: eventData.status || 'published',
        created_at: now,
        updated_at: now,
      };
      db.events.unshift(created);
      saveOfflineDB(db);
      const hydrated = hydrateEvent(db, created, actualOrganizerId);
      broadcastRealtimeEvent('event_created', hydrated);
      return hydrated;
    }

    // 1. Verification check: only verified/approved users or admins can publish
    const { data: organizerProfile } = await supabase
      .from('profiles')
      .select('verification_status, is_verified, role')
      .eq('id', actualOrganizerId)
      .single();

    if (
      eventData.status === 'published' &&
      organizerProfile?.role !== 'admin' &&
      organizerProfile?.verification_status !== 'verified' &&
      organizerProfile?.verification_status !== 'approved' &&
      !organizerProfile?.is_verified
    ) {
      throw new Error(
        'Student Verification Pending: Only verified students and faculty organizers can publish campus events. Your profile verification is currently pending review.'
      );
    }

    const newEventPayload: any = {
      title: eventData.title.trim(),
      description: eventData.description.trim(),
      category: eventData.category,
      subcategory: eventData.subcategory || null,
      organizer_id: actualOrganizerId,
      college_id: eventData.college_id || null,
      event_date: eventData.event_date,
      start_time: eventData.start_time,
      end_time: eventData.end_time || null,
      registration_deadline: eventData.registration_deadline,
      venue: eventData.venue || null,
      city: eventData.city || null,
      is_online: eventData.is_online,
      meeting_url: eventData.meeting_url || null,
      poster_url: eventData.poster_url || null,
      registration_type: eventData.registration_type || 'internal',
      registration_url: eventData.registration_url || null,
      max_participants: eventData.max_participants || null,
      eligibility: eventData.eligibility || 'Open to all students',
      prize_benefits: eventData.prize_benefits || null,
      status: eventData.status || 'published',
      is_featured: false,
      view_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const { data: createdEvent, error } = await supabase
      .from('events')
      .insert(newEventPayload)
      .select('*, organizer:profiles(*), college:colleges(*)')
      .single();

    if (error) {
      console.error('Error inserting event into Supabase:', error);
      throw error;
    }

    broadcastRealtimeEvent('event_created', createdEvent);
    return createdEvent as Event;
  },

  /**
   * Update existing event
   */
  async updateEvent(eventId: string, updates: Partial<Event>, organizerId: string): Promise<Event> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const idx = db.events.findIndex(e => e.id === eventId);
      if (idx === -1) throw new Error('Event not found.');
      const updated: Event = { ...db.events[idx], ...updates, updated_at: new Date().toISOString() };
      db.events[idx] = updated;
      saveOfflineDB(db);
      const hydrated = hydrateEvent(db, updated, organizerId);
      broadcastRealtimeEvent('event_updated', hydrated);
      return hydrated;
    }

    // Verification check if publishing
    if (updates.status === 'published') {
      const { data: organizerProfile } = await supabase
        .from('profiles')
        .select('verification_status, is_verified, role')
        .eq('id', organizerId)
        .single();

      if (
        organizerProfile?.role !== 'admin' &&
        organizerProfile?.verification_status !== 'verified' &&
        organizerProfile?.verification_status !== 'approved' &&
        !organizerProfile?.is_verified
      ) {
        throw new Error(
          'Student Verification Required: Only verified students and faculty organizers can publish campus events. Your profile verification is currently pending review.'
        );
      }
    }

    const { data: updated, error } = await supabase
      .from('events')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', eventId)
      .eq('organizer_id', organizerId)
      .select('*, organizer:profiles(*), college:colleges(*)')
      .single();

    if (error) throw error;
    broadcastRealtimeEvent('event_updated', updated);
    return updated as Event;
  },

  /**
   * Cancel event
   */
  async cancelEvent(eventId: string, organizerId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const evt = db.events.find(e => e.id === eventId);
      if (!evt) return false;
      evt.status = 'cancelled';
      evt.updated_at = new Date().toISOString();
      saveOfflineDB(db);
      broadcastRealtimeEvent('event_cancelled', { id: eventId });
      return true;
    }

    const { error } = await supabase
      .from('events')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', eventId);

    if (error) throw error;
    broadcastRealtimeEvent('event_cancelled', { id: eventId });
    return true;
  },

  /**
   * Register for Event (RSVP) with strict capacity check
   */
  async registerForEvent(eventId: string, userId: string): Promise<{ success: boolean; registration?: EventRegistration }> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const evt = db.events.find(e => e.id === eventId);
      if (!evt) throw new Error('Event not found.');
      const existing = db.registrations.find(r => r.event_id === eventId && r.user_id === userId);
      if (existing) {
        existing.status = 'registered';
        saveOfflineDB(db);
        broadcastRealtimeEvent('event_rsvp_changed', { eventId, userId, registered: true });
        return { success: true, registration: existing };
      }
      const reg: EventRegistration = {
        id: genId('reg'),
        event_id: eventId,
        user_id: userId,
        status: 'registered',
        registered_at: new Date().toISOString(),
      };
      db.registrations.push(reg);
      saveOfflineDB(db);
      broadcastRealtimeEvent('event_rsvp_changed', { eventId, userId, registered: true });
      return { success: true, registration: reg };
    }

    // 1. Fetch event capacity and details
    const { data: event, error: eventErr } = await supabase
      .from('events')
      .select('id, title, max_participants, organizer_id, registration_deadline')
      .eq('id', eventId)
      .single();

    if (eventErr || !event) throw new Error('Event not found.');

    // Check deadline
    if (new Date(event.registration_deadline).getTime() < Date.now()) {
      throw new Error('Registration deadline for this event has passed.');
    }

    // Check capacity
    if (event.max_participants) {
      const { count: currentRegs } = await supabase
        .from('event_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .eq('status', 'registered');

      if ((currentRegs || 0) >= event.max_participants) {
        throw new Error('This event has reached its maximum registration capacity.');
      }
    }

    // 2. Insert registration
    const { data: reg, error: regErr } = await supabase
      .from('event_registrations')
      .upsert(
        {
          event_id: eventId,
          user_id: userId,
          status: 'registered',
          registered_at: new Date().toISOString(),
        },
        { onConflict: 'event_id,user_id' }
      )
      .select()
      .single();

    if (regErr) throw regErr;

    // 3. Notify organizer
    if (event.organizer_id && event.organizer_id !== userId) {
      try {
        await supabase.from('notifications').insert({
          user_id: event.organizer_id,
          type: 'registration',
          title: 'New Event Registration! 🎟️',
          message: `A student registered for your event: "${event.title}".`,
          related_event_id: eventId,
          related_user_id: userId,
        });
      } catch (notifErr) {
        console.warn('Could not insert organizer notification:', notifErr);
      }
    }

    broadcastRealtimeEvent('event_rsvp_changed', { eventId, userId, registered: true });
    return { success: true, registration: reg as EventRegistration };
  },

  /**
   * Cancel event RSVP
   */
  async cancelRegistration(eventId: string, userId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      db.registrations = db.registrations.filter(r => !(r.event_id === eventId && r.user_id === userId));
      saveOfflineDB(db);
      broadcastRealtimeEvent('event_rsvp_changed', { eventId, userId, registered: false });
      return true;
    }

    const { error } = await supabase
      .from('event_registrations')
      .delete()
      .eq('event_id', eventId)
      .eq('user_id', userId);

    if (error) throw error;
    broadcastRealtimeEvent('event_rsvp_changed', { eventId, userId, registered: false });
    return true;
  },

  /**
   * RSVP alias for EventDetails and EventCard
   */
  async rsvp(eventId: string, userId: string): Promise<{ success: boolean; message: string }> {
    await this.registerForEvent(eventId, userId);
    return { success: true, message: 'RSVP confirmed! See you at the event.' };
  },

  /**
   * Cancel RSVP alias
   */
  async cancelRsvp(eventId: string, userId: string): Promise<{ success: boolean; message: string }> {
    await this.cancelRegistration(eventId, userId);
    return { success: true, message: 'Registration cancelled.' };
  },

  /**
   * Toggle event bookmark
   */
  async toggleBookmark(eventId: string, userId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const idx = db.bookmarks.findIndex(b => b.event_id === eventId && b.user_id === userId);
      if (idx >= 0) {
        db.bookmarks.splice(idx, 1);
        saveOfflineDB(db);
        return false;
      }
      db.bookmarks.push({ id: genId('bm'), event_id: eventId, user_id: userId, created_at: new Date().toISOString() });
      saveOfflineDB(db);
      return true;
    }

    // Check if exists
    const { data: existing } = await supabase
      .from('event_bookmarks')
      .select('id')
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('event_bookmarks')
        .delete()
        .eq('event_id', eventId)
        .eq('user_id', userId);
      return false;
    } else {
      await supabase
        .from('event_bookmarks')
        .insert({
          event_id: eventId,
          user_id: userId,
          created_at: new Date().toISOString(),
        });
      return true;
    }
  },

  /**
   * Upload Event Poster to Supabase Storage ('event-posters' bucket)
   */
  async uploadPoster(file: File): Promise<string> {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      throw new Error('Please upload an image file (JPG, PNG, or WebP).');
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Poster image must be under 5MB.');
    }

    if (isSupabaseConfigured) {
      try {
        const ext = file.name.split('.').pop();
        const path = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
        const { error } = await supabase.storage.from('event-posters').upload(path, file, {
          cacheControl: '3600',
          upsert: true,
        });

        if (!error) {
          const { data } = supabase.storage.from('event-posters').getPublicUrl(path);
          return data.publicUrl;
        }
      } catch (err) {
        console.warn('Storage upload failed, using secure data URL fallback:', err);
      }
    }

    // Resilient fallback to Data URL
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  /**
   * Fetch comments for an event
   */
  async getComments(eventId: string): Promise<EventComment[]> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      return db.comments
        .filter(c => c.event_id === eventId)
        .map(c => ({ ...c, user: db.profiles.find(p => p.id === c.user_id) }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    try {
      const { data, error } = await supabase
        .from('event_comments')
        .select('*, user:profiles(*)')
        .eq('event_id', eventId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as EventComment[];
    } catch (err) {
      console.error('Error fetching comments:', err);
      return [];
    }
  },

  /**
   * Add comment to event
   */
  async addComment(eventId: string, userId: string, content: string): Promise<EventComment> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const comment: EventComment = {
        id: genId('cmt'),
        event_id: eventId,
        user_id: userId,
        content: content.trim(),
        created_at: new Date().toISOString(),
        user: db.profiles.find(p => p.id === userId),
      };
      db.comments.unshift(comment);
      saveOfflineDB(db);
      broadcastRealtimeEvent('event_comment_added', comment);
      return comment;
    }

    const { data, error } = await supabase
      .from('event_comments')
      .insert({
        event_id: eventId,
        user_id: userId,
        content: content.trim(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select('*, user:profiles(*)')
      .single();

    if (error) throw error;
    broadcastRealtimeEvent('event_comment_added', data);
    return data as EventComment;
  },

  /**
   * Delete comment
   */
  async deleteComment(commentId: string, userId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      db.comments = db.comments.filter(c => !(c.id === commentId && c.user_id === userId));
      saveOfflineDB(db);
      return true;
    }

    const { error } = await supabase
      .from('event_comments')
      .delete()
      .eq('id', commentId)
      .eq('user_id', userId);

    if (error) throw error;
    return true;
  },

  /**
   * Submit event report for moderation
   */
  async reportEvent(
    dataOrEventId: { event_id: string; reporter_id: string; reason: any; details?: string } | string,
    reporterId?: string,
    reason?: any,
    details?: string
  ): Promise<EventReport> {
    const payload = typeof dataOrEventId === 'object'
      ? dataOrEventId
      : { event_id: dataOrEventId, reporter_id: reporterId!, reason: reason!, details };

    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const report: EventReport = {
        id: genId('rep'),
        event_id: payload.event_id,
        reporter_id: payload.reporter_id,
        reason: payload.reason,
        details: payload.details,
        status: 'pending',
        created_at: new Date().toISOString(),
      };
      db.reports.unshift(report);
      saveOfflineDB(db);
      return report;
    }

    const { data, error } = await supabase
      .from('event_reports')
      .insert({
        event_id: payload.event_id,
        reporter_id: payload.reporter_id,
        reason: payload.reason,
        details: payload.details || null,
        status: 'pending',
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data as EventReport;
  },

  /**
   * Get total confirmed events attended count for a student
   * Strictly counts records where status === 'attended'
   */
  async getUserEventsAttendedCount(userId: string): Promise<number> {
    if (!userId) return 0;
    if (!isSupabaseConfigured) {
      return loadOfflineDB().registrations.filter(r => r.user_id === userId && r.status === 'attended').length;
    }

    try {
      const { count, error } = await supabase
        .from('event_registrations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('status', 'attended');

      if (error) throw error;
      return count || 0;
    } catch (err) {
      console.warn('Error fetching attended count:', err);
      return 0;
    }
  },

  /**
   * Get upcoming registered events for a student (status = 'registered')
   */
  async getUserUpcomingRegistrations(userId: string): Promise<EventRegistration[]> {
    if (!userId) return [];
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      return db.registrations
        .filter(r => r.user_id === userId && r.status === 'registered')
        .map(r => {
          const evt = db.events.find(e => e.id === r.event_id);
          return { ...r, event: evt ? hydrateEvent(db, evt, userId) : undefined };
        });
    }

    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('*, event:events(*, college:colleges(*), organizer:profiles(*))')
        .eq('user_id', userId)
        .eq('status', 'registered')
        .order('registered_at', { ascending: false });

      if (error) throw error;
      return (data || []) as EventRegistration[];
    } catch (err) {
      console.error('Error fetching upcoming registrations:', err);
      return [];
    }
  },

  /**
   * Get confirmed attended events history for a student (status = 'attended')
   */
  async getUserAttendedEvents(userId: string): Promise<EventRegistration[]> {
    if (!userId) return [];
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      return db.registrations
        .filter(r => r.user_id === userId && r.status === 'attended')
        .map(r => {
          const evt = db.events.find(e => e.id === r.event_id);
          return { ...r, event: evt ? hydrateEvent(db, evt, userId) : undefined };
        });
    }

    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('*, event:events(*, college:colleges(*), organizer:profiles(*))')
        .eq('user_id', userId)
        .eq('status', 'attended')
        .order('attended_at', { ascending: false });

      if (error) throw error;
      return (data || []) as EventRegistration[];
    } catch (err) {
      console.error('Error fetching attended events:', err);
      return [];
    }
  },

  /**
   * Get all registered attendees for an event (for organizers and admins)
   */
  async getEventAttendees(eventId: string): Promise<EventRegistration[]> {
    if (!eventId) return [];
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      return db.registrations
        .filter(r => r.event_id === eventId)
        .map(r => ({ ...r, user: db.profiles.find(p => p.id === r.user_id) }));
    }

    try {
      const { data, error } = await supabase
        .from('event_registrations')
        .select('*, user:profiles(*)')
        .eq('event_id', eventId)
        .order('registered_at', { ascending: false });

      if (error) throw error;
      return (data || []) as EventRegistration[];
    } catch (err) {
      console.error('Error fetching event attendees:', err);
      return [];
    }
  },

  /**
   * Organizer / Admin marks attendee status: 'attended' | 'no_show' | 'registered'
   */
  async markAttendeeStatus(
    eventId: string,
    userId: string,
    status: 'attended' | 'no_show' | 'registered',
    organizerId: string
  ): Promise<EventRegistration> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const reg = db.registrations.find(r => r.event_id === eventId && r.user_id === userId);
      if (!reg) throw new Error('Registration not found.');
      reg.status = status;
      reg.attended_at = status === 'attended' ? new Date().toISOString() : undefined;
      saveOfflineDB(db);
      broadcastRealtimeEvent('event_attendance_changed', {
        eventId,
        userId,
        status,
        attendedAt: reg.attended_at || null,
      });
      return { ...reg, user: db.profiles.find(p => p.id === userId) };
    }

    // 1. Verify caller has rights to manage attendance (organizer or admin)
    const { data: event, error: evtErr } = await supabase
      .from('events')
      .select('id, title, organizer_id')
      .eq('id', eventId)
      .single();

    if (evtErr || !event) throw new Error('Event not found.');

    const { data: callerProfile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', organizerId)
      .single();

    const isOrganizer = event.organizer_id === organizerId;
    const isAdmin = callerProfile?.role === 'admin';

    if (!isOrganizer && !isAdmin) {
      throw new Error('Unauthorized: Only event organizers or administrators can mark attendance.');
    }

    // 2. Update registration status
    const attendedAt = status === 'attended' ? new Date().toISOString() : null;

    const { data: updatedReg, error: updateErr } = await supabase
      .from('event_registrations')
      .update({
        status,
        attended_at: attendedAt,
      })
      .eq('event_id', eventId)
      .eq('user_id', userId)
      .select('*, user:profiles(*)')
      .single();

    if (updateErr) throw updateErr;

    // 3. If marked attended, dispatch a celebratory notification to the student
    if (status === 'attended') {
      try {
        await supabase.from('notifications').insert({
          user_id: userId,
          type: 'event_attendance',
          title: 'Attendance Confirmed! 🏆',
          message: `Your attendance for "${event.title}" has been verified by the organizer. It is now recorded on your student profile!`,
          related_event_id: eventId,
        });
      } catch (notifErr) {
        console.warn('Could not insert attendance notification:', notifErr);
      }
    }

    // 4. Realtime broadcast
    broadcastRealtimeEvent('event_attendance_changed', {
      eventId,
      userId,
      status,
      attendedAt,
    });

    return updatedReg as EventRegistration;
  },
};
