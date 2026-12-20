import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { profileService } from '../services/profileService';
import { collegeService } from '../services/collegeService';
import { College, Skill, Interest } from '../types';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Select } from '../components/ui/Select';
import { Button } from '../components/ui/Button';
import { Avatar } from '../components/ui/Avatar';
import confetti from 'canvas-confetti';
import {
  GraduationCap,
  Sparkles,
  Check,
  Plus,
  ArrowRight,
  ArrowLeft,
  Camera,
  ShieldCheck,
  Upload,
  MapPin,
  Compass,
} from 'lucide-react';

export const Onboarding: React.FC = () => {
  const navigate = useNavigate();
  const { user, profile, updateLocalProfile, refreshProfile } = useAuth();
  const toast = useToast();

  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  // Dynamic colleges, skills, and interests from Supabase
  const [colleges, setColleges] = useState<College[]>([]);
  const [availableSkills, setAvailableSkills] = useState<string[]>([]);
  const [availableInterests, setAvailableInterests] = useState<string[]>([]);

  // Step 1: Academic & Campus Info
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [collegeName, setCollegeName] = useState(profile?.college_name || "Vignan's Institute of Information Technology");
  const [collegeId, setCollegeId] = useState(profile?.college_id || '');
  const [degree, setDegree] = useState(profile?.degree || 'B.Tech');
  const [branch, setBranch] = useState(profile?.branch || 'Computer Science & Engineering');
  const [year, setYear] = useState(profile?.year || '3rd Year');
  const [graduationYear, setGraduationYear] = useState(profile?.graduation_year || '2027');

  // Step 2: Preferred Location & Radius
  const [city, setCity] = useState(profile?.city || 'Visakhapatnam');
  const [state, setState] = useState(profile?.state || 'Andhra Pradesh');
  const [preferredRadiusKm, setPreferredRadiusKm] = useState<number>(profile?.preferred_radius_km || 50);

  // Step 3: Skills & Interests
  const [selectedSkills, setSelectedSkills] = useState<string[]>(profile?.skills || ['Python', 'React', 'Git']);
  const [customSkillInput, setCustomSkillInput] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile?.interests || ['Hackathons', 'Coding', 'AI/ML']);
  const [customInterestInput, setCustomInterestInput] = useState('');

  // Step 4: Profile & Student ID Verification
  const [bio, setBio] = useState(profile?.bio || 'Building software and looking for hackathon teammates across campuses.');
  const [avatarUrl, setAvatarUrl] = useState<string>(profile?.avatar_url || '');
  const [collegeIdCardUrl, setCollegeIdCardUrl] = useState<string>(profile?.college_id_card_url || '');
  const [idFileName, setIdFileName] = useState('');
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isUploadingId, setIsUploadingId] = useState(false);

  // Fetch real data on mount
  useEffect(() => {
    async function loadData() {
      try {
        const [cList, sList, iList] = await Promise.all([
          collegeService.getColleges(),
          collegeService.getSkills(),
          collegeService.getInterests(),
        ]);
        setColleges(cList);
        setAvailableSkills(sList.map(s => s.name));
        setAvailableInterests(iList.map(i => i.name));
      } catch (err) {
        console.error('Error loading onboarding options:', err);
      }
    }
    loadData();
  }, []);

  // Update college ID when user selects from datalist
  const handleCollegeChange = (name: string) => {
    setCollegeName(name);
    const matched = colleges.find(c => c.name.toLowerCase() === name.toLowerCase());
    if (matched) {
      setCollegeId(matched.id);
      if (matched.city) setCity(matched.city);
      if (matched.state) setState(matched.state);
    }
  };

  // Toggle skill selection
  const toggleSkill = (skill: string) => {
    setSelectedSkills(prev =>
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  const addCustomSkill = () => {
    if (!customSkillInput.trim()) return;
    const skill = customSkillInput.trim();
    if (!availableSkills.includes(skill)) {
      setAvailableSkills(prev => [skill, ...prev]);
    }
    if (!selectedSkills.includes(skill)) {
      setSelectedSkills(prev => [...prev, skill]);
    }
    setCustomSkillInput('');
  };

  // Toggle interest selection
  const toggleInterest = (interest: string) => {
    setSelectedInterests(prev =>
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    );
  };

  const addCustomInterest = () => {
    if (!customInterestInput.trim()) return;
    const interest = customInterestInput.trim();
    if (!availableInterests.includes(interest)) {
      setAvailableInterests(prev => [interest, ...prev]);
    }
    if (!selectedInterests.includes(interest)) {
      setSelectedInterests(prev => [...prev, interest]);
    }
    setCustomInterestInput('');
  };

  // Profile image upload
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingAvatar(true);
      const url = await profileService.uploadAvatar(file);
      setAvatarUrl(url);
      toast.success('Profile photo uploaded!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload photo.');
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // College ID Document upload (Mandatory)
  const handleIdCardChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingId(true);
      setIdFileName(file.name);
      const url = await profileService.uploadCollegeIdCard(file, user?.id);
      setCollegeIdCardUrl(url);
      toast.success('College ID uploaded securely for verification.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload ID document.');
    } finally {
      setIsUploadingId(false);
    }
  };

  // Finish Onboarding & Submit for Verification
  const handleFinish = async () => {
    if (!user) return;

    if (!fullName.trim()) {
      toast.error('Please enter your full name.');
      setCurrentStep(1);
      return;
    }
    if (!collegeName.trim()) {
      toast.error('Please select or enter your college name.');
      setCurrentStep(1);
      return;
    }
    if (!branch.trim()) {
      toast.error('Please enter your branch / department.');
      setCurrentStep(1);
      return;
    }
    if (!avatarUrl) {
      toast.error('Please upload a profile photo.');
      return;
    }
    if (!collegeIdCardUrl) {
      toast.error('Student / College ID Card upload is mandatory to complete onboarding.');
      return;
    }

    try {
      setIsLoading(true);
      const updated = await profileService.completeOnboarding(user.id, {
        fullName,
        collegeName,
        collegeId: collegeId || undefined,
        degree,
        branch,
        year,
        graduationYear,
        skills: selectedSkills,
        interests: selectedInterests,
        avatarUrl,
        bio,
        collegeIdCardUrl,
        preferredLocation: `${city}, ${state}`.trim(),
        preferredRadiusKm,
      });

      updateLocalProfile(updated);
      await refreshProfile();

      // Trigger celebratory confetti!
      try {
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch {}

      toast.success('Profile created! Submitted for student verification.');
      navigate('/dashboard');
    } catch (err: any) {
      console.error('Onboarding submission error:', err);
      toast.error(err.message || 'Unable to complete your profile right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep === 1) {
      if (!fullName.trim()) {
        toast.error('Please enter your full name.');
        return;
      }
      if (!collegeName.trim()) {
        toast.error('Please enter or select your college name.');
        return;
      }
      if (!branch.trim()) {
        toast.error('Please enter your branch / department.');
        return;
      }
    }
    if (currentStep === 2) {
      if (!city.trim()) {
        toast.error('Please enter your preferred location / city.');
        return;
      }
      if (!state.trim()) {
        toast.error('Please enter your state.');
        return;
      }
    }
    if (currentStep === 3) {
      if (selectedSkills.length === 0) {
        toast.info('Selecting at least one skill helps peers find and connect with you.');
      }
      if (selectedInterests.length === 0) {
        toast.info('Selecting interests helps personalize your event feed.');
      }
    }
    setCurrentStep(prev => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] py-10 px-4 sm:px-6 lg:px-8 flex flex-col justify-center selection:bg-[#FFC83D]">
      <div className="max-w-2xl mx-auto w-full">
        {/* Step Indicator Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border-2 border-black shadow-retro-sm mb-3">
            <Sparkles className="w-4 h-4 text-[#4F78FF]" />
            <span className="text-xs font-black uppercase tracking-wider text-black">
              STEP {currentStep} OF 4 • PROFILE VERIFICATION
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
            {currentStep === 1 && 'CAMPUS & ACADEMIC INFO'}
            {currentStep === 2 && 'LOCATION PREFERENCES'}
            {currentStep === 3 && 'SKILLS & EVENT INTERESTS'}
            {currentStep === 4 && 'STUDENT ID & VERIFICATION'}
          </h1>
          <p className="mt-1 text-sm font-semibold text-gray-600">
            {currentStep === 1 && 'Tell us your college, department, degree, and graduation year.'}
            {currentStep === 2 && 'Set your city and radius to discover nearby hackathons and meetups.'}
            {currentStep === 3 && 'Choose your technical skills and topics you want alerts for.'}
            {currentStep === 4 && 'Upload your College ID card for verified status and publishing rights.'}
          </p>

          {/* Progress Bar */}
          <div className="flex gap-2 max-w-xs mx-auto mt-5">
            {[1, 2, 3, 4].map(s => (
              <div
                key={s}
                className={`h-2 flex-1 rounded-full border border-black transition-all duration-300 ${
                  s <= currentStep ? 'bg-[#FFC83D]' : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Form Container Card */}
        <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-10 shadow-retro-xl">
          {/* STEP 1: CAMPUS & ACADEMIC INFO */}
          {currentStep === 1 && (
            <div className="space-y-4 animate-in fade-in">
              <Input
                label="Full Name"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Likhith"
                required
              />

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#0A0A0A] block mb-1.5">
                  College / University <span className="text-[#EF4444]">*</span>
                </label>
                <input
                  type="text"
                  list="colleges-list"
                  value={collegeName}
                  onChange={e => handleCollegeChange(e.target.value)}
                  placeholder="Type or select college"
                  className="w-full px-3.5 py-2.5 bg-white text-sm font-medium text-[#0A0A0A] placeholder-gray-400 rounded-xl border-2 border-[#0A0A0A] shadow-retro-sm transition-all focus:outline-none focus:ring-2 focus:ring-[#4F78FF]"
                  required
                />
                <datalist id="colleges-list">
                  {colleges.map(c => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
                <p className="text-[11px] text-gray-500 font-medium mt-1">
                  Select from {colleges.length || 45} partner campuses or type your institution name.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Degree Program"
                  value={degree}
                  onChange={e => setDegree(e.target.value)}
                  options={[
                    { value: 'B.Tech', label: 'B.Tech (Bachelor of Technology)' },
                    { value: 'B.E.', label: 'B.E. (Bachelor of Engineering)' },
                    { value: 'B.Sc', label: 'B.Sc (Bachelor of Science)' },
                    { value: 'BCA', label: 'BCA (Computer Applications)' },
                    { value: 'M.Tech', label: 'M.Tech' },
                    { value: 'MCA', label: 'MCA' },
                    { value: 'MBA', label: 'MBA' },
                    { value: 'Ph.D', label: 'Ph.D' },
                    { value: 'Other', label: 'Other Degree' },
                  ]}
                />

                <Input
                  label="Department / Branch"
                  value={branch}
                  onChange={e => setBranch(e.target.value)}
                  placeholder="e.g. Computer Science & Engineering"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Current Year"
                  value={year}
                  onChange={e => setYear(e.target.value)}
                  options={[
                    { value: '1st Year', label: '1st Year (Freshman)' },
                    { value: '2nd Year', label: '2nd Year (Sophomore)' },
                    { value: '3rd Year', label: '3rd Year (Junior)' },
                    { value: '4th Year', label: '4th Year (Senior)' },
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
          )}

          {/* STEP 2: LOCATION PREFERENCES */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-in fade-in">
              <div className="p-4 bg-[#EEF3FF] border-2 border-black rounded-2xl flex items-center gap-3">
                <Compass className="w-6 h-6 text-[#4F78FF] flex-shrink-0" />
                <p className="text-xs font-bold text-gray-800">
                  Campus Connect customizes your event recommendations based on your campus location and travel radius.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="City / Base Location"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  placeholder="e.g. Visakhapatnam, Hyderabad, Chennai"
                  required
                />

                <Input
                  label="State"
                  value={state}
                  onChange={e => setState(e.target.value)}
                  placeholder="e.g. Andhra Pradesh, Telangana"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#0A0A0A] block mb-2">
                  Event Discovery Radius: <span className="text-[#4F78FF] font-black">{preferredRadiusKm === 500 ? 'Pan-India (Any distance)' : `${preferredRadiusKm} km`}</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { value: 15, label: '15 km (Local)' },
                    { value: 50, label: '50 km (Metro Area)' },
                    { value: 150, label: '150 km (Regional)' },
                    { value: 500, label: 'Pan-India (Any)' },
                  ].map(option => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setPreferredRadiusKm(option.value)}
                      className={`p-3 rounded-xl text-xs font-bold border-2 transition-all ${
                        preferredRadiusKm === option.value
                          ? 'bg-[#FFC83D] border-black text-black shadow-retro-sm -translate-y-0.5'
                          : 'bg-white border-gray-300 text-gray-700 hover:border-black'
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: SKILLS & INTERESTS */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in">
              {/* Skills */}
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add custom skill (e.g. Next.js, Rust)"
                    value={customSkillInput}
                    onChange={e => setCustomSkillInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomSkill();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={addCustomSkill}
                    className="flex-shrink-0"
                  >
                    <Plus className="w-4 h-4 mr-1" /> ADD
                  </Button>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                    TECHNICAL & CREATIVE SKILLS ({selectedSkills.length} SELECTED)
                  </p>
                  <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2 border-2 border-dashed border-gray-300 rounded-2xl">
                    {availableSkills.map((skill, idx) => {
                      const isSelected = selectedSkills.includes(skill);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleSkill(skill)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all select-none ${
                            isSelected
                              ? 'bg-[#FFC83D] text-black border-black shadow-retro-sm -translate-y-0.5'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-black'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}
                          {skill}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Interests */}
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add custom interest (e.g. Quantum, Robotics)"
                    value={customInterestInput}
                    onChange={e => setCustomInterestInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addCustomInterest();
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={addCustomInterest}
                    className="flex-shrink-0"
                  >
                    <Plus className="w-4 h-4 mr-1" /> ADD
                  </Button>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                    EVENT INTERESTS & OPPORTUNITIES ({selectedInterests.length} SELECTED)
                  </p>
                  <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2 border-2 border-dashed border-gray-300 rounded-2xl">
                    {availableInterests.map((interest, idx) => {
                      const isSelected = selectedInterests.includes(interest);
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => toggleInterest(interest)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all select-none ${
                            isSelected
                              ? 'bg-[#4F78FF] text-white border-black shadow-retro-sm -translate-y-0.5'
                              : 'bg-white text-gray-700 border-gray-300 hover:border-black'
                          }`}
                        >
                          {isSelected ? '✓ ' : '+ '}
                          {interest}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: STUDENT ID & VERIFICATION */}
          {currentStep === 4 && (
            <div className="space-y-5 animate-in fade-in">
              {/* Profile Photo */}
              <div className="flex items-center gap-5">
                <Avatar src={avatarUrl} name={fullName} size="xl" />
                <div className="flex-1">
                  <label className="text-xs font-black uppercase tracking-wider text-black block mb-1">
                    Profile Photo <span className="text-[#EF4444]">*</span>
                  </label>
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-gray-50 hover:bg-[#EEF3FF] border-2 border-black rounded-xl text-xs font-bold text-black cursor-pointer shadow-retro-sm transition-all disabled:opacity-50">
                    <Camera className="w-4 h-4 text-[#4F78FF]" />
                    <span>{isUploadingAvatar ? 'Uploading photo...' : avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarChange}
                      disabled={isUploadingAvatar}
                      className="hidden"
                    />
                  </label>
                  <p className="text-[11px] text-gray-500 mt-1 font-medium">
                    PNG, JPG, or WebP up to 3MB. Face photo required for verification.
                  </p>
                </div>
              </div>

              {/* Bio */}
              <Textarea
                label="Student Bio / Headline"
                value={bio}
                onChange={e => setBio(e.target.value)}
                placeholder="Share your interests, what you are building, or what kind of hackathon team you are looking for..."
                rows={3}
              />

              {/* College ID Upload (Mandatory Student Verification) */}
              <div className={`p-5 rounded-2xl border-2 border-black space-y-3 transition-colors ${
                collegeIdCardUrl ? 'bg-[#F0FDF4] border-[#16A34A]' : 'bg-[#FFF9E6] border-[#FFC83D]'
              }`}>
                <div className="flex items-start gap-3">
                  <ShieldCheck className={`w-6 h-6 flex-shrink-0 mt-0.5 ${collegeIdCardUrl ? 'text-[#16A34A]' : 'text-[#4F78FF]'}`} />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-black uppercase tracking-wider text-black">
                        COLLEGE ID CARD VERIFICATION
                      </h4>
                      <span className="text-[10px] bg-[#EF4444] text-white px-2 py-0.5 rounded font-black tracking-wider">
                        MANDATORY
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-gray-700 leading-relaxed mt-1">
                      Upload your Student ID Card or College Bonafide. This document is strictly private, reviewed only by verified campus administration, and is required to complete onboarding and unlock event publishing privileges.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-gray-100 border-2 border-black rounded-xl text-xs font-black uppercase tracking-wider text-black cursor-pointer shadow-retro-sm transition-all disabled:opacity-50">
                    <Upload className="w-4 h-4 text-[#4F78FF]" />
                    <span>
                      {isUploadingId
                        ? 'Uploading ID...'
                        : idFileName || collegeIdCardUrl
                        ? 'Change ID Document'
                        : 'Upload Student ID Card *'}
                    </span>
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleIdCardChange}
                      disabled={isUploadingId}
                      className="hidden"
                    />
                  </label>

                  {(idFileName || collegeIdCardUrl) && (
                    <span className="text-xs font-black text-[#16A34A] flex items-center gap-1.5 px-3 py-1 bg-white rounded-lg border border-[#16A34A]/40 shadow-sm">
                      <Check className="w-4 h-4" /> {idFileName || 'Student ID Attached'}
                    </span>
                  )}
                </div>

                {!collegeIdCardUrl && (
                  <p className="text-[11px] font-bold text-[#B45309]">
                    * You cannot proceed without uploading your Student ID card.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between gap-4 pt-6 mt-6 border-t-2 border-gray-100">
            {currentStep > 1 ? (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={prevStep}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                BACK
              </Button>
            ) : (
              <div />
            )}

            {currentStep < 4 ? (
              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={nextStep}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                NEXT STEP
              </Button>
            ) : (
              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={handleFinish}
                isLoading={isLoading || isUploadingId || isUploadingAvatar}
                disabled={isLoading || isUploadingId || isUploadingAvatar}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                SUBMIT FOR VERIFICATION & ENTER
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
