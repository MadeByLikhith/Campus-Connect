import {
  College,
  Connection,
  Conversation,
  Event,
  EventComment,
  EventRegistration,
  EventReport,
  Interest,
  Message,
  Notification,
  PlatformAnnouncement,
  Profile,
  Skill,
  StudentVerification,
} from '../types';

const STORAGE_KEY = 'campus_connect_offline_db_v1';

export interface OfflineDB {
  colleges: College[];
  skills: Skill[];
  interests: Interest[];
  profiles: Profile[];
  passwords: Record<string, string>;
  events: Event[];
  registrations: EventRegistration[];
  bookmarks: Array<{ id: string; event_id: string; user_id: string; created_at: string }>;
  comments: EventComment[];
  connections: Connection[];
  conversations: Array<{ id: string; created_at: string; updated_at: string }>;
  conversation_members: Array<{ conversation_id: string; user_id: string }>;
  messages: Message[];
  notifications: Notification[];
  reports: EventReport[];
  announcements: PlatformAnnouncement[];
  verifications: StudentVerification[];
}

function makeFutureDate(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().split('T')[0];
}

function makeFutureISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

function createSeedDB(): OfflineDB {
  const now = new Date().toISOString();

  const colleges: College[] = [
    {
      id: 'col-viit',
      name: "Vignan's Institute of Information Technology",
      location: 'Duvvada, Visakhapatnam',
      city: 'Visakhapatnam',
      state: 'Andhra Pradesh',
      website: 'https://vignan.org',
      is_verified: true,
      created_at: now,
    },
    {
      id: 'col-iitm',
      name: 'Indian Institute of Technology Madras',
      location: 'IIT P.O., Chennai',
      city: 'Chennai',
      state: 'Tamil Nadu',
      website: 'https://iitm.ac.in',
      is_verified: true,
      created_at: now,
    },
    {
      id: 'col-bits',
      name: 'Birla Institute of Technology and Science, Pilani',
      location: 'Vidya Vihar, Pilani',
      city: 'Pilani',
      state: 'Rajasthan',
      website: 'https://bits-pilani.ac.in',
      is_verified: true,
      created_at: now,
    },
    {
      id: 'col-nitw',
      name: 'National Institute of Technology Warangal',
      location: 'Warangal',
      city: 'Warangal',
      state: 'Telangana',
      website: 'https://nitw.ac.in',
      is_verified: true,
      created_at: now,
    },
    {
      id: 'col-dtu',
      name: 'Delhi Technological University',
      location: 'Shahbad Daulatpur, Delhi',
      city: 'New Delhi',
      state: 'Delhi',
      website: 'https://dtu.ac.in',
      is_verified: true,
      created_at: now,
    },
    {
      id: 'col-vit',
      name: 'Vellore Institute of Technology',
      location: 'Katpadi, Vellore',
      city: 'Vellore',
      state: 'Tamil Nadu',
      website: 'https://vit.ac.in',
      is_verified: true,
      created_at: now,
    },
    {
      id: 'col-rvce',
      name: 'RV College of Engineering',
      location: 'Mysore Road, Bengaluru',
      city: 'Bengaluru',
      state: 'Karnataka',
      website: 'https://rvce.edu.in',
      is_verified: true,
      created_at: now,
    },
    {
      id: 'col-coep',
      name: 'College of Engineering, Pune (COEP)',
      location: 'Shivajinagar, Pune',
      city: 'Pune',
      state: 'Maharashtra',
      website: 'https://coep.org.in',
      is_verified: true,
      created_at: now,
    },
  ];

  const skillNames = [
    'Python', 'Java', 'C', 'C++', 'JavaScript', 'TypeScript',
    'React', 'Node.js', 'MongoDB', 'SQL', 'PostgreSQL', 'Data Structures',
    'AI', 'Machine Learning', 'Deep Learning', 'Web Development', 'App Development',
    'Cloud Computing', 'Cybersecurity', 'UI/UX', 'Figma', 'Git', 'GitHub',
    'Data Science', 'Data Analysis', 'Public Speaking', 'Leadership',
    'Photography', 'Video Editing', 'Content Creation', 'Digital Marketing',
    'DevOps', 'Docker', 'Kubernetes', 'Blockchain', 'Rust', 'Go', 'Flutter',
  ];

  const interestNames = [
    'Hackathons', 'Coding', 'AI/ML', 'Web Development', 'Startups',
    'Entrepreneurship', 'Robotics', 'Cybersecurity', 'Design', 'UI/UX',
    'Music', 'Dance', 'Sports', 'Photography', 'Gaming', 'Public Speaking',
    'Research', 'Business', 'Finance', 'Marketing', 'Volunteering',
    'Open Source', 'Cloud Architecture', 'Product Management', 'Competitive Programming',
  ];

  const skills: Skill[] = skillNames.map((name, i) => ({
    id: `skill-${i + 1}`,
    name,
    created_at: now,
  }));

  const interests: Interest[] = interestNames.map((name, i) => ({
    id: `interest-${i + 1}`,
    name,
    created_at: now,
  }));

  const profiles: Profile[] = [
    {
      id: 'user-admin',
      user_id: 'user-admin',
      full_name: 'Platform Administrator',
      email: 'admin@campusconnect.com',
      college_id: 'col-viit',
      college_name: 'Campus Connect Headquarters',
      degree: 'Admin',
      branch: 'Platform Operations',
      year: 'Staff',
      graduation_year: '2026',
      bio: 'Official Campus Connect administrator managing verification and campus moderation.',
      avatar_url: '',
      verification_status: 'verified',
      role: 'admin',
      is_verified: true,
      onboarding_completed: true,
      skills: ['Leadership', 'Product Management', 'Cloud Computing'],
      interests: ['Startups', 'Hackathons', 'Open Source'],
      created_at: now,
      updated_at: now,
    },
    {
      id: 'user-rahul',
      user_id: 'user-rahul',
      full_name: 'Rahul Kumar',
      email: 'rahul.kumar@vignan.org',
      college_id: 'col-viit',
      college_name: "Vignan's Institute of Information Technology",
      degree: 'B.Tech',
      branch: 'Computer Science & Engineering',
      year: '3rd Year',
      graduation_year: '2027',
      bio: 'Full-stack builder & hackathon enthusiast. Love working on React, TypeScript, and AI projects.',
      avatar_url: '',
      preferred_location: 'Visakhapatnam',
      preferred_radius_km: 50,
      city: 'Visakhapatnam',
      state: 'Andhra Pradesh',
      verification_status: 'verified',
      role: 'student',
      is_verified: true,
      onboarding_completed: true,
      skills: ['React', 'TypeScript', 'Python', 'Node.js', 'Git'],
      interests: ['Hackathons', 'Web Development', 'AI/ML', 'Open Source'],
      created_at: now,
      updated_at: now,
    },
    {
      id: 'user-ananya',
      user_id: 'user-ananya',
      full_name: 'Ananya Rao',
      email: 'ananya.rao@iitm.ac.in',
      college_id: 'col-iitm',
      college_name: 'Indian Institute of Technology Madras',
      degree: 'B.Tech',
      branch: 'Data Science & AI',
      year: '4th Year',
      graduation_year: '2026',
      bio: 'Exploring machine learning, LLM apps, and competitive programming. Always open to hackathon teams!',
      avatar_url: '',
      city: 'Chennai',
      state: 'Tamil Nadu',
      verification_status: 'verified',
      role: 'student',
      is_verified: true,
      onboarding_completed: true,
      skills: ['Python', 'Machine Learning', 'Deep Learning', 'SQL'],
      interests: ['AI/ML', 'Research', 'Hackathons'],
      created_at: now,
      updated_at: now,
    },
    {
      id: 'user-karthik',
      user_id: 'user-karthik',
      full_name: 'Karthik Reddy',
      email: 'karthik.r@nitw.ac.in',
      college_id: 'col-nitw',
      college_name: 'National Institute of Technology Warangal',
      degree: 'B.Tech',
      branch: 'Electronics & Communication',
      year: '2nd Year',
      graduation_year: '2028',
      bio: 'UI/UX designer and frontend developer building crisp campus tools.',
      avatar_url: '',
      city: 'Warangal',
      state: 'Telangana',
      verification_status: 'verified',
      role: 'student',
      is_verified: true,
      onboarding_completed: true,
      skills: ['UI/UX', 'Figma', 'React', 'JavaScript'],
      interests: ['Design', 'Startups', 'Hackathons'],
      created_at: now,
      updated_at: now,
    },
    {
      id: 'user-meera',
      user_id: 'user-meera',
      full_name: 'Meera Nair',
      email: 'meera.n@vit.ac.in',
      college_id: 'col-vit',
      college_name: 'Vellore Institute of Technology',
      degree: 'B.Tech',
      branch: 'Information Technology',
      year: '3rd Year',
      graduation_year: '2027',
      bio: 'Cloud & DevOps learner, photography club lead, and event organizer.',
      avatar_url: '',
      city: 'Vellore',
      state: 'Tamil Nadu',
      verification_status: 'pending',
      role: 'student',
      is_verified: false,
      onboarding_completed: true,
      skills: ['Cloud Computing', 'Docker', 'Kubernetes', 'Photography'],
      interests: ['Photography', 'Cloud Architecture', 'Volunteering'],
      created_at: now,
      updated_at: now,
    },
  ];

  const events: Event[] = [
    {
      id: 'evt-hack-2026',
      title: 'Inter-College AI Hackathon 2026',
      description:
        'A 24-hour national student hackathon focused on practical AI, developer tools, and campus impact. Form teams of 2–4 across colleges.',
      category: 'TECHNICAL',
      subcategory: 'Hackathons',
      organizer_id: 'user-ananya',
      college_id: 'col-iitm',
      event_date: makeFutureDate(6),
      start_time: '09:00',
      end_time: '18:00',
      registration_deadline: makeFutureISO(5),
      venue: 'Innovation Center Auditorium',
      city: 'Chennai',
      is_online: false,
      registration_type: 'internal',
      max_participants: 150,
      eligibility: 'Open to all UG/PG students',
      prize_benefits: '₹1,00,000 prize pool + certificates + mentorship',
      status: 'published',
      is_featured: true,
      view_count: 248,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'evt-react-sprint',
      title: 'Full-Stack React & TypeScript Workshop',
      description:
        'Hands-on weekend build session covering modern React patterns, TypeScript, and building real-time web apps from scratch.',
      category: 'TECHNICAL',
      subcategory: 'Web development',
      organizer_id: 'user-rahul',
      college_id: 'col-viit',
      event_date: makeFutureDate(10),
      start_time: '14:00',
      end_time: '17:00',
      registration_deadline: makeFutureISO(9),
      venue: 'Online (Google Meet)',
      city: 'Visakhapatnam',
      is_online: true,
      meeting_url: 'https://meet.google.com',
      registration_type: 'internal',
      max_participants: 200,
      eligibility: 'Beginners & intermediate builders welcome',
      prize_benefits: 'Participation certificates + starter repo',
      status: 'published',
      is_featured: true,
      view_count: 184,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'evt-design-jam',
      title: 'Campus UI/UX Design Jam',
      description:
        'Collaborate with designers and engineers to redesign everyday student experiences in Figma within 6 hours.',
      category: 'CULTURAL',
      subcategory: 'Design',
      organizer_id: 'user-karthik',
      college_id: 'col-nitw',
      event_date: makeFutureDate(14),
      start_time: '10:30',
      end_time: '16:30',
      registration_deadline: makeFutureISO(13),
      venue: 'Design Studio Hall B',
      city: 'Warangal',
      is_online: false,
      registration_type: 'internal',
      max_participants: 80,
      eligibility: 'Open to all branches',
      prize_benefits: 'Goodies + portfolio review + certificates',
      status: 'published',
      is_featured: false,
      view_count: 122,
      created_at: now,
      updated_at: now,
    },
    {
      id: 'evt-startup-pitch',
      title: 'Student Startup Pitch Day',
      description:
        'Pitch your campus venture or MVP to alumni founders and mentors. Feedback, networking, and micro-grants available.',
      category: 'CAREER',
      subcategory: 'Startups',
      organizer_id: 'user-admin',
      college_id: 'col-rvce',
      event_date: makeFutureDate(20),
      start_time: '11:00',
      end_time: '15:00',
      registration_deadline: makeFutureISO(18),
      venue: 'Seminar Hall 3',
      city: 'Bengaluru',
      is_online: false,
      registration_type: 'internal',
      max_participants: 100,
      eligibility: 'Open to student teams across India',
      prize_benefits: 'Seed credits + mentor office hours',
      status: 'published',
      is_featured: false,
      view_count: 96,
      created_at: now,
      updated_at: now,
    },
  ];

  const connections: Connection[] = [
    {
      id: 'conn-1',
      sender_id: 'user-rahul',
      receiver_id: 'user-ananya',
      status: 'accepted',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'conn-2',
      sender_id: 'user-karthik',
      receiver_id: 'user-rahul',
      status: 'accepted',
      created_at: now,
      updated_at: now,
    },
    {
      id: 'conn-3',
      sender_id: 'user-meera',
      receiver_id: 'user-rahul',
      status: 'pending',
      created_at: now,
      updated_at: now,
    },
  ];

  const conversations = [
    { id: 'conv-rahul-ananya', created_at: now, updated_at: now },
  ];

  const conversation_members = [
    { conversation_id: 'conv-rahul-ananya', user_id: 'user-rahul' },
    { conversation_id: 'conv-rahul-ananya', user_id: 'user-ananya' },
  ];

  const messages: Message[] = [
    {
      id: 'msg-1',
      conversation_id: 'conv-rahul-ananya',
      sender_id: 'user-ananya',
      content: 'Hey Rahul! Are you teaming up for the Inter-College AI Hackathon?',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    },
    {
      id: 'msg-2',
      conversation_id: 'conv-rahul-ananya',
      sender_id: 'user-rahul',
      content: 'Yes! I can handle the React + TypeScript frontend. Want to sync tonight?',
      is_read: true,
      created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    },
  ];

  const notifications: Notification[] = [
    {
      id: 'notif-1',
      user_id: 'user-rahul',
      type: 'system',
      title: 'Offline Demo Mode Active',
      message: 'Supabase is temporarily disabled. All changes are saved locally in your browser.',
      is_read: false,
      created_at: now,
    },
  ];

  const registrations: EventRegistration[] = [
    {
      id: 'reg-1',
      event_id: 'evt-hack-2026',
      user_id: 'user-rahul',
      status: 'registered',
      registered_at: now,
    },
  ];

  return {
    colleges,
    skills,
    interests,
    profiles,
    passwords: {
      'admin@campusconnect.com': 'Admin@Campus2026!',
      'rahul.kumar@vignan.org': 'demo1234',
    },
    events,
    registrations,
    bookmarks: [],
    comments: [],
    connections,
    conversations,
    conversation_members,
    messages,
    notifications,
    reports: [],
    announcements: [],
    verifications: [],
  };
}

export function loadOfflineDB(): OfflineDB {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as OfflineDB;
    }
  } catch (err) {
    console.warn('[offlineStore] Failed to parse stored DB, resetting seed:', err);
  }
  const seed = createSeedDB();
  saveOfflineDB(seed);
  return seed;
}

export function saveOfflineDB(db: OfflineDB): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.warn('[offlineStore] Failed to persist offline DB:', err);
  }
}

export function genId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function hydrateEvent(db: OfflineDB, evt: Event, userId?: string): Event {
  const organizer = db.profiles.find(p => p.id === evt.organizer_id);
  const college = db.colleges.find(c => c.id === evt.college_id);
  const regs = db.registrations.filter(r => r.event_id === evt.id && r.status === 'registered');
  const isRegistered = Boolean(userId && regs.some(r => r.user_id === userId));
  const isBookmarked = Boolean(
    userId && db.bookmarks.some(b => b.event_id === evt.id && b.user_id === userId)
  );
  return {
    ...evt,
    organizer,
    college,
    registration_count: regs.length,
    is_registered: isRegistered,
    is_bookmarked: isBookmarked,
  };
}

export function buildOfflineConversations(db: OfflineDB, userId: string): Conversation[] {
  const partnerConnectionMap = new Map<string, Connection>();
  db.connections
    .filter(c => c.status === 'accepted' && (c.sender_id === userId || c.receiver_id === userId))
    .forEach(c => {
      const partnerId = c.sender_id === userId ? c.receiver_id : c.sender_id;
      if (partnerId && partnerId !== userId) {
        partnerConnectionMap.set(partnerId, c);
      }
    });

  const userConvIds = db.conversation_members
    .filter(m => m.user_id === userId)
    .map(m => m.conversation_id);

  const accountedPartnerIds = new Set<string>();
  const result: Conversation[] = [];

  userConvIds.forEach(convId => {
    const memberProfiles = db.conversation_members
      .filter(m => m.conversation_id === convId)
      .map(m => db.profiles.find(p => p.id === m.user_id))
      .filter(Boolean) as Profile[];
    const partner = memberProfiles.find(p => p.id !== userId) || memberProfiles[0];
    if (partner) accountedPartnerIds.add(partner.id);

    const convMsgs = db.messages
      .filter(m => m.conversation_id === convId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const convMeta = db.conversations.find(c => c.id === convId);
    const unread = convMsgs.filter(m => !m.is_read && m.sender_id !== userId).length;

    result.push({
      id: convId,
      created_at: convMsgs[0]?.created_at || convMeta?.created_at || new Date().toISOString(),
      members: memberProfiles,
      participant: partner,
      last_message: convMsgs[0],
      unread_count: unread,
    });
  });

  partnerConnectionMap.forEach((conn, partnerId) => {
    if (accountedPartnerIds.has(partnerId)) return;
    const partner = db.profiles.find(p => p.id === partnerId);
    if (!partner) return;
    result.push({
      id: `pending:${partner.id}`,
      created_at: conn.created_at,
      members: [partner],
      participant: partner,
      last_message: undefined,
      unread_count: 0,
    });
  });

  return result.sort((a, b) => {
    const tA = a.last_message ? new Date(a.last_message.created_at).getTime() : 0;
    const tB = b.last_message ? new Date(b.last_message.created_at).getTime() : 0;
    if (tA > 0 && tB > 0) return tB - tA;
    if (tA > 0) return -1;
    if (tB > 0) return 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}
