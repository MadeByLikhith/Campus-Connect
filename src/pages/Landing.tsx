import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Ticker } from '../components/common/Ticker';
import { EventCard } from '../components/events/EventCard';
import { StudentCard } from '../components/students/StudentCard';
import { eventService } from '../services/eventService';
import { profileService } from '../services/profileService';
import { collegeService } from '../services/collegeService';
import { Event, Profile } from '../types';
import {
  Sparkles,
  ArrowRight,
  Compass,
  Users,
  Trophy,
  TrendingUp,
  Code2,
  Palette,
  GraduationCap,
  Activity,
  Briefcase,
  HeartHandshake,
  CheckCircle2,
  ChevronDown,
  ShieldCheck,
  Search,
  Bell,
  Globe2,
} from 'lucide-react';

export const Landing: React.FC = () => {
  const navigate = useNavigate();
  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [featuredStudents, setFeaturedStudents] = useState<Profile[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [counts, setCounts] = useState({ students: 0, colleges: 0, events: 0 });

  useEffect(() => {
    async function loadLandingData() {
      try {
        const [eventsRes, studentsRes, collegesList] = await Promise.all([
          eventService.getEvents({ status: 'published', pageSize: 3, sortBy: 'upcoming' }),
          profileService.searchStudents({ pageSize: 3 }),
          collegeService.getColleges(),
        ]);

        setUpcomingEvents(eventsRes.events);
        setFeaturedStudents(studentsRes.students);
        setCounts({
          students: studentsRes.total || (studentsRes.students.length > 0 ? studentsRes.students.length : 1),
          colleges: collegesList.length || 45,
          events: eventsRes.total || 0,
        });
      } catch (err) {
        console.error('Error loading landing data:', err);
      }
    }
    loadLandingData();
  }, []);

  const whyCards = [
    {
      step: '01',
      title: 'DISCOVER',
      subtitle: 'Find events happening across colleges.',
      desc: 'Hackathons, coding sprints, cultural fests, and workshops that previously stayed locked inside college WhatsApp groups.',
      color: 'bg-[#4F78FF]',
      textColor: 'text-white',
      icon: Compass,
    },
    {
      step: '02',
      title: 'CONNECT',
      subtitle: 'Meet students who share your interests.',
      desc: 'Find teammates for competitions, co-founders for startups, or peers across other campuses with complementary skills.',
      color: 'bg-[#FFC83D]',
      textColor: 'text-black',
      icon: Users,
    },
    {
      step: '03',
      title: 'PARTICIPATE',
      subtitle: 'Register for hackathons, competitions & activities.',
      desc: 'Instant 1-click RSVP with real-time seat limits, deadline tracking, and venue coordination directly on the platform.',
      color: 'bg-[#A855F7]',
      textColor: 'text-white',
      icon: Trophy,
    },
    {
      step: '04',
      title: 'GROW',
      subtitle: 'Build your network and discover new opportunities.',
      desc: 'Earn verified campus recognition, showcase portfolio builds, and unlock internship & fellowship opportunities.',
      color: 'bg-[#22C55E]',
      textColor: 'text-white',
      icon: TrendingUp,
    },
  ];

  const categories = [
    {
      name: 'TECHNICAL',
      color: 'bg-[#EEF3FF] border-[#4F78FF]',
      tagColor: 'text-[#4F78FF]',
      icon: Code2,
      subcategories: ['Hackathons', 'Coding competitions', 'Workshops', 'Tech talks', 'AI/ML events', 'Web development', 'Cybersecurity', 'Robotics'],
    },
    {
      name: 'CULTURAL',
      color: 'bg-[#F4ECFF] border-[#A855F7]',
      tagColor: 'text-[#A855F7]',
      icon: Palette,
      subcategories: ['Dancing', 'Singing', 'Drawing', 'Photography', 'Drama', 'Fashion', 'Literary events'],
    },
    {
      name: 'ACADEMIC',
      color: 'bg-[#FFF7D6] border-[#FFC83D]',
      tagColor: 'text-black',
      icon: GraduationCap,
      subcategories: ['Seminars', 'Conferences', 'Paper presentations', 'Guest lectures', 'Quiz competitions'],
    },
    {
      name: 'SPORTS',
      color: 'bg-[#EDFCF2] border-[#22C55E]',
      tagColor: 'text-[#22C55E]',
      icon: Activity,
      subcategories: ['Cricket', 'Football', 'Basketball', 'Badminton', 'Athletics', 'Esports'],
    },
    {
      name: 'CAREER',
      color: 'bg-[#FFF7D6] border-[#FFC83D]',
      tagColor: 'text-black',
      icon: Briefcase,
      subcategories: ['Placements', 'Internships', 'Career fairs', 'Resume workshops', 'Industry sessions'],
    },
    {
      name: 'SOCIAL',
      color: 'bg-[#EEF3FF] border-[#4F78FF]',
      tagColor: 'text-[#4F78FF]',
      icon: HeartHandshake,
      subcategories: ['Clubs', 'Communities', 'Volunteering', 'Student meetups'],
    },
  ];

  const howSteps = [
    {
      num: '01',
      title: 'CREATE YOUR ACCOUNT',
      desc: 'Sign up with your college email. Real verification ensures an authentic student-only ecosystem.',
      color: 'bg-[#4F78FF]',
    },
    {
      num: '02',
      title: 'BUILD YOUR PROFILE',
      desc: 'Add your degree, branch, year, tech skills, and interests so peers and organizers can find you.',
      color: 'bg-[#FFC83D]',
    },
    {
      num: '03',
      title: 'DISCOVER EVENTS',
      desc: 'Filter hackathons, seminars, and cultural festivals across campuses. Never miss another deadline.',
      color: 'bg-[#A855F7]',
    },
    {
      num: '04',
      title: 'CONNECT + PARTICIPATE',
      desc: 'RSVP directly, join team discussions, and form cross-college squads to compete and build together.',
      color: 'bg-[#22C55E]',
    },
  ];

  const features = [
    {
      title: 'REAL-TIME EVENTS',
      desc: 'Events appear on the platform immediately after publishing. No manual page refresh needed.',
      icon: Sparkles,
      color: 'bg-[#EEF3FF]',
    },
    {
      title: 'SMART SEARCH',
      desc: 'Search students, colleges, events, and opportunities by tech stack, branch, or keywords.',
      icon: Search,
      color: 'bg-[#FFF7D6]',
    },
    {
      title: 'REAL-TIME NOTIFICATIONS',
      desc: 'Get notified when events matching your exact skills and interests are published.',
      icon: Bell,
      color: 'bg-[#F4ECFF]',
    },
    {
      title: 'CROSS-COLLEGE DISCOVERY',
      desc: 'Discover events and active student builders beyond your own campus walls.',
      icon: Globe2,
      color: 'bg-[#EDFCF2]',
    },
    {
      title: 'STUDENT PROFILES',
      desc: 'Showcase your real projects, skills, branch, and event activity in a unified student identity.',
      icon: Users,
      color: 'bg-[#EEF3FF]',
    },
    {
      title: 'CONNECTIONS',
      desc: 'Send connection requests, expand your collegiate network, and chat in real time.',
      icon: HeartHandshake,
      color: 'bg-[#FFF7D6]',
    },
    {
      title: 'EVENT REGISTRATION',
      desc: 'Register or RSVP directly from the platform with automatic seat counts and deadline checks.',
      icon: CheckCircle2,
      color: 'bg-[#F4ECFF]',
    },
    {
      title: 'VERIFIED CAMPUSES',
      desc: 'Clearly identify events and students verified by certified college administrators.',
      icon: ShieldCheck,
      color: 'bg-[#EDFCF2]',
    },
  ];

  const faqs = [
    {
      q: 'What is Campus Connect?',
      a: 'Campus Connect is a centralized cross-college student event and networking platform. It brings hackathons, workshops, cultural fests, competitions, internships, and student communities from across different universities into one single real-time platform.',
    },
    {
      q: 'Who can join Campus Connect?',
      a: 'Any currently enrolled college student, faculty member, or approved event organizer can join. All accounts go through email verification and optional student ID check to maintain community integrity.',
    },
    {
      q: 'Can students from different colleges join?',
      a: 'Yes, absolutely! The core purpose of Campus Connect is cross-college connectivity. You can discover events hosted by other universities, RSVP, and connect with students across institutes.',
    },
    {
      q: 'Can students create events?',
      a: 'Yes! Student club leads, community managers, and student organizers can create and publish events with posters, schedules, eligibility, and RSVP links.',
    },
    {
      q: 'Can faculty create events?',
      a: 'Yes, faculty and department heads have organizer privileges to post academic conferences, research symposiums, seminars, and guest lectures.',
    },
    {
      q: 'How does student verification work?',
      a: 'Students can upload a photo of their College ID card during onboarding or from profile settings. College IDs are stored in a strictly private, encrypted bucket and never publicly displayed. Once reviewed by campus admins, a "VERIFIED CAMPUS" badge is awarded.',
    },
    {
      q: 'How do event notifications work?',
      a: 'Campus Connect matches published events against your profile skills, interests, and college. When an organizer publishes a matching event or updates an event you registered for, you receive instant real-time alerts.',
    },
    {
      q: 'Can I register for events from another college?',
      a: 'Yes! Most events marked "Open to all students" accept cross-college participants. If an event is designated "College Only", its eligibility criteria will clearly state that restriction.',
    },
    {
      q: 'Can I connect with students from other colleges?',
      a: 'Yes! You can search students by skills (e.g. React, Python, UI/UX, AI/ML), send connection requests, and message each other directly to form hackathon squads and collaborate on projects.',
    },
    {
      q: 'Is Campus Connect free?',
      a: 'Yes, Campus Connect is 100% free for students and college organizers to discover, network, and participate in campus opportunities.',
    },
  ];

  return (
    <div className="w-full flex flex-col bg-white">
      {/* 1. HERO SECTION */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF7D6] border-2 border-black shadow-retro-sm mb-8 animate-in fade-in">
          <Sparkles className="w-4 h-4 text-black" />
          <span className="text-xs font-black uppercase tracking-wider text-black">
            BUILT FOR STUDENTS. POWERED BY CAMPUSES.
          </span>
        </div>

        {/* Main Heading */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight text-[#0A0A0A] font-display max-w-5xl mx-auto leading-[1.08] mb-6">
          DISCOVER <span className="inline-block bg-[#4F78FF] text-white px-2 py-0.5 rounded-lg border-2 border-black rotate-[-1deg] shadow-retro-sm">EVENTS</span>,{' '}
          CONNECT WITH <span className="inline-block bg-[#FFC83D] text-black px-2 py-0.5 rounded-lg border-2 border-black rotate-[1.5deg] shadow-retro-sm">STUDENTS</span>,{' '}
          BUILD YOUR CAMPUS <span className="underline decoration-[#A855F7] decoration-wavy decoration-4">NETWORK</span>.
        </h1>

        {/* Supporting Text */}
        <p className="text-base sm:text-xl text-gray-700 font-medium max-w-3xl mx-auto mb-10 leading-relaxed">
          One platform for students to discover college events, competitions, hackathons, workshops, cultural activities and opportunities from campuses everywhere.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto mb-12">
          <Link to="/events" className="w-full sm:w-auto">
            <Button
              variant="primary"
              size="lg"
              className="w-full text-base sm:px-8"
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              EXPLORE EVENTS
            </Button>
          </Link>
          <Link to="/signup" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full text-base sm:px-8">
              JOIN CAMPUS CONNECT
            </Button>
          </Link>
        </div>

        {/* Live Counters */}
        <div className="inline-flex flex-wrap items-center justify-center gap-6 sm:gap-12 p-4 sm:p-5 bg-white border-2 border-black rounded-2xl shadow-retro">
          <div className="text-center">
            <span className="block text-2xl sm:text-3xl font-black text-black">
              {counts.students}+
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Students Active
            </span>
          </div>
          <div className="w-px h-8 bg-black/20" />
          <div className="text-center">
            <span className="block text-2xl sm:text-3xl font-black text-[#4F78FF]">
              {counts.colleges}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Verified Campuses
            </span>
          </div>
          <div className="w-px h-8 bg-black/20" />
          <div className="text-center">
            <span className="block text-2xl sm:text-3xl font-black text-[#22C55E]">
              {counts.events}
            </span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
              Published Events
            </span>
          </div>
        </div>
      </section>

      {/* 2. ROLLING TICKER MARQUEE */}
      <Ticker />

      {/* 3. WHY CAMPUS CONNECT? */}
      <section id="why-us" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full relative">
        <div id="about" className="absolute -top-24 left-0" />
        <div className="text-center mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-[#4F78FF] bg-[#EEF3FF] px-3 py-1 rounded-md border border-[#4F78FF]/30">
            THE PLATFORM ADVANTAGE
          </span>
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-3">
            WHY CAMPUS CONNECT?
          </h2>
          <p className="text-gray-600 font-medium text-sm sm:text-base max-w-2xl mx-auto mt-2">
            No more relying on chaotic WhatsApp groups and missed notice boards. Here is how we supercharge your collegiate journey.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {whyCards.map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className="flex flex-col bg-white border-2 border-black rounded-2xl p-6 shadow-retro hover:-translate-y-1.5 hover:shadow-retro-lg transition-all duration-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl ${card.color} border-2 border-black flex items-center justify-center shadow-retro-sm`}>
                    <Icon className={`w-6 h-6 ${card.textColor}`} />
                  </div>
                  <span className="text-2xl font-black text-gray-300 font-display">
                    {card.step}
                  </span>
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight text-[#0A0A0A] mb-1">
                  {card.title}
                </h3>
                <h4 className="text-xs font-bold text-[#4F78FF] mb-3">
                  &ldquo;{card.subtitle}&rdquo;
                </h4>
                <p className="text-xs font-medium text-gray-600 leading-relaxed">
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. UPCOMING ACROSS CAMPUSES (Real published events) */}
      <section className="py-20 bg-[#F9FAFB] border-y-3 border-black px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-[#22C55E] bg-[#EDFCF2] px-3 py-1 rounded-md border border-[#22C55E]/30">
                LIVE NOW
              </span>
              <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-3">
                UPCOMING ACROSS CAMPUSES
              </h2>
              <p className="text-gray-600 font-medium text-sm sm:text-base mt-2">
                Discover flagship hackathons, workshops, and fests happening this month.
              </p>
            </div>
            <Link to="/events">
              <Button variant="outline" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                VIEW ALL EVENTS
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map(event => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </div>
      </section>

      {/* 5. EVENT CATEGORIES */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-[#A855F7] bg-[#F4ECFF] px-3 py-1 rounded-md border border-[#A855F7]/30">
            EXPLORE BY DISCIPLINE
          </span>
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-3 max-w-3xl mx-auto">
            WHATEVER YOU&apos;RE INTO, THERE&apos;S AN EVENT FOR YOU.
          </h2>
          <p className="text-gray-600 font-medium text-sm sm:text-base max-w-xl mx-auto mt-2">
            Choose a category to filter active events and competitions across partner universities.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat, idx) => {
            const Icon = cat.icon;
            return (
              <div
                key={idx}
                onClick={() => navigate(`/events?category=${cat.name}`)}
                className={`flex flex-col p-6 rounded-2xl border-2 border-black ${cat.color} shadow-retro hover:-translate-y-1.5 hover:shadow-retro-lg transition-all duration-200 cursor-pointer`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl bg-white border-2 border-black flex items-center justify-center shadow-retro-sm">
                    <Icon className="w-5 h-5 text-black" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-black" />
                </div>
                <h3 className="text-2xl font-black uppercase tracking-tight text-black mb-3">
                  {cat.name}
                </h3>
                <div className="flex flex-wrap gap-1.5 mt-auto">
                  {cat.subcategories.map((sub, sIdx) => (
                    <span
                      key={sIdx}
                      className="text-[11px] font-bold bg-white/90 text-black px-2 py-0.5 rounded-md border border-black/30"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. HOW IT WORKS */}
      <section id="how-it-works" className="py-20 bg-[#FFF7D6] border-y-3 border-black px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-xs font-black uppercase tracking-widest text-black bg-white px-3 py-1 rounded-md border border-black">
              SIMPLE 4-STEP ONBOARDING
            </span>
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-3">
              HOW CAMPUS CONNECT WORKS
            </h2>
            <p className="text-gray-700 font-medium text-sm sm:text-base max-w-xl mx-auto mt-2">
              From discovering opportunities to forming winning teams in under 2 minutes.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {howSteps.map((step, idx) => (
              <div
                key={idx}
                className="bg-white border-2 border-black rounded-2xl p-6 shadow-retro relative flex flex-col"
              >
                <div className={`w-12 h-12 rounded-xl ${step.color} border-2 border-black flex items-center justify-center text-white font-black text-lg shadow-retro-sm mb-5`}>
                  {step.num}
                </div>
                <h3 className="text-lg font-black uppercase tracking-tight text-black mb-2">
                  {step.title}
                </h3>
                <p className="text-xs font-medium text-gray-600 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. EVERYTHING YOU NEED IN ONE PLACE (Features Grid) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-[#4F78FF] bg-[#EEF3FF] px-3 py-1 rounded-md border border-[#4F78FF]/30">
            ALL-IN-ONE ARCHITECTURE
          </span>
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-3">
            EVERYTHING YOU NEED IN ONE PLACE.
          </h2>
          <p className="text-gray-600 font-medium text-sm sm:text-base max-w-2xl mx-auto mt-2">
            Engineered specifically to solve student discovery and cross-campus collaboration friction.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="bg-white border-2 border-black rounded-2xl p-5 shadow-retro hover:-translate-y-1 hover:shadow-retro-lg transition-all"
              >
                <div className={`w-10 h-10 rounded-xl ${feat.color} border-2 border-black flex items-center justify-center shadow-retro-sm mb-3.5`}>
                  <Icon className="w-5 h-5 text-black" />
                </div>
                <h4 className="text-base font-black uppercase tracking-tight text-black mb-1.5">
                  {feat.title}
                </h4>
                <p className="text-xs font-medium text-gray-600 leading-relaxed">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. DISCOVER STUDENTS PREVIEW */}
      <section className="py-20 bg-[#EEF3FF] border-y-3 border-black px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div>
              <span className="text-xs font-black uppercase tracking-widest text-[#4F78FF] bg-white px-3 py-1 rounded-md border border-black">
                PEER NETWORK
              </span>
              <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-3">
                DISCOVER STUDENTS
              </h2>
              <p className="text-gray-700 font-medium text-sm sm:text-base mt-2">
                Connect with students who share your skills, interests and ambitions.
              </p>
            </div>
            <Link to="/discover">
              <Button variant="outline" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
                EXPLORE ALL STUDENTS
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredStudents.map(student => (
              <StudentCard key={student.id} student={student} />
            ))}
          </div>
        </div>
      </section>

      {/* 9. FAQ ACCORDION */}
      <section id="faq" className="py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
        <div className="text-center mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-[#FFC83D] bg-black px-3 py-1 rounded-md">
            FREQUENTLY ASKED QUESTIONS
          </span>
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display mt-3">
            GOT QUESTIONS? WE&apos;VE GOT ANSWERS.
          </h2>
          <p className="text-gray-600 font-medium text-sm sm:text-base mt-2">
            Everything you need to know about joining, verifying, and participating.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="bg-white border-2 border-black rounded-2xl shadow-retro overflow-hidden transition-all"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left font-black text-base sm:text-lg text-black hover:bg-gray-50 transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#4F78FF]' : 'text-black'
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-1 text-sm font-medium text-gray-700 leading-relaxed border-t border-gray-100 animate-in fade-in">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. CALL TO ACTION BANNER */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="relative bg-[#FFC83D] border-3 border-black rounded-3xl p-8 sm:p-14 shadow-retro-xl overflow-hidden text-center">
          <div className="max-w-3xl mx-auto space-y-6">
            <span className="inline-block px-3 py-1 rounded-lg bg-black text-white text-xs font-black uppercase tracking-widest">
              START YOUR CAMPUS JOURNEY
            </span>
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight text-[#0A0A0A] font-display leading-tight">
              JOIN THOUSANDS OF STUDENTS ACROSS COLLEGES TODAY.
            </h2>
            <p className="text-base sm:text-lg font-bold text-black/80 max-w-xl mx-auto">
              Never miss a hackathon, cultural fest, or career opportunity again. Connect with students from campuses everywhere.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link to="/signup" className="w-full sm:w-auto">
                <Button variant="secondary" size="lg" className="w-full text-base sm:px-10">
                  CREATE FREE ACCOUNT →
                </Button>
              </Link>
              <Link to="/events" className="w-full sm:w-auto">
                <Button variant="outline" size="lg" className="w-full text-base sm:px-8">
                  EXPLORE EVENTS
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
