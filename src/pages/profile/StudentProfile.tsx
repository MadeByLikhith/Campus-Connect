import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { profileService } from '../../services/profileService';
import { connectionService } from '../../services/connectionService';
import { eventService } from '../../services/eventService';
import { messageService } from '../../services/messageService';
import { certificateService } from '../../services/certificateService';
import { Event, Profile, ProfileCertificate } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  GraduationCap,
  Sparkles,
  ArrowLeft,
  UserPlus,
  Check,
  Clock,
  MessageSquare,
  Code,
  Heart,
  Calendar,
  Award,
  Building2,
  ZoomIn,
  X,
  Trophy,
} from 'lucide-react';

export const StudentProfile: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [student, setStudent] = useState<Profile | null>(null);
  const [attendedEvents, setAttendedEvents] = useState<Event[]>([]);
  const [certificates, setCertificates] = useState<ProfileCertificate[]>([]);
  const [activeCertPreview, setActiveCertPreview] = useState<ProfileCertificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<'none' | 'pending_sent' | 'pending_received' | 'connected'>('none');
  const [isConnecting, setIsConnecting] = useState(false);

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        setLoading(true);
        // If own profile, redirect to /profile
        if (user && user.id === id) {
          navigate('/profile', { replace: true });
          return;
        }

        const data = await profileService.getProfile(id);
        if (!data) {
          toast.error('Student profile not found.');
          navigate('/discover');
          return;
        }
        setStudent(data);

        // Check connection status, attended events, and certificates
        const [connRes, evtsRes, certsRes] = await Promise.all([
          user ? connectionService.getConnectionStatus(user.id, id) : Promise.resolve({ status: 'none' as const }),
          eventService.getEvents({ userId: id, onlyMyRsvps: true, pageSize: 2 }),
          certificateService.getCertificates(id),
        ]);

        setConnectionStatus(connRes.status);
        setAttendedEvents(evtsRes.events);
        setCertificates(certsRes);
      } catch {
        toast.error('Failed to load student profile.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, user, navigate, toast]);

  if (loading || !student) {
    return (
      <div className="max-w-4xl mx-auto py-12 text-center">
        <p className="text-sm font-bold text-gray-500">Loading student profile...</p>
      </div>
    );
  }

  const handleConnect = async () => {
    if (!user) {
      toast.error('Please log in to connect.');
      navigate('/login');
      return;
    }
    try {
      setIsConnecting(true);
      const res = await connectionService.sendConnectionRequest(user.id, student.id);
      if (res.success) {
        setConnectionStatus('pending_sent');
        toast.success(`Connection request sent to ${student.full_name}!`);
      } else {
        toast.info(res.message);
      }
    } catch {
      toast.error('Failed to send connection request.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleOpenChat = async () => {
    if (!user) {
      toast.error('Please log in to chat.');
      navigate('/login');
      return;
    }
    try {
      const convId = await messageService.getOrCreateDirectConversation(user.id, student.id);
      navigate(`/messages?conv=${convId}`);
    } catch {
      toast.error('Could not open conversation.');
    }
  };

  const getCategoryBadgeClass = (category?: string) => {
    switch (category) {
      case 'Technical':
      case 'Hackathon':
        return 'bg-[#EEF3FF] text-[#4F78FF] border-[#4F78FF]/40';
      case 'Workshop':
      case 'Course':
        return 'bg-[#F3E8FF] text-[#A855F7] border-[#A855F7]/40';
      case 'Competition':
      case 'Sports':
        return 'bg-[#FFF7D6] text-black border-black/30';
      case 'Internship':
        return 'bg-[#DCFCE7] text-[#16A34A] border-[#16A34A]/40';
      case 'Cultural':
      case 'Non-Technical':
        return 'bg-[#FFE4E6] text-[#E11D48] border-[#E11D48]/40';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 select-none">
      {/* Back Button */}
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black hover:text-[#4F78FF] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> BACK
        </button>
      </div>

      {/* Profile Header Banner */}
      <div className="bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl">
        <div className="h-32 sm:h-44 bg-gradient-to-r from-[#4F78FF] via-[#A855F7] to-[#FFC83D] border-b-3 border-black relative" />

        <div className="px-6 sm:px-8 pb-6 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 mb-4">
            <div className="flex items-end gap-4">
              <Avatar
                src={student.avatar_url}
                name={student.full_name}
                id={student.id}
                size="xl"
                className="w-24 h-24 sm:w-28 sm:h-28 border-4 border-black bg-white"
              />
              <div className="space-y-1 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl font-black text-black font-display">
                    {student.full_name}
                  </h1>
                  {student.is_verified && <Badge variant="verified" size="sm" />}
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                  <GraduationCap className="w-4 h-4 text-[#4F78FF]" />
                  <span>
                    {student.degree} in {student.branch || 'Engineering'} • {student.year}
                  </span>
                </div>
                <p className="text-xs font-bold text-gray-500">
                  {student.college_name || 'Campus Student'}
                </p>
              </div>
            </div>

            {/* Connection / Message Action Buttons */}
            <div className="flex items-center gap-2.5">
              {connectionStatus === 'connected' ? (
                <>
                  <Button variant="green" size="md" disabled>
                    <Check className="w-4 h-4 mr-1" /> CONNECTED
                  </Button>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={handleOpenChat}
                    leftIcon={<MessageSquare className="w-4 h-4" />}
                  >
                    MESSAGE
                  </Button>
                </>
              ) : connectionStatus === 'pending_sent' ? (
                <Button variant="outline" size="md" className="bg-[#FFF7D6]" disabled>
                  <Clock className="w-4 h-4 mr-1" /> REQUEST SENT
                </Button>
              ) : connectionStatus === 'pending_received' ? (
                <Link to="/connections">
                  <Button variant="primary" size="md">
                    RESPOND TO REQUEST
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleConnect}
                  isLoading={isConnecting}
                  leftIcon={<UserPlus className="w-4 h-4" />}
                >
                  CONNECT
                </Button>
              )}
            </div>
          </div>

          {/* Bio */}
          {student.bio && (
            <div className="pt-4 border-t-2 border-gray-100">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-400 mb-1">
                ABOUT
              </h4>
              <p className="text-sm font-medium text-gray-800 leading-relaxed max-w-2xl">
                {student.bio}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Skills & Interests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-retro space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code className="w-5 h-5 text-[#4F78FF]" />
              <h3 className="text-base font-black uppercase text-black">SKILLS</h3>
            </div>
            <span className="text-xs font-black px-2 py-0.5 rounded-full bg-[#EEF3FF] text-[#4F78FF]">
              {student.skills?.length || 0}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(student.skills || []).map((skill, idx) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-xl bg-[#EEF3FF] text-[#4F78FF] font-black text-xs uppercase border border-[#4F78FF]/30"
              >
                {skill}
              </span>
            ))}
            {(!student.skills || student.skills.length === 0) && (
              <p className="text-xs text-gray-500 italic">No skills listed yet.</p>
            )}
          </div>
        </div>

        <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-retro space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-[#FFC83D]" />
              <h3 className="text-base font-black uppercase text-black">INTERESTS</h3>
            </div>
            <span className="text-xs font-black px-2 py-0.5 rounded-full bg-[#FFF7D6] text-black">
              {student.interests?.length || 0}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(student.interests || []).map((interest, idx) => (
              <span
                key={idx}
                className="px-3 py-1 rounded-xl bg-[#FFF7D6] text-black font-black text-xs uppercase border border-black/20"
              >
                {interest}
              </span>
            ))}
            {(!student.interests || student.interests.length === 0) && (
              <p className="text-xs text-gray-500 italic">No interests selected yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Certifications & Achievements Gallery */}
      <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-retro-lg space-y-6">
        <div className="flex items-center justify-between pb-4 border-b-2 border-gray-100">
          <div className="flex items-center gap-2.5">
            <Award className="w-6 h-6 text-[#A855F7]" />
            <h2 className="text-xl font-black uppercase tracking-tight text-black font-display">
              CERTIFICATIONS & ACHIEVEMENTS
            </h2>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-purple-100 text-[#A855F7] border border-[#A855F7]/30">
              {certificates.length}
            </span>
          </div>
        </div>

        {certificates.length === 0 ? (
          <div className="text-center py-10 px-4 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 space-y-2">
            <Trophy className="w-8 h-8 text-gray-400 mx-auto" />
            <p className="text-xs font-bold text-gray-500">
              No certifications or achievements added yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map(cert => (
              <div
                key={cert.id}
                className="group bg-white border-2 border-black rounded-2xl overflow-hidden shadow-retro transition-all hover:-translate-y-1 hover:shadow-retro-md flex flex-col justify-between"
              >
                <div
                  onClick={() => setActiveCertPreview(cert)}
                  className="relative aspect-video bg-gray-100 border-b-2 border-black cursor-pointer overflow-hidden group/img"
                >
                  <img
                    src={cert.image_path}
                    alt={cert.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover/img:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-black tracking-wider uppercase">
                    <ZoomIn className="w-4 h-4" /> Click to view
                  </div>
                  {cert.category && (
                    <span
                      className={`absolute top-2 left-2 px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider border shadow-sm ${getCategoryBadgeClass(
                        cert.category
                      )}`}
                    >
                      {cert.category}
                    </span>
                  )}
                </div>

                <div className="p-4 space-y-1.5">
                  <h3
                    onClick={() => setActiveCertPreview(cert)}
                    className="font-black text-sm text-black line-clamp-1 hover:text-[#4F78FF] cursor-pointer"
                    title={cert.title}
                  >
                    {cert.title}
                  </h3>
                  {cert.issuer && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                      <Building2 className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                      <span className="line-clamp-1">{cert.issuer}</span>
                    </div>
                  )}
                  {cert.certificate_date && (
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500">
                      <Calendar className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                      <span>{cert.certificate_date}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {activeCertPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-4xl bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl max-h-[90vh] flex flex-col">
            <div className="p-4 border-b-2 border-black flex items-center justify-between bg-[#FFF7D6]">
              <div>
                <h3 className="text-base sm:text-lg font-black uppercase text-black line-clamp-1">
                  {activeCertPreview.title}
                </h3>
                {activeCertPreview.issuer && (
                  <p className="text-xs font-bold text-gray-700">
                    {activeCertPreview.issuer} • {activeCertPreview.certificate_date}
                  </p>
                )}
              </div>
              <button
                onClick={() => setActiveCertPreview(null)}
                className="p-1.5 rounded-xl border-2 border-black bg-white hover:bg-gray-100 text-black shadow-retro-sm transition-all"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 sm:p-6 space-y-4">
              <div className="border-2 border-black rounded-2xl overflow-hidden bg-black flex items-center justify-center">
                <img
                  src={activeCertPreview.image_path}
                  alt={activeCertPreview.title}
                  className="max-h-[60vh] w-auto object-contain mx-auto"
                />
              </div>

              {activeCertPreview.description && (
                <div className="p-4 bg-gray-50 border-2 border-black rounded-xl">
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-500 mb-1">
                    DETAILS & CREDENTIALS
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-gray-800 leading-relaxed">
                    {activeCertPreview.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
