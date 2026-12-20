import { 
  College, Event, Profile, Skill, Interest, Notification, Connection, 
  Message, Conversation, EventRegistration, EventBookmark, EventComment, EventReport, PlatformAnnouncement 
} from '../types';
import { 
  INITIAL_COLLEGES, INITIAL_PROFILES, INITIAL_EVENTS, 
  INITIAL_SKILLS, INITIAL_INTERESTS 
} from '../lib/localDb';
import { broadcastRealtimeEvent } from '../lib/supabase';

const STORAGE_KEYS = {
  PROFILES: 'campus_connect_profiles_v1',
  EVENTS: 'campus_connect_events_v1',
  COLLEGES: 'campus_connect_colleges_v1',
  REGISTRATIONS: 'campus_connect_registrations_v1',
  BOOKMARKS: 'campus_connect_bookmarks_v1',
  NOTIFICATIONS: 'campus_connect_notifications_v1',
  CONNECTIONS: 'campus_connect_connections_v1',
  CONVERSATIONS: 'campus_connect_conversations_v1',
  MESSAGES: 'campus_connect_messages_v1',
  COMMENTS: 'campus_connect_comments_v1',
  REPORTS: 'campus_connect_reports_v1',
  ANNOUNCEMENTS: 'campus_connect_announcements_v1',
  CURRENT_USER: 'campus_connect_session_v1',
  UNVERIFIED_USERS: 'campus_connect_unverified_v1',
};

function getStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(defaultValue));
      return defaultValue;
    }
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

function setStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.error(`Error saving to localStorage ${key}:`, e);
  }
}

// Initialize seed data if not present
export function initLocalDatabase() {
  getStorage(STORAGE_KEYS.COLLEGES, INITIAL_COLLEGES);
  getStorage(STORAGE_KEYS.PROFILES, INITIAL_PROFILES);
  getStorage(STORAGE_KEYS.EVENTS, INITIAL_EVENTS);
  getStorage(STORAGE_KEYS.REGISTRATIONS, [
    { id: 'reg-1', event_id: 'evt-1', user_id: 'usr-1', status: 'registered', registered_at: new Date().toISOString() },
    { id: 'reg-2', event_id: 'evt-2', user_id: 'usr-3', status: 'registered', registered_at: new Date().toISOString() },
  ] as EventRegistration[]);
  getStorage(STORAGE_KEYS.BOOKMARKS, [
    { id: 'bm-1', event_id: 'evt-1', user_id: 'usr-1', created_at: new Date().toISOString() }
  ] as EventBookmark[]);
  getStorage(STORAGE_KEYS.CONNECTIONS, [
    {
      id: 'conn-1',
      sender_id: 'usr-1',
      receiver_id: 'usr-admin',
      status: 'accepted',
      created_at: new Date(Date.now() - 5 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: 'conn-2',
      sender_id: 'usr-2',
      receiver_id: 'usr-admin',
      status: 'pending',
      created_at: new Date(Date.now() - 1 * 24 * 3600 * 1000).toISOString(),
    }
  ] as Connection[]);
  getStorage(STORAGE_KEYS.NOTIFICATIONS, [
    {
      id: 'notif-1',
      user_id: 'usr-admin',
      type: 'connection_request',
      title: 'New Connection Request',
      message: 'Ananya Sharma from IIT Madras sent you a connection request.',
      related_user_id: 'usr-2',
      is_read: false,
      created_at: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 'notif-2',
      user_id: 'usr-admin',
      type: 'event_published',
      title: 'Recommended Event: Smart Campus AI Hackathon',
      message: 'A new hackathon matching your interest in Startups & AI has been published!',
      related_event_id: 'evt-1',
      is_read: false,
      created_at: new Date(Date.now() - 10 * 3600 * 1000).toISOString(),
    }
  ] as Notification[]);
  getStorage(STORAGE_KEYS.COMMENTS, [
    {
      id: 'comm-1',
      event_id: 'evt-1',
      user_id: 'usr-1',
      content: 'Is there a restriction on team size? Can we form a team with students from different colleges?',
      created_at: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
    },
    {
      id: 'comm-2',
      event_id: 'evt-1',
      user_id: 'usr-admin',
      content: 'Yes! Cross-college teams are welcome. Team sizes are 2 to 4 members.',
      created_at: new Date(Date.now() - 8 * 3600 * 1000).toISOString(),
    }
  ] as EventComment[]);
}

export const dbStore = {
  // COLLEGES
  getColleges(): College[] {
    return getStorage<College[]>(STORAGE_KEYS.COLLEGES, INITIAL_COLLEGES);
  },
  getCollegeById(id: string): College | undefined {
    return this.getColleges().find(c => c.id === id);
  },
  addCollege(college: Partial<College>): College {
    const colleges = this.getColleges();
    const newCollege: College = {
      id: `col-${Date.now()}`,
      name: college.name || 'New College',
      location: college.location || '',
      city: college.city || '',
      state: college.state || '',
      website: college.website || '',
      logo_url: college.logo_url || '',
      is_verified: false,
      created_at: new Date().toISOString(),
    };
    colleges.push(newCollege);
    setStorage(STORAGE_KEYS.COLLEGES, colleges);
    return newCollege;
  },
  verifyCollege(collegeId: string, isVerified: boolean): void {
    const colleges = this.getColleges();
    const idx = colleges.findIndex(c => c.id === collegeId);
    if (idx !== -1) {
      colleges[idx].is_verified = isVerified;
      setStorage(STORAGE_KEYS.COLLEGES, colleges);
    }
  },

  // PROFILES
  getProfiles(): Profile[] {
    return getStorage<Profile[]>(STORAGE_KEYS.PROFILES, INITIAL_PROFILES);
  },
  getProfileById(id: string): Profile | undefined {
    return this.getProfiles().find(p => p.id === id);
  },
  saveProfile(profile: Profile): void {
    const profiles = this.getProfiles();
    const index = profiles.findIndex(p => p.id === profile.id);
    if (index >= 0) {
      profiles[index] = { ...profiles[index], ...profile, updated_at: new Date().toISOString() };
    } else {
      profiles.push({ ...profile, created_at: new Date().toISOString() });
    }
    setStorage(STORAGE_KEYS.PROFILES, profiles);
    broadcastRealtimeEvent('profile_updated', profile);
  },
  verifyStudent(userId: string, status: 'verified' | 'rejected'): void {
    const profile = this.getProfileById(userId);
    if (profile) {
      profile.verification_status = status;
      profile.is_verified = status === 'verified';
      this.saveProfile(profile);

      // Create notification
      this.addNotification({
        user_id: userId,
        type: 'system',
        title: status === 'verified' ? 'Student Verification Approved!' : 'Student Verification Update',
        message: status === 'verified' 
          ? 'Congratulations! Your student identity has been verified. Your profile now features the Verified Campus badge.' 
          : 'Your student verification could not be approved. Please review your details or re-upload your college ID.',
      });
    }
  },

  // EVENTS
  getEvents(): Event[] {
    const events = getStorage<Event[]>(STORAGE_KEYS.EVENTS, INITIAL_EVENTS);
    const regs = this.getRegistrations();
    const colleges = this.getColleges();
    const profiles = this.getProfiles();

    return events.map(evt => {
      const college = colleges.find(c => c.id === evt.college_id);
      const organizer = profiles.find(p => p.id === evt.organizer_id);
      const count = regs.filter(r => r.event_id === evt.id && r.status === 'registered').length;
      return {
        ...evt,
        college,
        organizer,
        registration_count: (evt.registration_count || 0) + count,
      };
    });
  },
  getEventById(id: string, currentUserId?: string): Event | undefined {
    const events = this.getEvents();
    const evt = events.find(e => e.id === id);
    if (!evt) return undefined;

    if (currentUserId) {
      const isReg = this.isUserRegistered(id, currentUserId);
      const isBm = this.isUserBookmarked(id, currentUserId);
      return { ...evt, is_registered: isReg, is_bookmarked: isBm };
    }
    return evt;
  },
  saveEvent(event: Event): Event {
    const events = getStorage<Event[]>(STORAGE_KEYS.EVENTS, INITIAL_EVENTS);
    const index = events.findIndex(e => e.id === event.id);
    if (index >= 0) {
      events[index] = { ...events[index], ...event, updated_at: new Date().toISOString() };
    } else {
      events.unshift({ ...event, created_at: new Date().toISOString() });
    }
    setStorage(STORAGE_KEYS.EVENTS, events);

    // Broadcast in real-time across tabs/browsers
    broadcastRealtimeEvent('event_published', event);

    // Rule-based smart notification trigger for interested students
    this.triggerSmartEventNotifications(event);

    return event;
  },
  cancelEvent(eventId: string, organizerId: string): boolean {
    const events = getStorage<Event[]>(STORAGE_KEYS.EVENTS, INITIAL_EVENTS);
    const index = events.findIndex(e => e.id === eventId);
    if (index === -1) return false;

    // Check organizer authority
    if (events[index].organizer_id !== organizerId) {
      const profile = this.getProfileById(organizerId);
      if (profile?.role !== 'admin') return false;
    }

    events[index].status = 'cancelled';
    events[index].updated_at = new Date().toISOString();
    setStorage(STORAGE_KEYS.EVENTS, events);

    // Notify registered attendees
    const regs = this.getRegistrations().filter(r => r.event_id === eventId && r.status === 'registered');
    regs.forEach(reg => {
      this.addNotification({
        user_id: reg.user_id,
        type: 'event_cancelled',
        title: `Event Cancelled: ${events[index].title}`,
        message: `The organizer has cancelled "${events[index].title}". We apologize for any inconvenience.`,
        related_event_id: eventId,
      });
    });

    broadcastRealtimeEvent('event_cancelled', { id: eventId });
    return true;
  },
  deleteDraftEvent(eventId: string, organizerId: string): boolean {
    const events = getStorage<Event[]>(STORAGE_KEYS.EVENTS, INITIAL_EVENTS);
    const filtered = events.filter(e => !(e.id === eventId && e.organizer_id === organizerId && e.status === 'draft'));
    setStorage(STORAGE_KEYS.EVENTS, filtered);
    return true;
  },

  // REGISTRATIONS (RSVP)
  getRegistrations(): EventRegistration[] {
    return getStorage<EventRegistration[]>(STORAGE_KEYS.REGISTRATIONS, []);
  },
  isUserRegistered(eventId: string, userId: string): boolean {
    const regs = this.getRegistrations();
    return regs.some(r => r.event_id === eventId && r.user_id === userId && r.status === 'registered');
  },
  registerForEvent(eventId: string, userId: string): { success: boolean; message: string } {
    const event = this.getEventById(eventId);
    if (!event) return { success: false, message: 'Event not found.' };

    if (event.status === 'cancelled') {
      return { success: false, message: 'Cannot register for a cancelled event.' };
    }

    // Check deadline
    if (new Date(event.registration_deadline).getTime() < Date.now()) {
      return { success: false, message: 'Registration deadline has passed.' };
    }

    // Check capacity
    const currentRegs = this.getRegistrations().filter(r => r.event_id === eventId && r.status === 'registered');
    if (event.max_participants && currentRegs.length >= event.max_participants) {
      return { success: false, message: 'Registration is full for this event.' };
    }

    const regs = this.getRegistrations();
    const existing = regs.find(r => r.event_id === eventId && r.user_id === userId);
    if (existing) {
      if (existing.status === 'registered') {
        return { success: false, message: 'You are already registered for this event.' };
      }
      existing.status = 'registered';
      existing.registered_at = new Date().toISOString();
    } else {
      regs.push({
        id: `reg-${Date.now()}`,
        event_id: eventId,
        user_id: userId,
        status: 'registered',
        registered_at: new Date().toISOString(),
      });
    }
    setStorage(STORAGE_KEYS.REGISTRATIONS, regs);

    // Send confirmation notification to student
    this.addNotification({
      user_id: userId,
      type: 'registration',
      title: 'RSVP Confirmed!',
      message: `Your registration for "${event.title}" is confirmed. Check details in your My RSVPs.`,
      related_event_id: eventId,
    });

    // Notify event organizer
    this.addNotification({
      user_id: event.organizer_id,
      type: 'registration',
      title: 'New Event Registration',
      message: `A student registered for your event "${event.title}".`,
      related_event_id: eventId,
    });

    broadcastRealtimeEvent('rsvp_updated', { eventId, userId, registered: true });
    return { success: true, message: 'Registration confirmed successfully!' };
  },
  cancelRegistration(eventId: string, userId: string): { success: boolean; message: string } {
    const regs = this.getRegistrations();
    const idx = regs.findIndex(r => r.event_id === eventId && r.user_id === userId);
    if (idx !== -1) {
      regs.splice(idx, 1);
      setStorage(STORAGE_KEYS.REGISTRATIONS, regs);
      broadcastRealtimeEvent('rsvp_updated', { eventId, userId, registered: false });
      return { success: true, message: 'RSVP cancelled successfully.' };
    }
    return { success: false, message: 'Registration not found.' };
  },

  // BOOKMARKS
  getBookmarks(): EventBookmark[] {
    return getStorage<EventBookmark[]>(STORAGE_KEYS.BOOKMARKS, []);
  },
  isUserBookmarked(eventId: string, userId: string): boolean {
    const bookmarks = this.getBookmarks();
    return bookmarks.some(b => b.event_id === eventId && b.user_id === userId);
  },
  toggleBookmark(eventId: string, userId: string): boolean {
    const bookmarks = this.getBookmarks();
    const index = bookmarks.findIndex(b => b.event_id === eventId && b.user_id === userId);
    let isBookmarked = false;
    if (index >= 0) {
      bookmarks.splice(index, 1);
      isBookmarked = false;
    } else {
      bookmarks.push({
        id: `bm-${Date.now()}`,
        event_id: eventId,
        user_id: userId,
        created_at: new Date().toISOString(),
      });
      isBookmarked = true;
    }
    setStorage(STORAGE_KEYS.BOOKMARKS, bookmarks);
    return isBookmarked;
  },

  // COMMENTS / DISCUSSIONS
  getComments(eventId: string): EventComment[] {
    const comments = getStorage<EventComment[]>(STORAGE_KEYS.COMMENTS, []);
    const profiles = this.getProfiles();
    return comments
      .filter(c => c.event_id === eventId)
      .map(c => ({
        ...c,
        user: profiles.find(p => p.id === c.user_id),
      }))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  },
  addComment(eventId: string, userId: string, content: string): EventComment {
    const comments = getStorage<EventComment[]>(STORAGE_KEYS.COMMENTS, []);
    const newComment: EventComment = {
      id: `comm-${Date.now()}`,
      event_id: eventId,
      user_id: userId,
      content,
      created_at: new Date().toISOString(),
    };
    comments.push(newComment);
    setStorage(STORAGE_KEYS.COMMENTS, comments);
    broadcastRealtimeEvent('comment_added', newComment);
    return {
      ...newComment,
      user: this.getProfileById(userId),
    };
  },
  deleteComment(commentId: string, userId: string): boolean {
    const comments = getStorage<EventComment[]>(STORAGE_KEYS.COMMENTS, []);
    const filtered = comments.filter(c => !(c.id === commentId && (c.user_id === userId || this.getProfileById(userId)?.role === 'admin')));
    setStorage(STORAGE_KEYS.COMMENTS, filtered);
    return true;
  },

  // NOTIFICATIONS
  getNotifications(userId: string): Notification[] {
    const notifs = getStorage<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    return notifs
      .filter(n => n.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
  addNotification(notif: Omit<Notification, 'id' | 'is_read' | 'created_at'>): Notification {
    const notifs = getStorage<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    const newNotif: Notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      is_read: false,
      created_at: new Date().toISOString(),
      ...notif,
    };
    notifs.unshift(newNotif);
    setStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);
    broadcastRealtimeEvent('notification_created', newNotif);
    return newNotif;
  },
  markNotificationAsRead(id: string): void {
    const notifs = getStorage<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    const item = notifs.find(n => n.id === id);
    if (item) {
      item.is_read = true;
      setStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);
    }
  },
  markAllNotificationsAsRead(userId: string): void {
    const notifs = getStorage<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, []);
    notifs.forEach(n => {
      if (n.user_id === userId) n.is_read = true;
    });
    setStorage(STORAGE_KEYS.NOTIFICATIONS, notifs);
  },

  // SMART EVENT NOTIFICATION MATCHER (section 52)
  triggerSmartEventNotifications(event: Event) {
    if (event.status !== 'published') return;
    const profiles = this.getProfiles();
    const eventText = `${event.title} ${event.category} ${event.subcategory || ''} ${event.description}`.toLowerCase();

    profiles.forEach(profile => {
      // Don't notify the organizer about their own event
      if (profile.id === event.organizer_id) return;

      const userInterests = (profile.interests || []).map(i => i.toLowerCase());
      const userSkills = (profile.skills || []).map(s => s.toLowerCase());

      const matchInterest = userInterests.some(interest => eventText.includes(interest));
      const matchSkill = userSkills.some(skill => eventText.includes(skill));
      const matchCollege = profile.college_id && profile.college_id === event.college_id;

      if (matchInterest || matchSkill || matchCollege) {
        this.addNotification({
          user_id: profile.id,
          type: 'event_published',
          title: `New Event: ${event.title}`,
          message: matchCollege 
            ? `New event from your campus (${profile.college_name}): "${event.title}"`
            : `New event matching your interests: "${event.title}". Check details and RSVP!`,
          related_event_id: event.id,
        });
      }
    });
  },

  // CONNECTIONS
  getConnections(userId: string): Connection[] {
    const connections = getStorage<Connection[]>(STORAGE_KEYS.CONNECTIONS, []);
    const profiles = this.getProfiles();
    return connections
      .filter(c => c.sender_id === userId || c.receiver_id === userId)
      .map(c => ({
        ...c,
        sender: profiles.find(p => p.id === c.sender_id),
        receiver: profiles.find(p => p.id === c.receiver_id),
      }))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
  sendConnectionRequest(senderId: string, receiverId: string): { success: boolean; message: string } {
    if (senderId === receiverId) return { success: false, message: 'You cannot connect with yourself.' };

    const connections = getStorage<Connection[]>(STORAGE_KEYS.CONNECTIONS, []);
    const existing = connections.find(
      c => (c.sender_id === senderId && c.receiver_id === receiverId) ||
           (c.sender_id === receiverId && c.receiver_id === senderId)
    );

    if (existing) {
      if (existing.status === 'accepted') return { success: false, message: 'Already connected with this student.' };
      if (existing.status === 'pending') return { success: false, message: 'Connection request is already pending.' };
    }

    const newConn: Connection = {
      id: `conn-${Date.now()}`,
      sender_id: senderId,
      receiver_id: receiverId,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    connections.push(newConn);
    setStorage(STORAGE_KEYS.CONNECTIONS, connections);

    const senderProfile = this.getProfileById(senderId);
    this.addNotification({
      user_id: receiverId,
      type: 'connection_request',
      title: 'New Connection Request',
      message: `${senderProfile?.full_name || 'A student'} from ${senderProfile?.college_name || 'campus'} sent you a connection request.`,
      related_user_id: senderId,
    });

    broadcastRealtimeEvent('connection_updated', newConn);
    return { success: true, message: 'Connection request sent successfully!' };
  },
  updateConnectionStatus(connectionId: string, status: 'accepted' | 'rejected'): boolean {
    const connections = getStorage<Connection[]>(STORAGE_KEYS.CONNECTIONS, []);
    const conn = connections.find(c => c.id === connectionId);
    if (!conn) return false;

    conn.status = status;
    conn.updated_at = new Date().toISOString();
    setStorage(STORAGE_KEYS.CONNECTIONS, connections);

    if (status === 'accepted') {
      const receiverProfile = this.getProfileById(conn.receiver_id);
      this.addNotification({
        user_id: conn.sender_id,
        type: 'connection_accepted',
        title: 'Connection Accepted!',
        message: `${receiverProfile?.full_name || 'Student'} accepted your connection request. You can now message each other.`,
        related_user_id: conn.receiver_id,
      });
    }

    broadcastRealtimeEvent('connection_updated', conn);
    return true;
  },
  removeConnection(connectionId: string): boolean {
    const connections = getStorage<Connection[]>(STORAGE_KEYS.CONNECTIONS, []);
    const filtered = connections.filter(c => c.id !== connectionId);
    setStorage(STORAGE_KEYS.CONNECTIONS, filtered);
    broadcastRealtimeEvent('connection_updated', { id: connectionId, status: 'removed' });
    return true;
  },

  // MESSAGES & CONVERSATIONS
  getConversations(userId: string): Conversation[] {
    const convos = getStorage<any[]>(STORAGE_KEYS.CONVERSATIONS, []);
    const messages = getStorage<Message[]>(STORAGE_KEYS.MESSAGES, []);
    const profiles = this.getProfiles();

    // Check if any accepted connection doesn't have a conversation yet, create if needed
    const connections = this.getConnections(userId).filter(c => c.status === 'accepted');
    connections.forEach(conn => {
      const partnerId = conn.sender_id === userId ? conn.receiver_id : conn.sender_id;
      const exists = convos.some(c => c.member_ids.includes(userId) && c.member_ids.includes(partnerId));
      if (!exists) {
        convos.push({
          id: `conv-${[userId, partnerId].sort().join('-')}`,
          member_ids: [userId, partnerId],
          created_at: new Date().toISOString(),
        });
      }
    });
    setStorage(STORAGE_KEYS.CONVERSATIONS, convos);

    const userConvos = convos.filter(c => c.member_ids?.includes(userId));
    return userConvos.map(c => {
      const memberProfiles = c.member_ids.map((mId: string) => profiles.find(p => p.id === mId)).filter(Boolean);
      const convoMessages = messages.filter(m => m.conversation_id === c.id);
      const lastMessage = convoMessages[convoMessages.length - 1];
      const unreadCount = convoMessages.filter(m => m.sender_id !== userId && !m.is_read).length;

      return {
        id: c.id,
        created_at: c.created_at,
        members: memberProfiles,
        last_message: lastMessage,
        unread_count: unreadCount,
      };
    }).sort((a, b) => {
      const timeA = a.last_message ? new Date(a.last_message.created_at).getTime() : new Date(a.created_at).getTime();
      const timeB = b.last_message ? new Date(b.last_message.created_at).getTime() : new Date(b.created_at).getTime();
      return timeB - timeA;
    });
  },
  getMessages(conversationId: string): Message[] {
    const messages = getStorage<Message[]>(STORAGE_KEYS.MESSAGES, []);
    const profiles = this.getProfiles();
    return messages
      .filter(m => m.conversation_id === conversationId)
      .map(m => ({
        ...m,
        sender: profiles.find(p => p.id === m.sender_id),
      }))
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  },
  sendMessage(conversationId: string, senderId: string, content: string): Message {
    const messages = getStorage<Message[]>(STORAGE_KEYS.MESSAGES, []);
    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      conversation_id: conversationId,
      sender_id: senderId,
      content,
      is_read: false,
      created_at: new Date().toISOString(),
    };
    messages.push(newMsg);
    setStorage(STORAGE_KEYS.MESSAGES, messages);

    // Notify other member
    const convos = getStorage<any[]>(STORAGE_KEYS.CONVERSATIONS, []);
    const convo = convos.find(c => c.id === conversationId);
    if (convo) {
      const recipientId = convo.member_ids.find((id: string) => id !== senderId);
      if (recipientId) {
        const sender = this.getProfileById(senderId);
        this.addNotification({
          user_id: recipientId,
          type: 'message',
          title: `New message from ${sender?.full_name || 'Student'}`,
          message: content.length > 50 ? `${content.substring(0, 47)}...` : content,
          related_user_id: senderId,
        });
      }
    }

    broadcastRealtimeEvent('message_sent', newMsg);
    return {
      ...newMsg,
      sender: this.getProfileById(senderId),
    };
  },
  markMessagesAsRead(conversationId: string, readerId: string): void {
    const messages = getStorage<Message[]>(STORAGE_KEYS.MESSAGES, []);
    let changed = false;
    messages.forEach(m => {
      if (m.conversation_id === conversationId && m.sender_id !== readerId && !m.is_read) {
        m.is_read = true;
        changed = true;
      }
    });
    if (changed) setStorage(STORAGE_KEYS.MESSAGES, messages);
  },

  // REPORTS (ADMIN)
  getReports(): EventReport[] {
    const reports = getStorage<EventReport[]>(STORAGE_KEYS.REPORTS, []);
    const events = this.getEvents();
    const profiles = this.getProfiles();
    return reports.map(r => ({
      ...r,
      event: events.find(e => e.id === r.event_id),
      reporter: profiles.find(p => p.id === r.reporter_id),
    }));
  },
  addReport(report: Omit<EventReport, 'id' | 'status' | 'created_at'>): EventReport {
    const reports = getStorage<EventReport[]>(STORAGE_KEYS.REPORTS, []);
    const newReport: EventReport = {
      id: `rep-${Date.now()}`,
      status: 'pending',
      created_at: new Date().toISOString(),
      ...report,
    };
    reports.push(newReport);
    setStorage(STORAGE_KEYS.REPORTS, reports);
    return newReport;
  },
  updateReportStatus(reportId: string, status: 'reviewed' | 'resolved' | 'dismissed'): void {
    const reports = getStorage<EventReport[]>(STORAGE_KEYS.REPORTS, []);
    const r = reports.find(item => item.id === reportId);
    if (r) {
      r.status = status;
      setStorage(STORAGE_KEYS.REPORTS, reports);
    }
  },

  // PLATFORM ANNOUNCEMENTS
  getAnnouncements(): PlatformAnnouncement[] {
    return getStorage<PlatformAnnouncement[]>(STORAGE_KEYS.ANNOUNCEMENTS, [
      {
        id: 'ann-1',
        title: 'Welcome to Campus Connect v1.0 Launch!',
        message: 'Discover events, join hackathons, and expand your cross-college network across Indian campuses.',
        created_at: new Date().toISOString(),
      }
    ]);
  },
  createAnnouncement(title: string, message: string, authorId: string): PlatformAnnouncement {
    const announcements = getStorage<PlatformAnnouncement[]>(STORAGE_KEYS.ANNOUNCEMENTS, []);
    const newAnn: PlatformAnnouncement = {
      id: `ann-${Date.now()}`,
      title,
      message,
      author_id: authorId,
      created_at: new Date().toISOString(),
    };
    announcements.unshift(newAnn);
    setStorage(STORAGE_KEYS.ANNOUNCEMENTS, announcements);

    // Broadcast system notification to all students
    const profiles = this.getProfiles();
    profiles.forEach(p => {
      this.addNotification({
        user_id: p.id,
        type: 'system',
        title: `Campus Announcement: ${title}`,
        message,
      });
    });

    broadcastRealtimeEvent('announcement_created', newAnn);
    return newAnn;
  }
};
