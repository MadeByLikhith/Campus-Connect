import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { eventService } from '../../services/eventService';
import { collegeService } from '../../services/collegeService';
import { College, Event, EventCategory, RegistrationType } from '../../types';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { ArrowLeft, Save, Upload } from 'lucide-react';

export const EditEvent: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [colleges, setColleges] = useState<College[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('TECHNICAL');
  const [subcategory, setSubcategory] = useState('');
  const [posterUrl, setPosterUrl] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [isOnline, setIsOnline] = useState(false);
  const [venue, setVenue] = useState('');
  const [city, setCity] = useState('');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [registrationType, setRegistrationType] = useState<RegistrationType>('internal');
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [maxParticipants, setMaxParticipants] = useState<string>('');
  const [eligibility, setEligibility] = useState('');
  const [prizeBenefits, setPrizeBenefits] = useState('');
  const [collegeId, setCollegeId] = useState('');

  useEffect(() => {
    collegeService.getColleges().then(setColleges);
  }, []);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const evt = await eventService.getEventById(id);
        if (!evt) {
          toast.error('Event not found.');
          navigate('/events');
          return;
        }

        // Authorization check
        if (evt.organizer_id !== user?.id && profile?.role !== 'admin') {
          toast.error('You do not have permission to edit this event.');
          navigate(`/events/${id}`);
          return;
        }

        setTitle(evt.title);
        setDescription(evt.description);
        setCategory(evt.category);
        setSubcategory(evt.subcategory || '');
        setPosterUrl(evt.poster_url || '');
        setEventDate(evt.event_date);
        setStartTime(evt.start_time);
        setEndTime(evt.end_time || '');
        setRegistrationDeadline(evt.registration_deadline ? evt.registration_deadline.slice(0, 16) : '');
        setIsOnline(Boolean(evt.is_online));
        setVenue(evt.venue || '');
        setCity(evt.city || '');
        setMeetingUrl(evt.meeting_url || '');
        setRegistrationType(evt.registration_type);
        setRegistrationUrl(evt.registration_url || '');
        setMaxParticipants(evt.max_participants ? String(evt.max_participants) : '');
        setEligibility(evt.eligibility || '');
        setPrizeBenefits(evt.prize_benefits || '');
        setCollegeId(evt.college_id || '');
      } catch {
        toast.error('Failed to load event data.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, user, profile, navigate, toast]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !user) return;

    try {
      setIsSubmitting(true);
      await eventService.updateEvent(
        id,
        {
          title,
          description,
          category,
          subcategory,
          poster_url: posterUrl,
          event_date: eventDate,
          start_time: startTime,
          end_time: endTime,
          registration_deadline: new Date(registrationDeadline).toISOString(),
          is_online: isOnline,
          venue,
          city,
          meeting_url: meetingUrl,
          registration_type: registrationType,
          registration_url: registrationUrl,
          max_participants: maxParticipants ? parseInt(maxParticipants, 10) : undefined,
          eligibility,
          prize_benefits: prizeBenefits,
          college_id: collegeId,
        },
        user.id
      );

      toast.success('Event updated successfully!');
      navigate(`/events/${id}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to update event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-gray-500 font-bold">Loading editor...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 select-none">
      <div>
        <button
          onClick={() => navigate(`/events/${id}`)}
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black hover:text-[#4F78FF]"
        >
          <ArrowLeft className="w-4 h-4" /> Cancel & Back to Event
        </button>
      </div>

      <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-10 shadow-retro-xl space-y-6">
        <h1 className="text-2xl font-black uppercase tracking-tight text-black font-display">
          EDIT EVENT: {title}
        </h1>

        <form onSubmit={handleUpdate} className="space-y-5">
          <Input
            label="Event Title"
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Category"
              value={category}
              onChange={e => setCategory(e.target.value as EventCategory)}
              options={[
                { value: 'TECHNICAL', label: 'Technical' },
                { value: 'CULTURAL', label: 'Cultural' },
                { value: 'ACADEMIC', label: 'Academic' },
                { value: 'SPORTS', label: 'Sports' },
                { value: 'CAREER', label: 'Career' },
                { value: 'SOCIAL', label: 'Social' },
                { value: 'OTHER', label: 'Other' },
              ]}
            />
            <Input
              label="Subcategory / Tag"
              value={subcategory}
              onChange={e => setSubcategory(e.target.value)}
            />
          </div>

          <Textarea
            label="Description"
            value={description}
            onChange={e => setDescription(e.target.value)}
            rows={5}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input
              label="Event Date"
              type="date"
              value={eventDate}
              onChange={e => setEventDate(e.target.value)}
              required
            />
            <Input
              label="Start Time"
              value={startTime}
              onChange={e => setStartTime(e.target.value)}
              required
            />
            <Input
              label="End Time"
              value={endTime}
              onChange={e => setEndTime(e.target.value)}
            />
          </div>

          <Input
            label="Registration Deadline"
            type="datetime-local"
            value={registrationDeadline}
            onChange={e => setRegistrationDeadline(e.target.value)}
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Venue"
              value={venue}
              onChange={e => setVenue(e.target.value)}
            />
            <Input
              label="City"
              value={city}
              onChange={e => setCity(e.target.value)}
            />
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              rightIcon={<Save className="w-4 h-4" />}
            >
              SAVE CHANGES
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
