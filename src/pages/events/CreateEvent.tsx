import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { eventService } from '../../services/eventService';
import { collegeService } from '../../services/collegeService';
import { College, EventCategory, RegistrationType } from '../../types';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import {
  Upload,
  Calendar,
  Clock,
  MapPin,
  Video,
  Trophy,
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export const CreateEvent: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const toast = useToast();

  const [colleges, setColleges] = useState<College[]>([]);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('TECHNICAL');
  const [subcategory, setSubcategory] = useState('Hackathon');
  const [posterUrl, setPosterUrl] = useState('');
  const [posterPreview, setPosterPreview] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('10:00 AM');
  const [endTime, setEndTime] = useState('05:00 PM');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [isOnline, setIsOnline] = useState(false);
  const [venue, setVenue] = useState('Main Campus Auditorium');
  const [city, setCity] = useState('Visakhapatnam');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [registrationType, setRegistrationType] = useState<RegistrationType>('internal');
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [maxParticipants, setMaxParticipants] = useState<string>('200');
  const [eligibility, setEligibility] = useState('Open to all college students with valid student ID');
  const [prizeBenefits, setPrizeBenefits] = useState('Certificates for all participants + Cash prize for winners');
  const [collegeId, setCollegeId] = useState(profile?.college_id || '');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    async function loadColleges() {
      const list = await collegeService.getColleges();
      setColleges(list);
      if (!collegeId && list.length > 0) {
        setCollegeId(list[0].id);
      }
    }
    loadColleges();
  }, [collegeId]);

  const isVerifiedUser =
    profile?.role === 'admin' ||
    profile?.verification_status === 'verified' ||
    profile?.verification_status === 'approved' ||
    Boolean(profile?.is_verified);

  // Poster upload handler
  const handlePosterChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const url = await eventService.uploadPoster(file);
      setPosterUrl(url);
      setPosterPreview(url);
      toast.success('Event poster uploaded!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload poster.');
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Event title is required.';
    if (!description.trim()) errs.description = 'Description is required.';
    if (!category) errs.category = 'Category is required.';
    if (!eventDate) errs.eventDate = 'Event date is required.';
    if (!registrationDeadline) errs.registrationDeadline = 'Registration deadline is required.';

    if (eventDate && registrationDeadline) {
      const eTime = new Date(eventDate).getTime();
      const dTime = new Date(registrationDeadline).getTime();
      if (dTime > eTime + 24 * 3600 * 1000) {
        errs.registrationDeadline = 'Registration deadline cannot be after the event date.';
      }
    }

    if (registrationType === 'external' && !registrationUrl.trim()) {
      errs.registrationUrl = 'External registration URL is required.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async (status: 'published' | 'draft') => {
    if (!user) {
      toast.error('Please log in to create an event.');
      return;
    }
    if (status === 'published' && !isVerifiedUser) {
      toast.error('Student verification required: Only verified students can publish live events. You can save this event as a draft.');
      return;
    }
    if (!validate()) {
      toast.error('Please fill in all required fields.');
      return;
    }

    try {
      setIsSubmitting(true);
      const newEvt = await eventService.createEvent(
        {
          title,
          description,
          category,
          subcategory,
          poster_url: posterUrl || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
          event_date: eventDate,
          start_time: startTime,
          end_time: endTime,
          registration_deadline: new Date(registrationDeadline).toISOString(),
          is_online: isOnline,
          venue: isOnline ? 'Online' : venue,
          city: isOnline ? 'Online' : city,
          meeting_url: meetingUrl,
          registration_type: registrationType,
          registration_url: registrationUrl,
          max_participants: maxParticipants ? parseInt(maxParticipants, 10) : undefined,
          eligibility,
          prize_benefits: prizeBenefits,
          college_id: collegeId,
          status,
        },
        user.id
      );

      toast.success(status === 'published' ? 'Event published successfully! Broadcasting across campuses.' : 'Draft saved.');
      navigate(`/events/${newEvt.id}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create event.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 select-none">
      {/* Back button */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black hover:text-[#4F78FF]"
        >
          <ArrowLeft className="w-4 h-4" /> Cancel & Back
        </button>
      </div>

      <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-10 shadow-retro-xl space-y-8">
        <div>
          <span className="text-xs font-black uppercase tracking-widest text-[#4F78FF] bg-[#EEF3FF] px-3 py-1 rounded-md border border-[#4F78FF]/30">
            EVENT ORGANIZER PORTAL
          </span>
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-2">
            CREATE CAMPUS EVENT
          </h1>
          <p className="text-sm font-semibold text-gray-600 mt-1">
            Publish your hackathon, workshop, or fest to reach students across verified colleges.
          </p>
        </div>

        {isVerifiedUser ? (
          <div className="p-4 rounded-2xl bg-[#DCFCE7] border-2 border-[#16A34A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-retro-sm">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] flex-shrink-0" />
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-black flex items-center gap-2">
                  <span>✓ VERIFIED STUDENT ORGANIZER</span>
                  <Badge variant="verified" size="sm" />
                </h4>
                <p className="text-xs font-semibold text-gray-700 mt-0.5">
                  Your student identity is verified. You are authorized to publish live campus events across all partner colleges.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-[#FFF9E6] border-2 border-[#FFC83D] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-retro-sm">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#B45309] flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-black uppercase tracking-wider text-black">
                  STUDENT VERIFICATION REQUIRED TO PUBLISH
                </h4>
                <p className="text-xs font-semibold text-gray-700 mt-0.5">
                  To protect our student community, only verified college students can publish live events. You can save this event as a draft now, or submit your college ID for instant verification.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => navigate('/profile?verify=true')}
              className="whitespace-nowrap flex-shrink-0"
            >
              VERIFY ACCOUNT →
            </Button>
          </div>
        )}

        <form onSubmit={e => { e.preventDefault(); handleSave('published'); }} className="space-y-6">
          {/* 1. Basic Details */}
          <div className="space-y-4">
            <h3 className="text-base font-black uppercase tracking-wider text-black border-b-2 border-gray-100 pb-2">
              1. BASIC DETAILS
            </h3>

            <Input
              label="Event Title"
              placeholder="e.g. AI Innovation Hackathon 2026"
              value={title}
              onChange={e => setTitle(e.target.value)}
              error={errors.title}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Primary Category"
                value={category}
                onChange={e => setCategory(e.target.value as EventCategory)}
                options={[
                  { value: 'TECHNICAL', label: 'Technical (Hackathons, Coding, AI)' },
                  { value: 'CULTURAL', label: 'Cultural (Dance, Music, Drama)' },
                  { value: 'ACADEMIC', label: 'Academic (Seminars, Conferences)' },
                  { value: 'SPORTS', label: 'Sports (Tournaments, Esports)' },
                  { value: 'CAREER', label: 'Career (Placements, Internships)' },
                  { value: 'SOCIAL', label: 'Social & Student Clubs' },
                  { value: 'OTHER', label: 'Other Opportunity' },
                ]}
              />

              <Input
                label="Subcategory / Tag (Optional)"
                placeholder="e.g. Web3, Robotics, Battle of Bands"
                value={subcategory}
                onChange={e => setSubcategory(e.target.value)}
              />
            </div>

            <Textarea
              label="Event Description"
              placeholder="Provide complete event agenda, problem statements, team requirements, and perks..."
              value={description}
              onChange={e => setDescription(e.target.value)}
              error={errors.description}
              rows={5}
              required
            />

            <Select
              label="Host College Campus"
              value={collegeId}
              onChange={e => setCollegeId(e.target.value)}
            >
              {colleges.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </Select>
          </div>

          {/* 2. Poster Upload */}
          <div className="space-y-4 pt-4 border-t-2 border-gray-100">
            <h3 className="text-base font-black uppercase tracking-wider text-black border-b-2 border-gray-100 pb-2">
              2. EVENT POSTER
            </h3>

            <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-2xl bg-gray-50 border-2 border-dashed border-black">
              {posterPreview ? (
                <div className="w-full sm:w-48 h-32 rounded-xl overflow-hidden border-2 border-black flex-shrink-0">
                  <img src={posterPreview} alt="Preview" className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="w-full sm:w-48 h-32 rounded-xl bg-gray-200 border-2 border-black flex items-center justify-center text-gray-400 font-bold text-xs uppercase flex-shrink-0">
                  No Poster Selected
                </div>
              )}

              <div className="flex-1 space-y-2 text-center sm:text-left">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-[#FFC83D] border-2 border-black rounded-xl text-xs font-black uppercase tracking-wider text-black cursor-pointer shadow-retro-sm transition-all">
                  <Upload className="w-4 h-4" />
                  <span>Choose Image File</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePosterChange}
                    className="hidden"
                  />
                </label>
                <p className="text-xs text-gray-500 font-medium">
                  High-res banner recommended (16:9 or 4:3 ratio). Max 5MB JPG, PNG, or WebP.
                </p>
              </div>
            </div>
          </div>

          {/* 3. Schedule & Deadlines */}
          <div className="space-y-4 pt-4 border-t-2 border-gray-100">
            <h3 className="text-base font-black uppercase tracking-wider text-black border-b-2 border-gray-100 pb-2">
              3. SCHEDULE & DEADLINES
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Event Date"
                type="date"
                value={eventDate}
                onChange={e => setEventDate(e.target.value)}
                error={errors.eventDate}
                required
              />

              <Input
                label="Start Time"
                type="text"
                placeholder="10:00 AM"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                required
              />

              <Input
                label="End Time"
                type="text"
                placeholder="05:00 PM"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
              />
            </div>

            <Input
              label="Registration Deadline Date & Time"
              type="datetime-local"
              value={registrationDeadline}
              onChange={e => setRegistrationDeadline(e.target.value)}
              error={errors.registrationDeadline}
              helperText="Students will not be able to RSVP after this deadline."
              required
            />
          </div>

          {/* 4. Format & Location */}
          <div className="space-y-4 pt-4 border-t-2 border-gray-100">
            <h3 className="text-base font-black uppercase tracking-wider text-black border-b-2 border-gray-100 pb-2">
              4. LOCATION & FORMAT
            </h3>

            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer font-bold text-sm">
                <input
                  type="radio"
                  name="format"
                  checked={!isOnline}
                  onChange={() => setIsOnline(false)}
                  className="w-4 h-4 text-[#4F78FF]"
                />
                <span>In-Person / On Campus</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer font-bold text-sm">
                <input
                  type="radio"
                  name="format"
                  checked={isOnline}
                  onChange={() => setIsOnline(true)}
                  className="w-4 h-4 text-[#4F78FF]"
                />
                <span>Online / Virtual</span>
              </label>
            </div>

            {!isOnline ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Venue / Hall"
                  placeholder="e.g. APJ Abdul Kalam Auditorium"
                  value={venue}
                  onChange={e => setVenue(e.target.value)}
                  required
                />
                <Input
                  label="City"
                  placeholder="e.g. Visakhapatnam"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  required
                />
              </div>
            ) : (
              <Input
                label="Online Meeting URL / Platform"
                placeholder="e.g. https://meet.google.com/xyz-abc or Zoom"
                value={meetingUrl}
                onChange={e => setMeetingUrl(e.target.value)}
              />
            )}
          </div>

          {/* 5. Registration Rules & Limits */}
          <div className="space-y-4 pt-4 border-t-2 border-gray-100">
            <h3 className="text-base font-black uppercase tracking-wider text-black border-b-2 border-gray-100 pb-2">
              5. REGISTRATION SETTINGS
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Registration Mode"
                value={registrationType}
                onChange={e => setRegistrationType(e.target.value as RegistrationType)}
                options={[
                  { value: 'internal', label: 'Internal 1-Click Campus Connect RSVP' },
                  { value: 'external', label: 'External Link (Google Form / Unstop / Devfolio)' },
                ]}
              />

              <Input
                label="Maximum Participants (Capacity)"
                type="number"
                placeholder="e.g. 200 (leave blank for unlimited)"
                value={maxParticipants}
                onChange={e => setMaxParticipants(e.target.value)}
              />
            </div>

            {registrationType === 'external' && (
              <Input
                label="External Registration URL"
                type="url"
                placeholder="https://forms.gle/..."
                value={registrationUrl}
                onChange={e => setRegistrationUrl(e.target.value)}
                error={errors.registrationUrl}
                required
              />
            )}

            <Input
              label="Eligibility Criteria"
              placeholder="e.g. All B.Tech students, 1st to 4th year"
              value={eligibility}
              onChange={e => setEligibility(e.target.value)}
            />

            <Input
              label="Prizes & Benefits"
              placeholder="e.g. ₹50,000 Cash Pool, Swag Kits, Certificates"
              value={prizeBenefits}
              onChange={e => setPrizeBenefits(e.target.value)}
            />
          </div>

          {/* Submit Actions */}
          <div className="pt-6 border-t-2 border-gray-100 flex flex-col sm:flex-row items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={() => handleSave('draft')}
              disabled={isSubmitting}
            >
              SAVE DRAFT
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting || !isVerifiedUser}
              isLoading={isSubmitting}
              rightIcon={<CheckCircle2 className="w-5 h-5" />}
              title={!isVerifiedUser ? 'Student verification required to publish' : undefined}
            >
              {isVerifiedUser ? 'PUBLISH EVENT NOW' : 'VERIFICATION REQUIRED TO PUBLISH'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
