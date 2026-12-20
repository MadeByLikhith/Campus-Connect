export type UserRole = 'student' | 'faculty' | 'organizer' | 'admin';
export type VerificationStatus = 'pending' | 'verified' | 'approved' | 'rejected' | 'resubmission_required';
export type EventCategory = 'TECHNICAL' | 'CULTURAL' | 'ACADEMIC' | 'SPORTS' | 'CAREER' | 'SOCIAL' | 'OTHER';
export type EventStatus = 'draft' | 'published' | 'cancelled' | 'completed';
export type RegistrationType = 'internal' | 'external';
export type ConnectionStatus = 'pending' | 'accepted' | 'rejected' | 'blocked';
export type NotificationType =
  | 'event_published'
  | 'event_updated'
  | 'event_cancelled'
  | 'registration'
  | 'connection_request'
  | 'connection_accepted'
  | 'message'
  | 'system';

export interface College {
  id: string;
  name: string;
  location?: string;
  city?: string;
  state?: string;
  website?: string;
  logo_url?: string;
  is_verified: boolean;
  created_at?: string;
}

export interface Skill {
  id: string;
  name: string;
  created_at?: string;
}

export interface Interest {
  id: string;
  name: string;
  created_at?: string;
}

export interface Profile {
  id: string;
  user_id?: string;
  full_name: string;
  email: string;
  college_id?: string | null;
  college_name?: string;
  college_domain?: string;
  degree?: string;
  branch?: string;
  year?: string;
  graduation_year?: string;
  bio?: string;
  avatar_url?: string;
  college_id_card_url?: string;
  preferred_location?: string;
  preferred_radius_km?: number;
  city?: string;
  state?: string;
  verification_status: VerificationStatus;
  rejection_reason?: string;
  role: UserRole;
  is_verified: boolean;
  onboarding_completed: boolean;
  skills?: string[];
  interests?: string[];
  certificates?: ProfileCertificate[];
  created_at?: string;
  updated_at?: string;
}

export type CertificateCategory =
  | 'Technical'
  | 'Non-Technical'
  | 'Hackathon'
  | 'Workshop'
  | 'Competition'
  | 'Course'
  | 'Internship'
  | 'Sports'
  | 'Cultural'
  | 'Other';

export interface ProfileCertificate {
  id: string;
  user_id: string;
  title: string;
  issuer?: string;
  category?: string;
  certificate_date?: string;
  description?: string;
  image_path: string;
  created_at: string;
  updated_at?: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  subcategory?: string;
  organizer_id: string;
  organizer?: Profile;
  college_id?: string | null;
  college?: College;
  event_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_time?: string;
  registration_deadline: string; // ISO
  venue?: string;
  city?: string;
  is_online: boolean;
  meeting_url?: string;
  poster_url?: string;
  registration_type: RegistrationType;
  registration_url?: string;
  max_participants?: number;
  eligibility?: string;
  prize_benefits?: string;
  status: EventStatus;
  is_featured: boolean;
  view_count: number;
  registration_count?: number;
  is_registered?: boolean;
  is_bookmarked?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  user_id: string;
  status: 'registered' | 'attended' | 'cancelled' | 'no_show';
  registered_at: string;
  attended_at?: string;
  profile?: Profile;
  user?: Profile;
  event?: Event;
}

export interface StudentVerification {
  id: string;
  user_id: string;
  college_id?: string | null;
  college_name?: string;
  college_id_image_path: string;
  profile_photo_path?: string;
  status: VerificationStatus;
  submitted_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
  rejection_reason?: string;
  created_at: string;
  updated_at?: string;
  user?: Profile;
  college?: College;
}

export interface EventBookmark {
  id: string;
  event_id: string;
  user_id: string;
  created_at: string;
}

export interface EventComment {
  id: string;
  event_id: string;
  user_id: string;
  content: string;
  created_at: string;
  user?: Profile;
}

export interface Notification {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  related_event_id?: string;
  related_user_id?: string;
  is_read: boolean;
  created_at: string;
}

export interface Connection {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: ConnectionStatus;
  created_at: string;
  updated_at?: string;
  sender?: Profile;
  receiver?: Profile;
}

export interface Conversation {
  id: string;
  created_at: string;
  members: Profile[];
  last_message?: Message;
  unread_count?: number;
  participant?: Profile;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
  sender?: Profile;
}

export interface EventReport {
  id: string;
  event_id: string;
  reporter_id: string;
  reason: 'Spam' | 'Incorrect information' | 'Inappropriate content' | 'Fake event' | 'Other';
  details?: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  created_at: string;
  event?: Event;
  reporter?: Profile;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  message: string;
  author_id?: string;
  created_at: string;
}
