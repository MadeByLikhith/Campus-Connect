import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { eventService } from '../../services/eventService';
import { Event, EventComment, EventRegistration } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Modal } from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Textarea';
import { Select } from '../../components/ui/Select';
import { Avatar } from '../../components/ui/Avatar';
import { formatISTDate, getCountdown, formatRelativeTime } from '../../lib/utils';
import confetti from 'canvas-confetti';
import {
  Calendar,
  Clock,
  MapPin,
  Building2,
  Users,
  Video,
  Bookmark,
  Share2,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Flag,
  Edit,
  Trash2,
  Send,
  MessageSquare,
  Trophy,
  ShieldCheck,
  ArrowLeft,
  Search,
  XCircle,
  UserCheck,
} from 'lucide-react';

export const EventDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const toast = useToast();

  const [event, setEvent] = useState<Event | null>(null);
  const [comments, setComments] = useState<EventComment[]>([]);
  const [commentInput, setCommentInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [isRsvping, setIsRsvping] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);

  // Modals
  const [rsvpModalOpen, setRsvpModalOpen] = useState(false);
  const [cancelRsvpModalOpen, setCancelRsvpModalOpen] = useState(false);
  const [cancelEventModalOpen, setCancelEventModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState<'Spam' | 'Incorrect information' | 'Inappropriate content' | 'Fake event' | 'Other'>('Spam');
  const [reportDetails, setReportDetails] = useState('');

  // Attendee Check-In State
  const [attendeesModalOpen, setAttendeesModalOpen] = useState(false);
  const [attendees, setAttendees] = useState<EventRegistration[]>([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [attendeeSearch, setAttendeeSearch] = useState('');
  const [markingUserId, setMarkingUserId] = useState<string | null>(null);

  const fetchEventData = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await eventService.getEventById(id, user?.id);
      if (!data) {
        toast.error('Event not found.');
        navigate('/events');
        return;
      }
      setEvent(data);
      setIsBookmarked(Boolean(data.is_bookmarked));

      const cmts = await eventService.getComments(id);
      setComments(cmts);
    } catch {
      toast.error('Failed to load event details.');
    } finally {
      setLoading(false);
    }
  }, [id, user, navigate, toast]);

  useEffect(() => {
    fetchEventData();
  }, [fetchEventData]);

  if (loading || !event) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center">
        <p className="text-base font-bold text-gray-500">Loading event details...</p>
      </div>
    );
  }

  // Time & countdown calculations
  const countdown = getCountdown(event.registration_deadline);
  const isOrganizer = user?.id === event.organizer_id;
  const isAdmin = profile?.role === 'admin';
  const isFull = event.max_participants ? (event.registration_count || 0) >= event.max_participants : false;

  // Handle RSVP Confirm
  const handleConfirmRsvp = async () => {
    if (!user) {
      toast.error('Please log in to register for events.');
      navigate('/login');
      return;
    }
    try {
      setIsRsvping(true);
      const res = await eventService.rsvp(event.id, user.id);
      if (res.success) {
        setRsvpModalOpen(false);
        try {
          confetti({ particleCount: 80, spread: 60, origin: { y: 0.6 } });
        } catch {}
        toast.success(res.message);
        fetchEventData();
      } else {
        toast.error(res.message);
      }
    } catch (err: any) {
      toast.error(err.message || 'Registration failed.');
    } finally {
      setIsRsvping(false);
    }
  };

  // Handle Cancel RSVP
  const handleConfirmCancelRsvp = async () => {
    if (!user) return;
    try {
      setIsRsvping(true);
      const res = await eventService.cancelRsvp(event.id, user.id);
      if (res.success) {
        setCancelRsvpModalOpen(false);
        toast.info(res.message);
        fetchEventData();
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel registration.');
    } finally {
      setIsRsvping(false);
    }
  };

  // Handle Bookmark
  const handleToggleBookmark = async () => {
    if (!user) {
      toast.error('Please log in to save events.');
      return;
    }
    try {
      const res = await eventService.toggleBookmark(event.id, user.id);
      setIsBookmarked(res);
      toast.success(res ? 'Event saved!' : 'Event removed from bookmarks.');
    } catch {
      toast.error('Bookmark update failed.');
    }
  };

  // Open Attendees Management Modal
  const handleOpenAttendeesModal = async () => {
    if (!event) return;
    try {
      setLoadingAttendees(true);
      setAttendeesModalOpen(true);
      const list = await eventService.getEventAttendees(event.id);
      setAttendees(list);
    } catch {
      toast.error('Failed to load registered attendees.');
    } finally {
      setLoadingAttendees(false);
    }
  };

  // Mark attendee status ('attended' | 'no_show' | 'registered')
  const handleMarkAttendeeStatus = async (attendeeUserId: string, newStatus: 'attended' | 'no_show' | 'registered') => {
    if (!event || !user) return;
    try {
      setMarkingUserId(attendeeUserId);
      const updated = await eventService.markAttendeeStatus(event.id, attendeeUserId, newStatus, user.id);
      setAttendees(prev => prev.map(a => (a.user_id === attendeeUserId ? updated : a)));

      if (newStatus === 'attended') {
        toast.success('Attendance confirmed for student! 🏆');
      } else if (newStatus === 'no_show') {
        toast.info('Marked student as No-Show.');
      } else {
        toast.info('Status reset to Registered.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update attendance status.');
    } finally {
      setMarkingUserId(null);
    }
  };

  // Handle Cancel Event by Organizer
  const handleCancelEvent = async () => {
    if (!user) return;
    try {
      const res = await eventService.cancelEvent(event.id, user.id);
      if (res) {
        setCancelEventModalOpen(false);
        toast.success('Event cancelled. Registered attendees have been notified.');
        fetchEventData();
      }
    } catch {
      toast.error('Failed to cancel event.');
    }
  };

  // Handle Add Comment
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please log in to join the discussion.');
      return;
    }
    if (!commentInput.trim()) return;

    try {
      const c = await eventService.addComment(event.id, user.id, commentInput);
      setComments(prev => [...prev, c]);
      setCommentInput('');
      toast.success('Comment posted.');
    } catch {
      toast.error('Could not post comment.');
    }
  };

  // Handle Delete Comment
  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;
    try {
      await eventService.deleteComment(commentId, user.id);
      setComments(prev => prev.filter(c => c.id !== commentId));
      toast.info('Comment deleted.');
    } catch {
      toast.error('Failed to delete comment.');
    }
  };

  // Handle Report Event
  const handleReportEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await eventService.reportEvent(event.id, user.id, reportReason, reportDetails);
      setReportModalOpen(false);
      setReportDetails('');
      toast.success('Report submitted. Our campus moderation team will review this event.');
    } catch {
      toast.error('Could not submit report.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 select-none">
      {/* Back button */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black hover:text-[#4F78FF]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Events
        </button>
      </div>

      {/* Main Header / Poster Card */}
      <div className="bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl">
        {/* Poster */}
        <div className="relative h-64 sm:h-96 w-full bg-gray-100 overflow-hidden border-b-3 border-black">
          <img
            src={event.poster_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80'}
            alt={event.title}
            className="w-full h-full object-cover"
          />

          <div className="absolute top-4 left-4 flex gap-2">
            <Badge variant="blue" size="md">{event.category}</Badge>
            {event.subcategory && <Badge variant="yellow" size="md">{event.subcategory}</Badge>}
          </div>

          <div className="absolute top-4 right-4 flex gap-2">
            <button
              onClick={handleToggleBookmark}
              className={`p-2.5 rounded-xl border-2 border-black transition-all ${
                isBookmarked ? 'bg-[#FFC83D] text-black shadow-retro-sm' : 'bg-white/90 text-black hover:bg-white'
              }`}
            >
              <Bookmark className={`w-5 h-5 ${isBookmarked ? 'fill-black' : ''}`} />
            </button>
          </div>
        </div>

        {/* Title, Host, Badges */}
        <div className="p-6 sm:p-10 space-y-6">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {event.college?.is_verified && <Badge variant="verified" size="sm" />}
              {event.status === 'cancelled' && <Badge variant="red" size="sm">EVENT CANCELLED</Badge>}
              {countdown.expired && <Badge variant="gray" size="sm">REGISTRATION CLOSED</Badge>}
            </div>

            <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display leading-tight">
              {event.title}
            </h1>

            <div className="flex items-center gap-3 text-sm font-semibold text-gray-700">
              <span className="font-bold text-black">{event.college?.name || 'Partner Campus'}</span>
              <span>•</span>
              <span>Organized by {event.organizer?.full_name || 'Campus Lead'}</span>
            </div>
          </div>

          {/* Quick Info Grid (Section 43) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {/* 1. Date & Time */}
            <div className="p-4 rounded-2xl bg-[#EEF3FF] border-2 border-black">
              <div className="flex items-center gap-2 text-[#4F78FF] font-black text-xs uppercase mb-1">
                <Calendar className="w-4 h-4" />
                <span>Date & Time</span>
              </div>
              <p className="text-sm font-black text-black">
                {formatISTDate(event.event_date, 'date-only')}
              </p>
              <p className="text-xs font-semibold text-gray-600 mt-0.5">
                {event.start_time} {event.end_time ? `- ${event.end_time}` : ''} IST
              </p>
            </div>

            {/* 2. Location / Format */}
            <div className="p-4 rounded-2xl bg-[#FFF7D6] border-2 border-black">
              <div className="flex items-center gap-2 text-black font-black text-xs uppercase mb-1">
                {event.is_online ? <Video className="w-4 h-4" /> : <MapPin className="w-4 h-4" />}
                <span>Format & Venue</span>
              </div>
              <p className="text-sm font-black text-black truncate">
                {event.is_online ? 'Virtual / Online' : event.venue}
              </p>
              <p className="text-xs font-semibold text-gray-600 mt-0.5 truncate">
                {event.is_online ? 'Meeting link provided on RSVP' : `${event.city || 'Campus'}`}
              </p>
            </div>

            {/* 3. Registration Deadline */}
            <div className="p-4 rounded-2xl bg-[#F4ECFF] border-2 border-black">
              <div className="flex items-center gap-2 text-[#A855F7] font-black text-xs uppercase mb-1">
                <Clock className="w-4 h-4" />
                <span>Deadline</span>
              </div>
              <p className="text-sm font-black text-black">
                {formatISTDate(event.registration_deadline, 'short')}
              </p>
              <p className="text-xs font-bold text-[#A855F7] mt-0.5">
                {countdown.expired ? 'Passed' : `Closes in ${countdown.text}`}
              </p>
            </div>

            {/* 4. Registrations Count / Seats */}
            <div className="p-4 rounded-2xl bg-[#EDFCF2] border-2 border-black">
              <div className="flex items-center gap-2 text-[#22C55E] font-black text-xs uppercase mb-1">
                <Users className="w-4 h-4" />
                <span>Participation</span>
              </div>
              <p className="text-sm font-black text-black">
                {event.registration_count || 0} Registered
              </p>
              <p className="text-xs font-semibold text-gray-600 mt-0.5">
                {event.max_participants ? `Limit: ${event.max_participants} max` : 'Unlimited seats'}
              </p>
            </div>
          </div>

          {/* Action / RSVP Bar (Section 44) */}
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t-2 border-gray-100">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              {event.status === 'cancelled' ? (
                <Button variant="danger" size="lg" className="w-full sm:w-auto" disabled>
                  EVENT CANCELLED
                </Button>
              ) : event.is_registered ? (
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button variant="green" size="lg" className="w-full sm:w-auto cursor-default">
                    <CheckCircle2 className="w-5 h-5 mr-1" /> REGISTERED ✓
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => setCancelRsvpModalOpen(true)}
                  >
                    Cancel RSVP
                  </Button>
                </div>
              ) : countdown.expired ? (
                <Button variant="outline" size="lg" className="w-full sm:w-auto" disabled>
                  REGISTRATION CLOSED
                </Button>
              ) : isFull ? (
                <Button variant="danger" size="lg" className="w-full sm:w-auto" disabled>
                  REGISTRATION FULL
                </Button>
              ) : event.registration_type === 'external' && event.registration_url ? (
                <a
                  href={event.registration_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto"
                >
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    rightIcon={<ExternalLink className="w-5 h-5" />}
                  >
                    REGISTER VIA OFFICIAL FORM →
                  </Button>
                </a>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full sm:w-auto"
                  onClick={() => setRsvpModalOpen(true)}
                >
                  RSVP NOW
                </Button>
              )}
            </div>

            {/* Organizer Controls & Report */}
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-end">
              {(isOrganizer || isAdmin) && event.status !== 'cancelled' && (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={handleOpenAttendeesModal}
                    leftIcon={<UserCheck className="w-4 h-4" />}
                    className="bg-[#22C55E] hover:bg-[#16A34A] text-white"
                  >
                    CHECK-IN ATTENDEES ({event.registration_count || 0})
                  </Button>
                  <Link to={`/events/${event.id}/edit`}>
                    <Button variant="outline" size="sm" leftIcon={<Edit className="w-4 h-4" />}>
                      EDIT
                    </Button>
                  </Link>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setCancelEventModalOpen(true)}
                    leftIcon={<Trash2 className="w-4 h-4" />}
                  >
                    CANCEL EVENT
                  </Button>
                </>
              )}

              <button
                onClick={() => setReportModalOpen(true)}
                className="text-xs font-bold text-gray-500 hover:text-[#EF4444] flex items-center gap-1"
              >
                <Flag className="w-3.5 h-3.5" /> Report Event
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Description & Organizer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Description, Eligibility, Discussion */}
        <div className="lg:col-span-2 space-y-8">
          {/* About This Event */}
          <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-4">
            <h3 className="text-xl font-black uppercase tracking-tight text-black font-display">
              ABOUT THIS EVENT
            </h3>
            <p className="text-sm font-medium text-gray-700 whitespace-pre-line leading-relaxed">
              {event.description}
            </p>
          </div>

          {/* Eligibility & Prizes */}
          {(event.eligibility || event.prize_benefits) && (
            <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-6">
              {event.eligibility && (
                <div>
                  <h4 className="text-base font-black uppercase tracking-tight text-black mb-1.5 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#4F78FF]" />
                    ELIGIBILITY & WHO CAN PARTICIPATE
                  </h4>
                  <p className="text-sm font-medium text-gray-700 leading-relaxed">
                    {event.eligibility}
                  </p>
                </div>
              )}

              {event.prize_benefits && (
                <div className="pt-4 border-t-2 border-gray-100">
                  <h4 className="text-base font-black uppercase tracking-tight text-black mb-1.5 flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-[#FFC83D]" />
                    PRIZES, PERKS & BENEFITS
                  </h4>
                  <p className="text-sm font-semibold text-gray-800 leading-relaxed bg-[#FFF7D6] p-4 rounded-xl border border-black/20">
                    {event.prize_benefits}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Event Discussions / Comments (Section 33) */}
          <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-black uppercase tracking-tight text-black font-display flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#4F78FF]" />
                COMMUNITY DISCUSSION ({comments.length})
              </h3>
            </div>

            {/* Comment Form */}
            <form onSubmit={handleAddComment} className="flex gap-2">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Ask a question or discuss this event..."
                  value={commentInput}
                  onChange={e => setCommentInput(e.target.value)}
                  className="w-full px-4 py-2.5 bg-gray-50 border-2 border-black rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#4F78FF]"
                />
              </div>
              <Button type="submit" variant="primary" size="md">
                <Send className="w-4 h-4 mr-1" /> POST
              </Button>
            </form>

            {/* Comments List */}
            <div className="space-y-4 pt-2">
              {comments.length === 0 ? (
                <p className="text-xs font-semibold text-gray-500 py-4 text-center">
                  No questions or comments yet. Be the first to start the discussion!
                </p>
              ) : (
                comments.map(c => {
                  const isAuthor = user?.id === c.user_id;
                  return (
                    <div
                      key={c.id}
                      className="p-4 bg-gray-50 border-2 border-black/10 rounded-2xl flex items-start gap-3.5 group hover:border-black/30 transition-all"
                    >
                      <Avatar
                        src={c.user?.avatar_url}
                        name={c.user?.full_name || 'Student'}
                        id={c.user?.id}
                        size="md"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-black">
                            {c.user?.full_name || 'Student'}
                          </span>
                          <span className="text-[10px] text-gray-400">
                            {formatRelativeTime(c.created_at)}
                          </span>
                        </div>
                        <p className="text-xs font-medium text-gray-700 mt-1 leading-relaxed">
                          {c.content}
                        </p>
                      </div>

                      {(isAuthor || isAdmin) && (
                        <button
                          onClick={() => handleDeleteComment(c.id)}
                          className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-[#EF4444] transition-all p-1"
                          title="Delete comment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right 1 Col: Host Campus & Organizer Card */}
        <div className="space-y-6">
          <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-retro space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-gray-400">
              ORGANIZED BY
            </h4>

            <div className="flex items-center gap-3">
              <Avatar
                src={event.organizer?.avatar_url}
                name={event.organizer?.full_name || 'Organizer'}
                id={event.organizer?.id}
                size="lg"
              />
              <div>
                <h5 className="text-base font-black text-black leading-snug">
                  {event.organizer?.full_name}
                </h5>
                <p className="text-xs font-semibold text-gray-600">
                  {event.college?.name}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  {(event.organizer?.is_verified || event.organizer?.verification_status === 'verified' || event.organizer?.verification_status === 'approved') && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded-md border border-[#16A34A]/30 shadow-xs">
                      <CheckCircle2 className="w-3 h-3 text-[#16A34A]" /> Verified Student
                    </span>
                  )}
                  {event.college?.is_verified && <Badge variant="verified" size="sm" />}
                </div>
              </div>
            </div>

            {event.organizer?.bio && (
              <p className="text-xs font-medium text-gray-600 leading-relaxed pt-2 border-t border-gray-100">
                {event.organizer.bio}
              </p>
            )}

            <div className="pt-2">
              <Link to={`/profile/${event.organizer_id}`} className="block">
                <Button variant="outline" size="sm" className="w-full">
                  VIEW HOST PROFILE
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modals */}
      <ConfirmModal
        isOpen={rsvpModalOpen}
        onClose={() => setRsvpModalOpen(false)}
        onConfirm={handleConfirmRsvp}
        title="CONFIRM RSVP?"
        message={`You are registering for "${event.title}". You will receive updates and venue access instructions.`}
        confirmText="CONFIRM RSVP"
        variant="primary"
        isLoading={isRsvping}
      />

      <ConfirmModal
        isOpen={cancelRsvpModalOpen}
        onClose={() => setCancelRsvpModalOpen(false)}
        onConfirm={handleConfirmCancelRsvp}
        title="CANCEL RSVP?"
        message="Are you sure you want to cancel your registration? Your seat will be freed up for other students."
        confirmText="CANCEL MY RSVP"
        variant="danger"
        isLoading={isRsvping}
      />

      <ConfirmModal
        isOpen={cancelEventModalOpen}
        onClose={() => setCancelEventModalOpen(false)}
        onConfirm={handleCancelEvent}
        title="CANCEL THIS EVENT?"
        message="Are you sure you want to cancel this event? All registered attendees will receive immediate cancellation notices."
        confirmText="YES, CANCEL EVENT"
        variant="danger"
      />

      {/* Report Event Modal */}
      <Modal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="REPORT EVENT"
        description="Help maintain platform integrity by reporting guideline violations."
      >
        <form onSubmit={handleReportEvent} className="space-y-4">
          <Select
            label="Reason for Report"
            value={reportReason}
            onChange={e => setReportReason(e.target.value as any)}
            options={[
              { value: 'Spam', label: 'Spam or Promotional Advertising' },
              { value: 'Incorrect information', label: 'Incorrect Date / Venue / Info' },
              { value: 'Inappropriate content', label: 'Inappropriate Content or Policy Violation' },
              { value: 'Fake event', label: 'Fake or Misleading Event' },
              { value: 'Other', label: 'Other' },
            ]}
          />

          <Textarea
            label="Additional Details (Optional)"
            placeholder="Describe the issue..."
            value={reportDetails}
            onChange={e => setReportDetails(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setReportModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" size="sm">
              SUBMIT REPORT
            </Button>
          </div>
        </form>
      </Modal>

      {/* Organizer Attendee Check-In Modal */}
      <Modal
        isOpen={attendeesModalOpen}
        onClose={() => setAttendeesModalOpen(false)}
        title="EVENT ATTENDANCE & CHECK-IN"
        description={`Manage registered students and officially verify attendance for "${event.title}".`}
        maxWidth="2xl"
      >
        <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 bg-gray-50 border-2 border-black rounded-2xl shadow-retro-sm">
            <div className="text-center">
              <span className="block text-lg font-black text-black">
                {attendees.length}
              </span>
              <span className="text-[10px] font-black uppercase text-gray-500">
                TOTAL RSVP
              </span>
            </div>
            <div className="text-center border-l-2 border-black/10">
              <span className="block text-lg font-black text-[#16A34A]">
                {attendees.filter(a => a.status === 'attended').length}
              </span>
              <span className="text-[10px] font-black uppercase text-gray-500">
                ATTENDED
              </span>
            </div>
            <div className="text-center border-l-2 border-black/10">
              <span className="block text-lg font-black text-[#EF4444]">
                {attendees.filter(a => a.status === 'no_show').length}
              </span>
              <span className="text-[10px] font-black uppercase text-gray-500">
                NO-SHOW
              </span>
            </div>
            <div className="text-center border-l-2 border-black/10">
              <span className="block text-lg font-black text-[#4F78FF]">
                {attendees.filter(a => a.status === 'registered').length}
              </span>
              <span className="text-[10px] font-black uppercase text-gray-500">
                PENDING
              </span>
            </div>
          </div>

          {/* Search Filter */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              placeholder="Search registered students by name..."
              value={attendeeSearch}
              onChange={e => setAttendeeSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border-2 border-black rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F78FF]"
            />
          </div>

          {/* Attendees List */}
          {loadingAttendees ? (
            <div className="py-12 text-center text-xs font-bold text-gray-400">
              Loading attendee registrations...
            </div>
          ) : attendees.length === 0 ? (
            <div className="text-center py-10 px-4 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50 space-y-2">
              <Users className="w-8 h-8 text-gray-400 mx-auto" />
              <p className="text-sm font-black uppercase text-gray-600">
                No students registered yet
              </p>
              <p className="text-xs text-gray-500">
                As students RSVP for this event, they will appear here for organizer check-in and attendance verification.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {attendees
                .filter(a => {
                  if (!attendeeSearch.trim()) return true;
                  const query = attendeeSearch.toLowerCase();
                  return (
                    a.user?.full_name?.toLowerCase().includes(query) ||
                    a.user?.email?.toLowerCase().includes(query) ||
                    a.user?.college_name?.toLowerCase().includes(query)
                  );
                })
                .map(reg => {
                  const isMarkingThis = markingUserId === reg.user_id;
                  const isAttended = reg.status === 'attended';
                  const isNoShow = reg.status === 'no_show';

                  return (
                    <div
                      key={reg.id}
                      className={`p-3.5 rounded-2xl border-2 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isAttended
                          ? 'bg-[#DCFCE7]/40 border-[#16A34A]/50'
                          : isNoShow
                          ? 'bg-[#FEE2E2]/30 border-[#EF4444]/40'
                          : 'bg-white border-black'
                      }`}
                    >
                      {/* Student Info */}
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          src={reg.user?.avatar_url}
                          name={reg.user?.full_name || 'Student'}
                          id={reg.user_id}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-black text-black">
                              {reg.user?.full_name || 'Campus Student'}
                            </span>
                            {reg.user?.is_verified && (
                              <span className="text-[10px] font-black uppercase text-[#16A34A] bg-[#DCFCE7] px-1.5 py-0.5 rounded border border-[#16A34A]/30">
                                ✓ Verified
                              </span>
                            )}
                            {isAttended && (
                              <span className="text-[10px] font-black uppercase text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded-full border border-[#16A34A]/40 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Attended
                              </span>
                            )}
                            {isNoShow && (
                              <span className="text-[10px] font-black uppercase text-[#EF4444] bg-[#FEE2E2] px-2 py-0.5 rounded-full border border-[#EF4444]/40 flex items-center gap-1">
                                <XCircle className="w-3 h-3" /> No-Show
                              </span>
                            )}
                            {!isAttended && !isNoShow && (
                              <span className="text-[10px] font-black uppercase text-[#4F78FF] bg-[#EEF3FF] px-2 py-0.5 rounded-full border border-[#4F78FF]/40">
                                Registered
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-gray-600 truncate mt-0.5">
                            {reg.user?.degree || 'Student'} {reg.user?.branch ? `• ${reg.user.branch}` : ''} {reg.user?.college_name ? `• ${reg.user.college_name}` : ''}
                          </p>
                          {reg.attended_at && (
                            <p className="text-[10px] font-bold text-[#16A34A] mt-0.5">
                              Checked in on {formatISTDate(reg.attended_at, 'short')}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                        {!isAttended ? (
                          <Button
                            variant="green"
                            size="sm"
                            disabled={isMarkingThis}
                            onClick={() => handleMarkAttendeeStatus(reg.user_id, 'attended')}
                            leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                            className="text-xs py-1"
                          >
                            MARK ATTENDED
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMarkingThis}
                            onClick={() => handleMarkAttendeeStatus(reg.user_id, 'registered')}
                            className="text-xs py-1 text-gray-600 hover:bg-gray-100"
                          >
                            UNDO
                          </Button>
                        )}

                        {!isNoShow ? (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMarkingThis}
                            onClick={() => handleMarkAttendeeStatus(reg.user_id, 'no_show')}
                            leftIcon={<XCircle className="w-3.5 h-3.5 text-[#EF4444]" />}
                            className="text-xs py-1 text-[#EF4444] border-[#EF4444]/40 hover:bg-[#FEE2E2]"
                          >
                            NO-SHOW
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={isMarkingThis}
                            onClick={() => handleMarkAttendeeStatus(reg.user_id, 'registered')}
                            className="text-xs py-1 text-gray-600 hover:bg-gray-100"
                          >
                            RESET
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {/* Modal Footer */}
          <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-gray-500">
              Marking a student as "Attended" immediately updates their verified student profile attendance record and sends them a notification.
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAttendeesModalOpen(false)}
            >
              CLOSE
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
