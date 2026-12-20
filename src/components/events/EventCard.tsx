import React from 'react';
import { Link } from 'react-router-dom';
import { Event } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { formatISTDate } from '../../lib/utils';
import { Calendar, MapPin, Users, Bookmark, Video, ArrowUpRight } from 'lucide-react';
import { eventService } from '../../services/eventService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export interface EventCardProps {
  event: Event;
  onBookmarkToggle?: (eventId: string, bookmarked: boolean) => void;
  isNew?: boolean;
}

export const EventCard: React.FC<EventCardProps> = ({ event, onBookmarkToggle, isNew = false }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [isBookmarked, setIsBookmarked] = React.useState(Boolean(event.is_bookmarked));
  const [isSaving, setIsSaving] = React.useState(false);

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error('Please log in to bookmark events.');
      return;
    }
    try {
      setIsSaving(true);
      const res = await eventService.toggleBookmark(event.id, user.id);
      setIsBookmarked(res);
      toast.success(res ? 'Event saved to your bookmarks!' : 'Event removed from bookmarks.');
      if (onBookmarkToggle) onBookmarkToggle(event.id, res);
    } catch {
      toast.error('Could not update bookmark.');
    } finally {
      setIsSaving(false);
    }
  };

  // Determine status
  const now = new Date().getTime();
  const deadline = new Date(event.registration_deadline).getTime();
  const eventTime = new Date(`${event.event_date}T${event.start_time || '10:00'}`).getTime();
  const isPast = eventTime < now;
  const isDeadlinePassed = deadline < now;
  const isFull = event.max_participants ? (event.registration_count || 0) >= event.max_participants : false;

  let statusBadge = <Badge variant="green">REGISTRATION OPEN</Badge>;
  if (event.status === 'cancelled') {
    statusBadge = <Badge variant="red">CANCELLED</Badge>;
  } else if (isPast) {
    statusBadge = <Badge variant="gray">COMPLETED</Badge>;
  } else if (isFull) {
    statusBadge = <Badge variant="red">FULL</Badge>;
  } else if (isDeadlinePassed) {
    statusBadge = <Badge variant="gray">REGISTRATION CLOSED</Badge>;
  }

  // Category badge color
  const categoryVariant =
    event.category === 'TECHNICAL'
      ? 'blue'
      : event.category === 'CULTURAL'
      ? 'purple'
      : event.category === 'SPORTS'
      ? 'green'
      : event.category === 'CAREER'
      ? 'yellow'
      : 'blue';

  return (
    <div className="group relative flex flex-col bg-white border-2 border-[#0A0A0A] rounded-2xl overflow-hidden shadow-retro hover:-translate-x-1 hover:-translate-y-1 hover:shadow-retro-lg transition-all duration-200">
      {/* Top Banner / Image */}
      <div className="relative h-48 w-full bg-gray-100 overflow-hidden border-b-2 border-[#0A0A0A]">
        <img
          src={event.poster_url || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80'}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Overlay Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 items-center">
          <Badge variant={categoryVariant}>{event.category}</Badge>
          {isNew && <Badge variant="yellow">NEW</Badge>}
        </div>

        {/* Bookmark Button */}
        <button
          onClick={handleBookmark}
          disabled={isSaving}
          aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark event'}
          className={`absolute top-3 right-3 p-2 rounded-xl border-2 border-black transition-all ${
            isBookmarked
              ? 'bg-[#FFC83D] text-black shadow-retro-sm'
              : 'bg-white/90 backdrop-blur-sm text-black hover:bg-white'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-black' : ''}`} />
        </button>

        {/* Format Tag */}
        <div className="absolute bottom-3 left-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-black/80 text-white backdrop-blur-sm">
            {event.is_online ? (
              <>
                <Video className="w-3.5 h-3.5 text-[#4F78FF]" />
                <span>ONLINE</span>
              </>
            ) : (
              <>
                <MapPin className="w-3.5 h-3.5 text-[#FFC83D]" />
                <span>{event.city || 'CAMPUS'}</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col p-5">
        {/* Status + Registered Flag */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          {statusBadge}
          {event.is_registered && (
            <span className="text-[11px] font-black uppercase tracking-wider text-[#22C55E] bg-[#EDFCF2] border border-[#22C55E] px-2 py-0.5 rounded-md">
              REGISTERED ✓
            </span>
          )}
        </div>

        {/* Title */}
        <Link to={`/events/${event.id}`} className="block">
          <h3 className="text-lg font-black text-[#0A0A0A] leading-snug line-clamp-2 hover:text-[#4F78FF] transition-colors mb-2">
            {event.title}
          </h3>
        </Link>

        {/* Short Description */}
        <p className="text-xs font-medium text-gray-600 line-clamp-2 mb-4 flex-1">
          {event.description}
        </p>

        {/* College & Details */}
        <div className="flex flex-col gap-2 pt-3 border-t-2 border-gray-100 text-xs font-semibold text-gray-700 mb-4">
          {/* College */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-black font-bold line-clamp-1">{event.college?.name || 'Partner Campus'}</span>
            {event.college?.is_verified && <Badge variant="verified" size="sm" />}
          </div>

          {/* Date & Registrations */}
          <div className="flex items-center justify-between gap-2 text-gray-500 font-medium">
            <div className="flex items-center gap-1.5 text-black font-semibold">
              <Calendar className="w-3.5 h-3.5 text-[#4F78FF]" />
              <span>{formatISTDate(event.event_date, 'date-only')}</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5" />
              <span>{event.registration_count || 0} RSVPs</span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2 mt-auto">
          <Link to={`/events/${event.id}`} className="w-full">
            <Button variant="outline" size="sm" className="w-full justify-between group-hover:bg-[#FFC83D]">
              <span>VIEW DETAILS</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
