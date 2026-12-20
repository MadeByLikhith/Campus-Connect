import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { eventService } from '../services/eventService';
import { connectionService } from '../services/connectionService';
import { Event, EventCategory } from '../types';
import { EventCard } from '../components/events/EventCard';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { supabase, isSupabaseConfigured, realtimeBus } from '../lib/supabase';
import {
  Calendar,
  CheckCircle2,
  Users,
  Bookmark,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Clock,
  PlusCircle,
  Compass,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    eventsAvailable: 0,
    myRsvps: 0,
    connections: 0,
    savedEvents: 0,
  });

  const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([]);
  const [justPostedEvents, setJustPostedEvents] = useState<Event[]>([]);
  const [trendingEvents, setTrendingEvents] = useState<Event[]>([]);
  const [recommendedEvents, setRecommendedEvents] = useState<Event[]>([]);
  const [newlyArrivedEventId, setNewlyArrivedEventId] = useState<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;

    try {
      const [allEventsRes, myRsvpsRes, mySavedRes, userConns, interestRecs] = await Promise.all([
        eventService.getEvents({ status: 'published', userId: user.id }),
        eventService.getEvents({ onlyMyRsvps: true, userId: user.id }),
        eventService.getEvents({ onlySaved: true, userId: user.id }),
        connectionService.getConnections(user.id),
        profile?.interests && profile.interests.length > 0
          ? eventService.getEventsMatchingInterests(profile.interests, 3)
          : Promise.resolve([]),
      ]);

      const allEvents = allEventsRes.events;
      const acceptedConns = userConns.filter(c => c.status === 'accepted');

      // 1. Stats
      setStats({
        eventsAvailable: allEventsRes.total,
        myRsvps: myRsvpsRes.total,
        connections: acceptedConns.length,
        savedEvents: mySavedRes.total,
      });

      // 2. Upcoming events (sorted by event_date asc)
      const upcoming = [...allEvents].sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
      setUpcomingEvents(upcoming.slice(0, 6));

      // 3. Just posted (sorted by created_at desc)
      const justPosted = [...allEvents].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setJustPostedEvents(justPosted.slice(0, 3));

      // 4. Trending this week (sorted by RSVP count & view count)
      const trending = [...allEvents].sort((a, b) => (b.registration_count || 0) - (a.registration_count || 0));
      setTrendingEvents(trending.slice(0, 3));

      // 5. Interest recommendations
      setRecommendedEvents(interestRecs || []);
    } catch (err) {
      console.error('Error loading dashboard data:', err);
    }
  }, [user, profile?.interests]);

  useEffect(() => {
    loadDashboardData();

    // Listen to real-time events across tabs/users!
    const handleRealtime = (event: MessageEvent) => {
      const data = event.data;
      if (data?.topic === 'event_created' || data?.topic === 'event_published' || data?.topic === 'event_rsvp_changed' || data?.topic === 'event_cancelled') {
        if (data.payload?.id) {
          setNewlyArrivedEventId(data.payload.id);
          setTimeout(() => setNewlyArrivedEventId(null), 8000);
        }
        loadDashboardData();
      }
    };

    if ('addEventListener' in realtimeBus) {
      realtimeBus.addEventListener('message', handleRealtime as EventListener);
    }

    // Supabase Realtime channel
    let channel: any = null;
    if (isSupabaseConfigured) {
      channel = supabase
        .channel('dashboard-feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
          loadDashboardData();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'event_registrations' }, () => {
          loadDashboardData();
        })
        .subscribe();
    }

    return () => {
      if ('removeEventListener' in realtimeBus) {
        realtimeBus.removeEventListener('message', handleRealtime as EventListener);
      }
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [loadDashboardData]);

  return (
    <div className="space-y-8 select-none">
      {/* 1. HERO BLUE BANNER (Section 36, 121) */}
      <div className="relative bg-[#4F78FF] text-white border-3 border-black rounded-3xl p-6 sm:p-10 shadow-retro-xl overflow-hidden">
        {/* Subtle decorative geometry */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 -mb-10 w-32 h-32 bg-[#FFC83D]/20 rounded-full pointer-events-none" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm border-2 border-white/40 text-xs font-black uppercase tracking-wider text-white">
            <Sparkles className="w-3.5 h-3.5 text-[#FFC83D]" />
            <span>CAMPUS COMMAND CENTER</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black uppercase tracking-tight font-display leading-tight">
            YOUR CAMPUS NETWORK, IN ONE PLACE.
          </h1>

          <p className="text-sm sm:text-base font-semibold text-white/90 leading-relaxed max-w-xl">
            Discover students, events and opportunities from your campus and beyond.
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={() => navigate('/events')}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              DISCOVER EVENTS
            </Button>
            <Link to="/events/create">
              <Button
                variant="outline"
                size="md"
                className="bg-white text-black hover:bg-gray-100"
                leftIcon={<PlusCircle className="w-4 h-4 text-black" />}
              >
                PUBLISH EVENT
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. REAL DATABASE STATISTICS (Section 37) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Metric 1 */}
        <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-retro hover:-translate-y-0.5 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-500">
              EVENTS AVAILABLE
            </span>
            <div className="p-2 rounded-xl bg-[#EEF3FF] border border-black/20 text-[#4F78FF]">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-black">
            {stats.eventsAvailable}
          </div>
          <p className="text-[11px] font-bold text-gray-500 mt-1">Across verified campuses</p>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-retro hover:-translate-y-0.5 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-500">
              MY RSVPS
            </span>
            <div className="p-2 rounded-xl bg-[#EDFCF2] border border-black/20 text-[#22C55E]">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-black">
            {stats.myRsvps}
          </div>
          <Link to="/events/my-rsvps" className="text-[11px] font-bold text-[#4F78FF] hover:underline mt-1 block">
            View registered events →
          </Link>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-retro hover:-translate-y-0.5 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-500">
              CONNECTIONS
            </span>
            <div className="p-2 rounded-xl bg-[#FFF7D6] border border-black/20 text-black">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-black">
            {stats.connections}
          </div>
          <Link to="/connections" className="text-[11px] font-bold text-[#4F78FF] hover:underline mt-1 block">
            Manage network →
          </Link>
        </div>

        {/* Metric 4 */}
        <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-retro hover:-translate-y-0.5 transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-500">
              SAVED EVENTS
            </span>
            <div className="p-2 rounded-xl bg-[#F4ECFF] border border-black/20 text-[#A855F7]">
              <Bookmark className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-black text-black">
            {stats.savedEvents}
          </div>
          <Link to="/events/saved" className="text-[11px] font-bold text-[#4F78FF] hover:underline mt-1 block">
            View saved bookmarks →
          </Link>
        </div>
      </div>

      {/* 3. JUST POSTED (REAL-TIME SECTION - Section 39, 75) */}
      {justPostedEvents.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-[#FFC83D] border border-black animate-ping" />
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display">
                JUST POSTED
              </h2>
              <Badge variant="yellow" size="sm">REAL-TIME FEED</Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {justPostedEvents.map(event => (
              <EventCard
                key={event.id}
                event={event}
                isNew={event.id === newlyArrivedEventId || new Date(event.created_at).getTime() > Date.now() - 24 * 3600 * 1000}
                onBookmarkToggle={() => loadDashboardData()}
              />
            ))}
          </div>
        </section>
      )}

      {/* 3.5 RECOMMENDED FOR YOUR INTERESTS */}
      {recommendedEvents.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#A855F7]" />
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display">
                RECOMMENDED FOR YOUR INTERESTS
              </h2>
              <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-purple-100 text-[#A855F7] border border-[#A855F7]/30">
                MATCHED TOPICS
              </span>
            </div>
            <Link to="/events" className="text-xs font-black uppercase text-[#4F78FF] hover:underline flex items-center gap-1">
              Explore All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendedEvents.map(event => (
              <EventCard
                key={event.id}
                event={event}
                onBookmarkToggle={() => loadDashboardData()}
              />
            ))}
          </div>
        </section>
      )}

      {/* 4. UPCOMING EVENTS (MAIN FEED - Section 38) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display">
              UPCOMING EVENTS
            </h2>
            <p className="text-xs font-semibold text-gray-500">
              Sorted by nearest date. RSVP before deadlines close.
            </p>
          </div>
          <Link to="/events">
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
              EXPLORE ALL ({stats.eventsAvailable})
            </Button>
          </Link>
        </div>

        {upcomingEvents.length === 0 ? (
          <div className="p-8 text-center bg-white border-2 border-black rounded-2xl shadow-retro">
            <p className="text-sm font-bold text-gray-500">No upcoming events yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {upcomingEvents.map(event => (
              <EventCard
                key={event.id}
                event={event}
                onBookmarkToggle={() => loadDashboardData()}
              />
            ))}
          </div>
        )}
      </section>

      {/* 5. TRENDING THIS WEEK (Section 40) */}
      {trendingEvents.length > 0 && (
        <section className="space-y-4 pt-4 border-t-2 border-gray-200">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#FFF7D6] border border-black">
              <TrendingUp className="w-4 h-4 text-black" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display">
                TRENDING THIS WEEK
              </h2>
              <p className="text-xs font-semibold text-gray-500">
                Most popular events by confirmed student RSVPs.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trendingEvents.map(event => (
              <EventCard
                key={event.id}
                event={event}
                onBookmarkToggle={() => loadDashboardData()}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
