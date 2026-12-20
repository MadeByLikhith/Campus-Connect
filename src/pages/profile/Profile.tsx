import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { profileService } from '../../services/profileService';
import { eventService } from '../../services/eventService';
import { connectionService } from '../../services/connectionService';
import { certificateService } from '../../services/certificateService';
import { collegeService } from '../../services/collegeService';
import { ProfileCertificate, CertificateCategory, College, EventRegistration } from '../../types';
import {
  PREDEFINED_SKILLS,
  ALL_PREDEFINED_INTERESTS,
  CERTIFICATE_CATEGORIES,
} from '../../lib/profileConstants';
import { Avatar } from '../../components/ui/Avatar';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Select } from '../../components/ui/Select';
import { formatISTDate } from '../../lib/utils';
import {
  GraduationCap,
  Sparkles,
  Edit,
  MapPin,
  Calendar,
  Users,
  Trophy,
  CheckCircle2,
  Code,
  Heart,
  Camera,
  Award,
  Plus,
  Trash2,
  X,
  Search,
  Building2,
  ExternalLink,
  ZoomIn,
  AlertTriangle,
  Upload,
  ShieldCheck,
  Clock,
  RotateCcw,
  CalendarDays,
  FileCheck,
} from 'lucide-react';

export const Profile: React.FC = () => {
  const { user, profile, updateLocalProfile } = useAuth();
  const toast = useToast();
  const [searchParams] = useSearchParams();

  // Modals & form state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [metrics, setMetrics] = useState({ connections: 0, eventsAttended: 0, eventsCreated: 0 });

  // Upcoming registrations state
  const [upcomingRegistrations, setUpcomingRegistrations] = useState<EventRegistration[]>([]);
  const [loadingUpcoming, setLoadingUpcoming] = useState(true);
  const [cancellingRsvpId, setCancellingRsvpId] = useState<string | null>(null);

  // Colleges list
  const [colleges, setColleges] = useState<College[]>([]);

  // Verification modal state
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifCollegeId, setVerifCollegeId] = useState(profile?.college_id || '');
  const [verifCollegeName, setVerifCollegeName] = useState(profile?.college_name || '');
  const [verifStudentId, setVerifStudentId] = useState('');
  const [verifDegree, setVerifDegree] = useState(profile?.degree || 'B.Tech');
  const [verifBranch, setVerifBranch] = useState(profile?.branch || '');
  const [verifYear, setVerifYear] = useState(profile?.year || '3rd Year');
  const [verifIdCardFile, setVerifIdCardFile] = useState<File | null>(null);
  const [verifIdCardPreview, setVerifIdCardPreview] = useState(profile?.college_id_card_url || '');
  const [isSubmittingVerif, setIsSubmittingVerif] = useState(false);

  // Certificates state
  const [certificates, setCertificates] = useState<ProfileCertificate[]>([]);
  const [loadingCertificates, setLoadingCertificates] = useState(true);
  const [activeCertificatePreview, setActiveCertificatePreview] = useState<ProfileCertificate | null>(null);
  const [certificateToDelete, setCertificateToDelete] = useState<ProfileCertificate | null>(null);
  const [isDeletingCert, setIsDeletingCert] = useState(false);

  // Add / Edit Certificate modal state
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [editingCertId, setEditingCertId] = useState<string | null>(null);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certCategory, setCertCategory] = useState<CertificateCategory>('Technical');
  const [certDate, setCertDate] = useState('');
  const [certDescription, setCertDescription] = useState('');
  const [certImageFile, setCertImageFile] = useState<File | null>(null);
  const [certImagePreview, setCertImagePreview] = useState('');
  const [isSavingCert, setIsSavingCert] = useState(false);

  // Edit form state
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [degree, setDegree] = useState(profile?.degree || 'B.Tech');
  const [branch, setBranch] = useState(profile?.branch || '');
  const [year, setYear] = useState(profile?.year || '3rd Year');
  const [graduationYear, setGraduationYear] = useState(profile?.graduation_year || '2027');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');

  // Skills & Interests edit state
  const [selectedSkills, setSelectedSkills] = useState<string[]>(profile?.skills || []);
  const [skillInput, setSkillInput] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile?.interests || []);
  const [interestInput, setInterestInput] = useState('');

  // Synchronize form when profile changes
  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setBio(profile.bio || '');
      setDegree(profile.degree || 'B.Tech');
      setBranch(profile.branch || '');
      setYear(profile.year || '3rd Year');
      setGraduationYear(profile.graduation_year || '2027');
      setAvatarUrl(profile.avatar_url || '');
      setSelectedSkills(profile.skills || []);
      setSelectedInterests(profile.interests || []);
      setVerifCollegeId(profile.college_id || '');
      setVerifCollegeName(profile.college_name || '');
      setVerifDegree(profile.degree || 'B.Tech');
      setVerifBranch(profile.branch || '');
      setVerifYear(profile.year || '3rd Year');
      if (profile.college_id_card_url) {
        setVerifIdCardPreview(profile.college_id_card_url);
      }
    }
  }, [profile]);

  // Check URL query param ?verify=true
  useEffect(() => {
    if (searchParams.get('verify') === 'true') {
      setVerifyModalOpen(true);
    }
  }, [searchParams]);

  // Load metrics, upcoming registrations & certificates
  const refreshProfileData = async () => {
    if (!profile) return;
    try {
      const [conns, attendedCount, upcomingRegs, userEventsRes, certs, collegeList] = await Promise.all([
        connectionService.getConnections(profile.id),
        eventService.getUserEventsAttendedCount(profile.id),
        eventService.getUserUpcomingRegistrations(profile.id),
        eventService.getEvents({ userId: profile.id, status: 'all' }),
        certificateService.getCertificates(profile.id),
        collegeService.getColleges(),
      ]);
      const accepted = conns.filter(c => c.status === 'accepted');
      const userCreated = userEventsRes.events.filter(e => e.organizer_id === profile.id);
      setMetrics({
        connections: accepted.length,
        eventsAttended: attendedCount,
        eventsCreated: userCreated.length,
      });
      setUpcomingRegistrations(upcomingRegs);
      setCertificates(certs);
      setColleges(collegeList);
    } catch (err) {
      console.error('Error loading profile data:', err);
    } finally {
      setLoadingCertificates(false);
      setLoadingUpcoming(false);
    }
  };

  useEffect(() => {
    refreshProfileData();
  }, [profile]);

  if (!profile) return null;

  const myConnections = metrics.connections;
  const eventsAttendedCount = metrics.eventsAttended;
  const buildsAndSkillsCount = profile.skills?.length || 0;

  // Filtered skill suggestions
  const filteredSkillSuggestions = useMemo(() => {
    const query = skillInput.trim().toLowerCase();
    return PREDEFINED_SKILLS.filter(
      s =>
        !selectedSkills.some(existing => existing.toLowerCase() === s.toLowerCase()) &&
        (query === '' || s.toLowerCase().includes(query))
    );
  }, [skillInput, selectedSkills]);

  // Filtered interest suggestions
  const filteredInterestSuggestions = useMemo(() => {
    const query = interestInput.trim().toLowerCase();
    return ALL_PREDEFINED_INTERESTS.filter(
      i =>
        !selectedInterests.some(existing => existing.toLowerCase() === i.toLowerCase()) &&
        (query === '' || i.toLowerCase().includes(query))
    );
  }, [interestInput, selectedInterests]);

  // Add / remove skills
  const handleAddSkill = (skillToAdd: string) => {
    const cleaned = skillToAdd.trim();
    if (!cleaned) return;
    if (selectedSkills.some(s => s.toLowerCase() === cleaned.toLowerCase())) {
      toast.info(`"${cleaned}" is already added.`);
      return;
    }
    setSelectedSkills(prev => [...prev, cleaned]);
    setSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSelectedSkills(prev => prev.filter(s => s !== skillToRemove));
  };

  // Add / remove interests
  const handleAddInterest = (interestToAdd: string) => {
    const cleaned = interestToAdd.trim();
    if (!cleaned) return;
    if (selectedInterests.some(i => i.toLowerCase() === cleaned.toLowerCase())) {
      toast.info(`"${cleaned}" is already added.`);
      return;
    }
    setSelectedInterests(prev => [...prev, cleaned]);
    setInterestInput('');
  };

  const handleRemoveInterest = (interestToRemove: string) => {
    setSelectedInterests(prev => prev.filter(i => i !== interestToRemove));
  };

  // Avatar upload
  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await profileService.uploadAvatar(file);
      setAvatarUrl(url);
      toast.success('Avatar uploaded!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload photo.');
    }
  };

  // Save main profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const updated = await profileService.updateProfile(profile.id, {
        full_name: fullName,
        bio,
        degree,
        branch,
        year,
        graduation_year: graduationYear,
        avatar_url: avatarUrl,
        skills: selectedSkills,
        interests: selectedInterests,
      });
      updateLocalProfile(updated);
      setEditModalOpen(false);
      toast.success('Profile updated successfully!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  // Open add certificate modal
  const handleOpenAddCertificate = () => {
    setEditingCertId(null);
    setCertTitle('');
    setCertIssuer('');
    setCertCategory('Technical');
    setCertDate(new Date().toISOString().split('T')[0]);
    setCertDescription('');
    setCertImageFile(null);
    setCertImagePreview('');
    setCertModalOpen(true);
  };

  // Open edit certificate modal
  const handleOpenEditCertificate = (cert: ProfileCertificate) => {
    setEditingCertId(cert.id);
    setCertTitle(cert.title);
    setCertIssuer(cert.issuer || '');
    setCertCategory((cert.category as CertificateCategory) || 'Technical');
    setCertDate(cert.certificate_date || '');
    setCertDescription(cert.description || '');
    setCertImageFile(null);
    setCertImagePreview(cert.image_path);
    setCertModalOpen(true);
  };

  // Certificate image picker
  const handleCertImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
      toast.error('Certificate image must be JPG, PNG or WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Certificate image is too large. Maximum size is 5MB.');
      return;
    }

    setCertImageFile(file);
    const reader = new FileReader();
    reader.onload = () => setCertImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  // Save certificate
  const handleSaveCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (!certTitle.trim()) {
      toast.error('Certificate title is required.');
      return;
    }

    if (!editingCertId && !certImageFile && !certImagePreview) {
      toast.error('Please select a certificate image.');
      return;
    }

    try {
      setIsSavingCert(true);
      let imagePath = certImagePreview;

      // Upload image to Supabase Storage if new file selected
      if (certImageFile) {
        imagePath = await certificateService.uploadCertificateImage(certImageFile, profile.id);
      }

      if (editingCertId) {
        // Update existing certificate
        const updated = await certificateService.updateCertificate(
          editingCertId,
          {
            title: certTitle,
            issuer: certIssuer,
            category: certCategory,
            certificate_date: certDate,
            description: certDescription,
            image_path: imagePath,
          },
          profile.id
        );
        setCertificates(prev => prev.map(c => (c.id === editingCertId ? updated : c)));
        toast.success('Certificate updated successfully!');
      } else {
        // Add new certificate
        const created = await certificateService.addCertificate({
          user_id: profile.id,
          title: certTitle,
          issuer: certIssuer,
          category: certCategory,
          certificate_date: certDate,
          description: certDescription,
          image_path: imagePath,
        });
        setCertificates(prev => [created, ...prev]);
        toast.success('Certificate uploaded successfully!');
      }

      setCertModalOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save certificate.');
    } finally {
      setIsSavingCert(false);
    }
  };

  // Confirm delete certificate
  const handleConfirmDeleteCert = async () => {
    if (!certificateToDelete || !profile) return;
    try {
      setIsDeletingCert(true);
      await certificateService.deleteCertificate(
        certificateToDelete.id,
        certificateToDelete.image_path,
        profile.id
      );
      setCertificates(prev => prev.filter(c => c.id !== certificateToDelete.id));
      toast.success('Certificate deleted successfully.');
      setCertificateToDelete(null);
    } catch {
      toast.error('Failed to delete certificate.');
    } finally {
      setIsDeletingCert(false);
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

  // Verification status flags
  const isVerified = Boolean(
    profile.is_verified ||
    profile.verification_status === 'verified' ||
    profile.verification_status === 'approved'
  );
  const isPending = profile.verification_status === 'pending';
  const isRejected = profile.verification_status === 'rejected' || profile.verification_status === 'resubmission_required';
  const isUnverified = !isVerified && !isPending && !isRejected;

  // Handle ID card file selection
  const handleIdCardFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('College ID file must be under 5MB.');
      return;
    }

    setVerifIdCardFile(file);
    setVerifIdCardPreview(URL.createObjectURL(file));
    toast.success('Document attached. Click Submit to verify.');
  };

  // Submit verification request
  const handleSubmitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    if (!verifCollegeName.trim()) {
      toast.error('Please enter your college name.');
      return;
    }

    if (!verifStudentId.trim()) {
      toast.error('Please enter your student roll / ID number.');
      return;
    }

    if (!verifIdCardFile && !verifIdCardPreview) {
      toast.error('Please upload your College ID card.');
      return;
    }

    try {
      setIsSubmittingVerif(true);

      let docUrl = verifIdCardPreview;
      if (verifIdCardFile) {
        docUrl = await profileService.uploadCollegeIdCard(verifIdCardFile, profile.id);
      }

      const updated = await profileService.submitVerificationRequest(profile.id, {
        collegeId: verifCollegeId || undefined,
        collegeName: verifCollegeName,
        collegeIdImagePath: docUrl,
        fullName: profile.full_name,
        degree: verifDegree,
        branch: verifBranch,
        year: verifYear,
      });

      updateLocalProfile(updated);
      toast.success('Verification submitted! Campus administrators will review your ID.');
      setVerifyModalOpen(false);
      refreshProfileData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to submit verification request.');
    } finally {
      setIsSubmittingVerif(false);
    }
  };

  // Cancel upcoming RSVP
  const handleCancelUpcomingRsvp = async (eventId: string) => {
    if (!profile) return;
    try {
      setCancellingRsvpId(eventId);
      await eventService.cancelRsvp(eventId, profile.id);
      toast.info('Registration cancelled.');
      refreshProfileData();
    } catch (err: any) {
      toast.error(err.message || 'Failed to cancel registration.');
    } finally {
      setCancellingRsvpId(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 select-none">
      {/* 1. Profile Header Banner */}
      <div className="bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl">
        {/* Banner Graphic */}
        <div className="h-36 sm:h-48 bg-gradient-to-r from-[#4F78FF] via-[#A855F7] to-[#FFC83D] border-b-3 border-black relative" />

        {/* Profile Card Body */}
        <div className="px-6 sm:px-10 pb-8 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-6">
            <div className="flex items-end gap-4">
              <Avatar
                src={profile.avatar_url}
                name={profile.full_name}
                id={profile.id}
                size="xl"
                className="w-24 h-24 sm:w-32 sm:h-32 border-4 border-black shadow-retro-sm bg-white"
              />
              <div className="space-y-1 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black text-black font-display">
                    {profile.full_name}
                  </h1>
                  {profile.is_verified && <Badge variant="verified" size="sm" />}
                  <Badge variant="green" size="sm">OPEN TO NETWORKING</Badge>
                </div>
                <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-gray-700">
                  <GraduationCap className="w-4 h-4 text-[#4F78FF]" />
                  <span>
                    {profile.degree} in {profile.branch || 'Engineering'} • {profile.year} (Class of {profile.graduation_year})
                  </span>
                </div>
                <p className="text-xs font-bold text-gray-500">
                  {profile.college_name || "Vignan's Institute of Information Technology"}
                </p>
              </div>
            </div>

            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setFullName(profile.full_name);
                setBio(profile.bio || '');
                setDegree(profile.degree || 'B.Tech');
                setBranch(profile.branch || '');
                setYear(profile.year || '3rd Year');
                setGraduationYear(profile.graduation_year || '2027');
                setAvatarUrl(profile.avatar_url || '');
                setSelectedSkills(profile.skills || []);
                setSelectedInterests(profile.interests || []);
                setEditModalOpen(true);
              }}
              leftIcon={<Edit className="w-4 h-4" />}
            >
              EDIT PROFILE
            </Button>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-3 p-4 bg-[#F9FAFB] border-2 border-black rounded-2xl max-w-lg mb-6 shadow-retro-sm">
            <div className="text-center">
              <span className="block text-xl sm:text-2xl font-black text-black">
                {buildsAndSkillsCount}
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                BUILDS & SKILLS
              </span>
            </div>
            <div className="text-center border-x-2 border-black/20">
              <span className="block text-xl sm:text-2xl font-black text-[#4F78FF]">
                {myConnections}
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                CONNECTIONS
              </span>
            </div>
            <div className="text-center">
              <span className="block text-xl sm:text-2xl font-black text-[#22C55E]">
                {eventsAttendedCount}
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider text-gray-500">
                EVENTS ATTENDED
              </span>
            </div>
          </div>

          {/* Bio */}
          {profile.bio && (
            <div className="space-y-1.5 pt-2 border-t-2 border-gray-100">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-400">
                ABOUT / BIO
              </h4>
              <p className="text-sm font-medium text-gray-800 leading-relaxed max-w-2xl">
                {profile.bio}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 2. ACCOUNT VERIFICATION CARD */}
      <div
        className={`border-3 border-black rounded-3xl p-6 sm:p-7 shadow-retro-lg transition-all ${
          isVerified
            ? 'bg-gradient-to-r from-[#F0FDF4] via-white to-[#F0FDF4]'
            : isPending
            ? 'bg-gradient-to-r from-[#FFFBEB] via-white to-[#FFFBEB]'
            : isRejected
            ? 'bg-gradient-to-r from-[#FEF2F2] via-white to-[#FEF2F2]'
            : 'bg-white'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-black/10">
          <div className="flex items-center gap-2.5">
            <ShieldCheck
              className={`w-6 h-6 ${
                isVerified
                  ? 'text-[#16A34A]'
                  : isPending
                  ? 'text-[#B45309]'
                  : isRejected
                  ? 'text-[#DC2626]'
                  : 'text-[#4F78FF]'
              }`}
            />
            <div>
              <h2 className="text-lg sm:text-xl font-black uppercase tracking-tight text-black font-display">
                CAMPUS STUDENT VERIFICATION
              </h2>
              <p className="text-xs font-semibold text-gray-600">
                Official student identity verification for event publishing & campus privileges
              </p>
            </div>
          </div>

          <div>
            {isVerified && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DCFCE7] text-[#16A34A] font-black text-xs uppercase tracking-wider border-2 border-[#16A34A]/40 shadow-retro-sm">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                ✓ VERIFIED STUDENT
              </span>
            )}
            {isPending && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFF7D6] text-black font-black text-xs uppercase tracking-wider border-2 border-black/30 shadow-retro-sm">
                <Clock className="w-4 h-4 text-[#B45309]" />
                VERIFICATION PENDING
              </span>
            )}
            {isRejected && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEE2E2] text-[#EF4444] font-black text-xs uppercase tracking-wider border-2 border-[#EF4444]/40 shadow-retro-sm">
                <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
                VERIFICATION REJECTED
              </span>
            )}
            {isUnverified && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 text-gray-700 font-black text-xs uppercase tracking-wider border-2 border-gray-300">
                NOT VERIFIED
              </span>
            )}
          </div>
        </div>

        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            {isVerified && (
              <>
                <p className="text-sm font-bold text-gray-800 leading-relaxed">
                  You are officially verified as a student of{' '}
                  <span className="font-black text-black">
                    {profile.college_name || "Vignan's Institute of Information Technology"}
                  </span>
                  .
                </p>
                <p className="text-xs font-semibold text-gray-600">
                  You have full authorization to publish live events across partner campuses, lead hackathons, and represent your institution in student networks.
                </p>
              </>
            )}

            {isPending && (
              <>
                <p className="text-sm font-bold text-gray-800 leading-relaxed">
                  Your student verification credentials for{' '}
                  <span className="font-black text-black">
                    {profile.college_name || 'your college'}
                  </span>{' '}
                  are currently under administrative review.
                </p>
                <p className="text-xs font-semibold text-gray-600">
                  Verification typically takes 24–48 hours. Live event publishing will unlock automatically once your College ID is confirmed.
                </p>
              </>
            )}

            {isRejected && (
              <>
                <p className="text-sm font-bold text-[#DC2626] leading-relaxed">
                  Your verification request could not be approved.
                </p>
                <div className="text-xs font-bold text-gray-800 bg-red-50 p-2.5 rounded-xl border border-red-200">
                  Reason:{' '}
                  <span className="font-medium text-gray-700">
                    {profile.rejection_reason || 'Uploaded document was unreadable or not an active student ID.'}
                  </span>
                </div>
                <p className="text-xs font-semibold text-gray-600">
                  Please resubmit with a clear, valid photo of your physical or digital College ID card.
                </p>
              </>
            )}

            {isUnverified && (
              <>
                <p className="text-sm font-bold text-gray-800 leading-relaxed">
                  Verify your college student identity to unlock event hosting and full platform privileges.
                </p>
                <p className="text-xs font-semibold text-gray-600">
                  Verified students can publish campus events, showcase the official verified badge, and connect securely with peers across partner universities.
                </p>
              </>
            )}
          </div>

          <div className="flex-shrink-0 flex items-center gap-3">
            {isVerified && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVerifyModalOpen(true)}
                leftIcon={<FileCheck className="w-4 h-4 text-[#16A34A]" />}
              >
                VIEW ID CARD
              </Button>
            )}

            {isPending && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVerifyModalOpen(true)}
                leftIcon={<Clock className="w-4 h-4 text-[#B45309]" />}
              >
                CHECK SUBMISSION
              </Button>
            )}

            {isRejected && (
              <Button
                variant="primary"
                size="md"
                onClick={() => setVerifyModalOpen(true)}
                leftIcon={<RotateCcw className="w-4 h-4" />}
                className="bg-[#EF4444] hover:bg-[#DC2626] text-white"
              >
                RESUBMIT ID FOR VERIFICATION
              </Button>
            )}

            {isUnverified && (
              <Button
                variant="primary"
                size="md"
                onClick={() => setVerifyModalOpen(true)}
                leftIcon={<ShieldCheck className="w-4 h-4" />}
              >
                VERIFY ACCOUNT NOW
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 3. UPCOMING REGISTERED EVENTS */}
      <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-8 shadow-retro-lg space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-gray-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <CalendarDays className="w-6 h-6 text-[#4F78FF]" />
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display">
                UPCOMING REGISTERED EVENTS
              </h2>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#EEF3FF] text-[#4F78FF] border border-[#4F78FF]/30">
                {upcomingRegistrations.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-gray-600">
              Active RSVPs for upcoming hackathons, workshops, and competitions. Present your confirmation at check-in.
            </p>
          </div>

          <Link to="/events">
            <Button variant="outline" size="sm" rightIcon={<ExternalLink className="w-4 h-4" />}>
              EXPLORE MORE EVENTS
            </Button>
          </Link>
        </div>

        {loadingUpcoming ? (
          <div className="py-12 text-center text-xs font-bold text-gray-400">
            Loading your registered events...
          </div>
        ) : upcomingRegistrations.length === 0 ? (
          <div className="text-center py-12 px-4 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50 space-y-3">
            <Calendar className="w-10 h-10 text-gray-400 mx-auto" />
            <p className="text-sm font-black uppercase text-gray-600">
              No upcoming registered events
            </p>
            <p className="text-xs font-semibold text-gray-500 max-w-md mx-auto">
              You haven't registered for any upcoming events yet. Discover events happening across colleges and reserve your spot!
            </p>
            <Link to="/events">
              <Button variant="primary" size="sm">
                BROWSE CAMPUS EVENTS →
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {upcomingRegistrations.map(reg => {
              const evt = reg.event;
              if (!evt) return null;
              const isCancelling = cancellingRsvpId === evt.id;

              return (
                <div
                  key={reg.id}
                  className="bg-white border-2 border-black rounded-2xl overflow-hidden shadow-retro transition-all hover:shadow-retro-md flex flex-col justify-between"
                >
                  <div className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] font-black text-[10px] uppercase tracking-wider border border-[#16A34A]/40 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> RSVP CONFIRMED
                      </span>
                      <span className="text-[11px] font-bold text-gray-500">
                        {formatISTDate(evt.event_date, 'date-only')}
                      </span>
                    </div>

                    <Link to={`/events/${evt.id}`} className="group">
                      <h4 className="text-base font-black uppercase text-black line-clamp-1 group-hover:text-[#4F78FF] transition-colors">
                        {evt.title}
                      </h4>
                    </Link>

                    <div className="space-y-1 text-xs font-semibold text-gray-600">
                      <p className="truncate">
                        🏛️ {evt.college?.name || 'Campus Partner'}
                      </p>
                      <p className="truncate">
                        📍 {evt.is_online ? 'Virtual / Online Session' : evt.venue || 'Campus Venue'}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        ⏰ {evt.start_time} {evt.end_time ? `- ${evt.end_time}` : ''} IST
                      </p>
                    </div>
                  </div>

                  <div className="p-3 bg-gray-50 border-t-2 border-black/10 flex items-center justify-between gap-2">
                    <Link to={`/events/${evt.id}`}>
                      <Button variant="outline" size="sm" className="text-xs">
                        VIEW EVENT
                      </Button>
                    </Link>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isCancelling}
                      isLoading={isCancelling}
                      onClick={() => handleCancelUpcomingRsvp(evt.id)}
                      className="text-xs text-gray-600 hover:text-red-600 hover:bg-red-50"
                    >
                      Cancel RSVP
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Skills & Interests Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Skills Card */}
        <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-retro space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code className="w-5 h-5 text-[#4F78FF]" />
              <h3 className="text-lg font-black uppercase tracking-tight text-black">
                SKILLS & CAPABILITIES
              </h3>
            </div>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#EEF3FF] text-[#4F78FF] border border-[#4F78FF]/30">
              {profile.skills?.length || 0}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(profile.skills || []).map((skill, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-[#EEF3FF] text-[#4F78FF] font-black text-xs uppercase tracking-wider border-2 border-[#4F78FF]/30 shadow-sm"
              >
                {skill}
              </span>
            ))}
            {(!profile.skills || profile.skills.length === 0) && (
              <p className="text-xs text-gray-500 italic py-2">No skills listed yet.</p>
            )}
          </div>
        </div>

        {/* Interests Card */}
        <div className="bg-white border-2 border-black rounded-3xl p-6 shadow-retro space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-[#FFC83D]" />
              <h3 className="text-lg font-black uppercase tracking-tight text-black">
                INTERESTS & TOPICS
              </h3>
            </div>
            <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#FFF7D6] text-black border border-black/20">
              {profile.interests?.length || 0}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(profile.interests || []).map((interest, idx) => (
              <span
                key={idx}
                className="px-3 py-1.5 rounded-xl bg-[#FFF7D6] text-black font-black text-xs uppercase tracking-wider border-2 border-black/20 shadow-sm"
              >
                {interest}
              </span>
            ))}
            {(!profile.interests || profile.interests.length === 0) && (
              <p className="text-xs text-gray-500 italic py-2">No interests selected yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* 3. CERTIFICATIONS & ACHIEVEMENTS GALLERY */}
      <div className="bg-white border-2 border-black rounded-3xl p-6 sm:p-8 shadow-retro-lg space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b-2 border-gray-100">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <Award className="w-6 h-6 text-[#A855F7]" />
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display">
                CERTIFICATIONS & ACHIEVEMENTS
              </h2>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-purple-100 text-[#A855F7] border border-[#A855F7]/30">
                {certificates.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-gray-600">
              Verified certificates from hackathons, workshops, competitions, and technical courses.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAddCertificate}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            + ADD CERTIFICATE
          </Button>
        </div>

        {/* Certificate Cards Grid */}
        {loadingCertificates ? (
          <div className="py-12 text-center text-xs font-bold text-gray-400">
            Loading certifications...
          </div>
        ) : certificates.length === 0 ? (
          <div className="text-center py-12 px-4 border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50 space-y-3">
            <Trophy className="w-10 h-10 text-gray-400 mx-auto" />
            <p className="text-sm font-black uppercase text-gray-600">
              No certifications or achievements added yet.
            </p>
            <p className="text-xs font-semibold text-gray-500 max-w-md mx-auto">
              Showcase your technical badges, hackathon wins, course completions, and sports honors to peers and campus recruiters.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenAddCertificate}
              leftIcon={<Plus className="w-4 h-4" />}
            >
              + ADD YOUR FIRST CERTIFICATE
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map(cert => (
              <div
                key={cert.id}
                className="group bg-white border-2 border-black rounded-2xl overflow-hidden shadow-retro transition-all hover:-translate-y-1 hover:shadow-retro-md flex flex-col justify-between"
              >
                {/* Certificate Image preview container */}
                <div
                  onClick={() => setActiveCertificatePreview(cert)}
                  className="relative aspect-video sm:aspect-[4/3] bg-gray-100 border-b-2 border-black cursor-pointer overflow-hidden group/img"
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

                {/* Certificate Metadata */}
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h3
                      onClick={() => setActiveCertificatePreview(cert)}
                      className="font-black text-sm text-black line-clamp-1 hover:text-[#4F78FF] cursor-pointer"
                      title={cert.title}
                    >
                      {cert.title}
                    </h3>
                    {cert.issuer && (
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-600 mt-0.5">
                        <Building2 className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="line-clamp-1">{cert.issuer}</span>
                      </div>
                    )}
                    {cert.certificate_date && (
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 mt-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span>{cert.certificate_date}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions for owner */}
                  <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenEditCertificate(cert)}
                      className="p-1.5 rounded-lg border border-black hover:bg-gray-100 text-gray-700 transition-colors shadow-retro-sm"
                      title="Edit Certificate"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCertificateToDelete(cert)}
                      className="p-1.5 rounded-lg border border-black hover:bg-red-50 text-red-600 transition-colors shadow-retro-sm"
                      title="Delete Certificate"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* 4. EDIT PROFILE MODAL */}
      {/* ============================================================== */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title="EDIT PROFILE"
        description="Update your credentials, skills, interests, and showcase certificates."
        maxWidth="2xl"
      >
        <form onSubmit={handleSaveProfile} className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
          {/* SECTION 1: PROFILE PHOTO */}
          <div className="space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
              1. PROFILE PHOTO
            </h4>
            <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-2xl border-2 border-black">
              <Avatar src={avatarUrl} name={fullName} size="lg" className="border-2 border-black" />
              <div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-100 border-2 border-black rounded-lg text-xs font-bold cursor-pointer shadow-retro-sm transition-all">
                  <Camera className="w-3.5 h-3.5 text-[#4F78FF]" /> Change Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
                <p className="text-[11px] font-semibold text-gray-500 mt-1">
                  JPG, PNG or WEBP up to 3MB
                </p>
              </div>
            </div>
          </div>

          {/* SECTION 2: BASIC INFORMATION */}
          <div className="space-y-3 pt-2 border-t-2 border-gray-100">
            <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
              2. BASIC INFORMATION
            </h4>
            <Input
              label="Full Name"
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              required
            />

            <Textarea
              label="About / Bio"
              value={bio}
              onChange={e => setBio(e.target.value)}
              placeholder="Tell other students about your interests, projects, or hackathon goals..."
              rows={3}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Degree"
                value={degree}
                onChange={e => setDegree(e.target.value)}
                options={[
                  { value: 'B.Tech', label: 'B.Tech' },
                  { value: 'B.E.', label: 'B.E.' },
                  { value: 'B.Sc', label: 'B.Sc' },
                  { value: 'BCA', label: 'BCA' },
                  { value: 'M.Tech', label: 'M.Tech' },
                  { value: 'MCA', label: 'MCA' },
                  { value: 'MBA', label: 'MBA' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
              <Input
                label="Branch / Major"
                value={branch}
                onChange={e => setBranch(e.target.value)}
                placeholder="e.g. Computer Science, AI & DS"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Current Year"
                value={year}
                onChange={e => setYear(e.target.value)}
                options={[
                  { value: '1st Year', label: '1st Year' },
                  { value: '2nd Year', label: '2nd Year' },
                  { value: '3rd Year', label: '3rd Year' },
                  { value: '4th Year', label: '4th Year' },
                  { value: 'Postgraduate', label: 'Postgraduate' },
                ]}
              />
              <Select
                label="Graduation Year"
                value={graduationYear}
                onChange={e => setGraduationYear(e.target.value)}
                options={[
                  { value: '2025', label: '2025' },
                  { value: '2026', label: '2026' },
                  { value: '2027', label: '2027' },
                  { value: '2028', label: '2028' },
                  { value: '2029', label: '2029' },
                ]}
              />
            </div>
          </div>

          {/* SECTION 3: SKILLS & CAPABILITIES */}
          <div className="space-y-3 pt-2 border-t-2 border-gray-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
                3. SKILLS & CAPABILITIES
              </h4>
              <span className="text-[11px] font-black uppercase px-2 py-0.5 rounded bg-[#EEF3FF] text-[#4F78FF] border border-[#4F78FF]/30">
                {selectedSkills.length} SELECTED
              </span>
            </div>

            {/* Selected Skills Chips */}
            <div className="flex flex-wrap gap-2 p-3 bg-gray-50 border-2 border-black rounded-xl min-h-[52px]">
              {selectedSkills.length === 0 ? (
                <p className="text-xs text-gray-400 italic self-center">
                  No skills selected. Type below or pick from suggestions.
                </p>
              ) : (
                selectedSkills.map(skill => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EEF3FF] text-[#4F78FF] font-black text-xs uppercase tracking-wider rounded-xl border-2 border-[#4F78FF]/30 shadow-retro-sm"
                  >
                    {skill}
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="hover:text-red-600 font-black text-sm transition-colors"
                      title="Remove skill"
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>

            {/* Add Skill Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill(skillInput);
                  }
                }}
                placeholder="Search or type a skill (e.g. Python, React, Supabase)..."
                className="flex-1 px-3.5 py-2 bg-white border-2 border-black rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F78FF]"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddSkill(skillInput)}
              >
                + ADD
              </Button>
            </div>

            {/* Predefined Suggestions */}
            {filteredSkillSuggestions.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-gray-500">Popular Suggestions:</span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                  {filteredSkillSuggestions.slice(0, 14).map(s => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleAddSkill(s)}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-black bg-white hover:bg-[#EEF3FF] hover:text-[#4F78FF] transition-all"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SECTION 4: INTERESTS & TOPICS */}
          <div className="space-y-3 pt-2 border-t-2 border-gray-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
                4. INTERESTS & TOPICS
              </h4>
              <span className="text-[11px] font-black uppercase px-2 py-0.5 rounded bg-[#FFF7D6] text-black border border-black/20">
                {selectedInterests.length} SELECTED
              </span>
            </div>

            {/* Selected Interests Chips */}
            <div className="flex flex-wrap gap-2 p-3 bg-gray-50 border-2 border-black rounded-xl min-h-[52px]">
              {selectedInterests.length === 0 ? (
                <p className="text-xs text-gray-400 italic self-center">
                  No interests selected. Add interests to power smart event discovery.
                </p>
              ) : (
                selectedInterests.map(interest => (
                  <span
                    key={interest}
                    className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFF7D6] text-black font-black text-xs uppercase tracking-wider rounded-xl border-2 border-black/20 shadow-retro-sm"
                  >
                    {interest}
                    <button
                      type="button"
                      onClick={() => handleRemoveInterest(interest)}
                      className="hover:text-red-600 font-black text-sm transition-colors"
                      title="Remove interest"
                    >
                      ×
                    </button>
                  </span>
                ))
              )}
            </div>

            {/* Add Interest Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={interestInput}
                onChange={e => setInterestInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInterest(interestInput);
                  }
                }}
                placeholder="Search or type an interest (e.g. AI, Hackathons, Entrepreneurship)..."
                className="flex-1 px-3.5 py-2 bg-white border-2 border-black rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#FFC83D]"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleAddInterest(interestInput)}
              >
                + ADD
              </Button>
            </div>

            {/* Predefined Suggestions */}
            {filteredInterestSuggestions.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-gray-500">Recommended Topics:</span>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-1">
                  {filteredInterestSuggestions.slice(0, 14).map(i => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleAddInterest(i)}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-black bg-white hover:bg-[#FFF7D6] transition-all"
                    >
                      + {i}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* SECTION 5: CERTIFICATIONS & ACHIEVEMENTS MANAGEMENT */}
          <div className="space-y-3 pt-2 border-t-2 border-gray-100">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">
                5. CERTIFICATIONS & ACHIEVEMENTS ({certificates.length})
              </h4>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenAddCertificate}
                leftIcon={<Plus className="w-3.5 h-3.5" />}
              >
                + Add Certificate
              </Button>
            </div>

            {certificates.length > 0 && (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {certificates.map(cert => (
                  <div
                    key={cert.id}
                    className="flex items-center justify-between gap-3 p-2.5 bg-gray-50 border-2 border-black rounded-xl"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={cert.image_path}
                        alt={cert.title}
                        className="w-10 h-10 object-cover rounded-lg border border-black"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-black text-black truncate">{cert.title}</p>
                        <p className="text-[10px] font-bold text-gray-500 truncate">
                          {cert.issuer || cert.category}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditCertificate(cert)}
                        className="p-1.5 hover:bg-white rounded-md border border-gray-300 hover:border-black text-gray-700"
                        title="Edit"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCertificateToDelete(cert)}
                        className="p-1.5 hover:bg-red-50 rounded-md border border-gray-300 hover:border-black text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Bottom Actions */}
          <div className="flex justify-end gap-2 pt-4 border-t-2 border-black sticky bottom-0 bg-white py-2">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setEditModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSaving}
            >
              SAVE CHANGES
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================== */}
      {/* 5. ADD / EDIT CERTIFICATE MODAL */}
      {/* ============================================================== */}
      <Modal
        isOpen={certModalOpen}
        onClose={() => setCertModalOpen(false)}
        title={editingCertId ? 'EDIT CERTIFICATE' : 'UPLOAD CERTIFICATE'}
        description="Showcase your verified achievement, workshop, or competition award."
        maxWidth="lg"
      >
        <form onSubmit={handleSaveCertificate} className="space-y-4">
          {/* Certificate Image Picker */}
          <div className="space-y-1.5">
            <label className="text-xs font-black uppercase text-black block">
              Certificate Image *
            </label>
            {certImagePreview ? (
              <div className="relative border-2 border-black rounded-xl overflow-hidden aspect-video bg-gray-50">
                <img
                  src={certImagePreview}
                  alt="Certificate Preview"
                  className="w-full h-full object-cover"
                />
                <label className="absolute bottom-2 right-2 px-3 py-1 bg-white hover:bg-gray-100 border-2 border-black rounded-lg text-xs font-bold cursor-pointer shadow-retro-sm">
                  Replace Image
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/jpg"
                    onChange={handleCertImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-black rounded-xl bg-gray-50 hover:bg-purple-50 cursor-pointer transition-colors">
                <Upload className="w-8 h-8 text-[#A855F7] mb-2" />
                <span className="text-xs font-black uppercase text-black">
                  Click to choose certificate image
                </span>
                <span className="text-[11px] font-semibold text-gray-500 mt-0.5">
                  JPG, PNG or WEBP (Max 5MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  onChange={handleCertImageChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          <Input
            label="Certificate / Achievement Name *"
            value={certTitle}
            onChange={e => setCertTitle(e.target.value)}
            placeholder="e.g. Smart India Hackathon 2026 Winner"
            required
          />

          <Input
            label="Issuing Organization"
            value={certIssuer}
            onChange={e => setCertIssuer(e.target.value)}
            placeholder="e.g. Ministry of Education & AICTE, Google, Coursera"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Category"
              value={certCategory}
              onChange={e => setCertCategory(e.target.value as CertificateCategory)}
              options={CERTIFICATE_CATEGORIES.map(cat => ({
                value: cat,
                label: cat,
              }))}
            />
            <Input
              label="Date of Issue"
              type="date"
              value={certDate}
              onChange={e => setCertDate(e.target.value)}
            />
          </div>

          <Textarea
            label="Description / Context (Optional)"
            value={certDescription}
            onChange={e => setCertDescription(e.target.value)}
            placeholder="Briefly describe what you built or accomplished..."
            rows={2}
          />

          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setCertModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSavingCert}
            >
              {editingCertId ? 'SAVE CHANGES' : 'UPLOAD CERTIFICATE'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ============================================================== */}
      {/* 6. CERTIFICATE FULL LIGHTBOX PREVIEW */}
      {/* ============================================================== */}
      {activeCertificatePreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
          <div className="relative w-full max-w-4xl bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b-2 border-black flex items-center justify-between bg-[#FFF7D6]">
              <div>
                <h3 className="text-base sm:text-lg font-black uppercase text-black line-clamp-1">
                  {activeCertificatePreview.title}
                </h3>
                {activeCertificatePreview.issuer && (
                  <p className="text-xs font-bold text-gray-700">
                    {activeCertificatePreview.issuer} • {activeCertificatePreview.certificate_date}
                  </p>
                )}
              </div>
              <button
                onClick={() => setActiveCertificatePreview(null)}
                className="p-1.5 rounded-xl border-2 border-black bg-white hover:bg-gray-100 text-black shadow-retro-sm transition-all"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            {/* Modal Body: Image & Details */}
            <div className="overflow-y-auto p-4 sm:p-6 space-y-4">
              <div className="border-2 border-black rounded-2xl overflow-hidden bg-black flex items-center justify-center">
                <img
                  src={activeCertificatePreview.image_path}
                  alt={activeCertificatePreview.title}
                  className="max-h-[60vh] w-auto object-contain mx-auto"
                />
              </div>

              {activeCertificatePreview.description && (
                <div className="p-4 bg-gray-50 border-2 border-black rounded-xl">
                  <h4 className="text-xs font-black uppercase tracking-wider text-gray-500 mb-1">
                    DETAILS & CREDENTIALS
                  </h4>
                  <p className="text-xs sm:text-sm font-semibold text-gray-800 leading-relaxed">
                    {activeCertificatePreview.description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 7. DELETE CONFIRMATION MODAL */}
      {/* ============================================================== */}
      <Modal
        isOpen={Boolean(certificateToDelete)}
        onClose={() => setCertificateToDelete(null)}
        title="DELETE CERTIFICATE"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-red-50 border-2 border-red-200 rounded-xl">
            <AlertTriangle className="w-6 h-6 text-red-600 flex-shrink-0" />
            <p className="text-xs font-bold text-red-800">
              Are you sure you want to delete this certificate? This action will permanently remove it from your profile.
            </p>
          </div>

          {certificateToDelete && (
            <p className="text-xs font-black uppercase text-black text-center">
              "{certificateToDelete.title}"
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCertificateToDelete(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              isLoading={isDeletingCert}
              onClick={handleConfirmDeleteCert}
            >
              DELETE PERMANENTLY
            </Button>
          </div>
        </div>
      </Modal>

      {/* ============================================================== */}
      {/* 8. VERIFY ACCOUNT MODAL */}
      {/* ============================================================== */}
      <Modal
        isOpen={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        title={isVerified ? 'STUDENT COLLEGE ID CREDENTIALS' : 'VERIFY COLLEGE STUDENT IDENTITY'}
        description="Submit your official College ID card to unlock campus event publishing and earn your verified student badge."
        maxWidth="lg"
      >
        <form onSubmit={handleSubmitVerification} className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
          {/* Status banner in modal */}
          {isVerified ? (
            <div className="p-3.5 bg-[#DCFCE7] border-2 border-[#16A34A] rounded-2xl flex items-center gap-3 shadow-retro-sm">
              <CheckCircle2 className="w-5 h-5 text-[#16A34A] flex-shrink-0" />
              <div>
                <p className="text-xs font-black uppercase text-[#16A34A]">
                  STUDENT IDENTITY VERIFIED
                </p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  Your student profile is officially verified. Your credentials and college card are securely archived.
                </p>
              </div>
            </div>
          ) : isPending ? (
            <div className="p-3.5 bg-[#FFF7D6] border-2 border-black rounded-2xl flex items-center gap-3 shadow-retro-sm">
              <Clock className="w-5 h-5 text-[#B45309] flex-shrink-0" />
              <div>
                <p className="text-xs font-black uppercase text-black">
                  SUBMISSION UNDER REVIEW
                </p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  Your college ID is currently queued for administrator approval. Verification is typically completed within 24–48 hours.
                </p>
              </div>
            </div>
          ) : isRejected ? (
            <div className="p-3.5 bg-[#FEE2E2] border-2 border-[#EF4444] rounded-2xl flex items-start gap-3 shadow-retro-sm">
              <AlertTriangle className="w-5 h-5 text-[#EF4444] flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-black uppercase text-[#EF4444]">
                  PREVIOUS REQUEST REJECTED
                </p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">
                  Reason: {profile.rejection_reason || 'Please upload a clear, active student ID card.'}
                </p>
              </div>
            </div>
          ) : null}

          {/* Form fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-black mb-1.5">
                Select Partner College (or enter custom name below)
              </label>
              <select
                value={verifCollegeId}
                onChange={e => {
                  const sel = colleges.find(c => c.id === e.target.value);
                  setVerifCollegeId(e.target.value);
                  if (sel) setVerifCollegeName(sel.name);
                }}
                disabled={isVerified}
                className="w-full px-3.5 py-2.5 bg-white border-2 border-black rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F78FF]"
              >
                <option value="">-- Choose registered college --</option>
                {colleges.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="College / Institute Name *"
              value={verifCollegeName}
              onChange={e => setVerifCollegeName(e.target.value)}
              placeholder="e.g. Vignan's Institute of Information Technology"
              required
              disabled={isVerified}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Student Roll / Registration ID *"
                value={verifStudentId}
                onChange={e => setVerifStudentId(e.target.value)}
                placeholder="e.g. 22L31A05XX"
                required
                disabled={isVerified}
              />
              <Select
                label="Degree"
                value={verifDegree}
                onChange={e => setVerifDegree(e.target.value)}
                options={[
                  { value: 'B.Tech', label: 'B.Tech' },
                  { value: 'B.E.', label: 'B.E.' },
                  { value: 'B.Sc', label: 'B.Sc' },
                  { value: 'BCA', label: 'BCA' },
                  { value: 'M.Tech', label: 'M.Tech' },
                  { value: 'MCA', label: 'MCA' },
                  { value: 'MBA', label: 'MBA' },
                  { value: 'Other', label: 'Other' },
                ]}
                disabled={isVerified}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Branch / Department *"
                value={verifBranch}
                onChange={e => setVerifBranch(e.target.value)}
                placeholder="e.g. Computer Science & Engineering"
                required
                disabled={isVerified}
              />
              <Select
                label="Current Year"
                value={verifYear}
                onChange={e => setVerifYear(e.target.value)}
                options={[
                  { value: '1st Year', label: '1st Year' },
                  { value: '2nd Year', label: '2nd Year' },
                  { value: '3rd Year', label: '3rd Year' },
                  { value: '4th Year', label: '4th Year' },
                  { value: 'Postgraduate', label: 'Postgraduate' },
                ]}
                disabled={isVerified}
              />
            </div>

            {/* College ID Card Upload */}
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase tracking-wider text-black">
                College ID Card Photo / Document *
              </label>

              {!isVerified && (
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-50 border-2 border-black rounded-xl text-xs font-black cursor-pointer shadow-retro-sm transition-all">
                    <Upload className="w-4 h-4 text-[#4F78FF]" />
                    {verifIdCardFile ? 'CHANGE DOCUMENT' : 'UPLOAD COLLEGE ID'}
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleIdCardFileChange}
                      className="hidden"
                    />
                  </label>
                  <span className="text-[11px] font-semibold text-gray-500">
                    JPG, PNG, WebP or PDF up to 5MB
                  </span>
                </div>
              )}

              {/* Document Preview */}
              {verifIdCardPreview && (
                <div className="p-3 border-2 border-black rounded-2xl bg-gray-50 overflow-hidden">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-200">
                    <span className="text-xs font-bold text-gray-700">Attached Student ID:</span>
                    <span className="text-[10px] font-black uppercase text-[#16A34A] bg-[#DCFCE7] px-2 py-0.5 rounded">
                      Document Ready
                    </span>
                  </div>
                  {verifIdCardPreview.endsWith('.pdf') ? (
                    <div className="py-6 text-center text-xs font-bold text-gray-600">
                      📄 PDF Document Attached ({verifIdCardFile?.name || 'College ID Card'})
                    </div>
                  ) : (
                    <img
                      src={verifIdCardPreview}
                      alt="College ID Preview"
                      className="max-h-56 w-auto object-contain mx-auto rounded-lg border border-gray-200 shadow-sm"
                    />
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-[11px] font-semibold text-gray-600">
            🔒 Your student ID document is strictly stored in private encrypted storage and is only viewed by authorized campus administrators for identity verification.
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setVerifyModalOpen(false)}
            >
              {isVerified ? 'CLOSE' : 'Cancel'}
            </Button>
            {!isVerified && (
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isSubmittingVerif}
                leftIcon={<ShieldCheck className="w-4 h-4" />}
              >
                {isRejected ? 'RESUBMIT FOR VERIFICATION' : 'SUBMIT FOR VERIFICATION'}
              </Button>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
};
