import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { eventService, EventFilterOptions } from '../../services/eventService';
import { collegeService } from '../../services/collegeService';
import { College, Event, EventCategory } from '../../types';
import { EventCard } from '../../components/events/EventCard';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { EventCardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { supabase, isSupabaseConfigured, realtimeBus } from '../../lib/supabase';
import {
  Search,
  Filter,
  Calendar,
  X,
  PlusCircle,
  Bookmark,
  CheckCircle2,
} from 'lucide-react';

const CATEGORY_TABS = [
  { label: 'ALL EVENTS', value: 'ALL' },
  { label: 'TECHNICAL', value: 'TECHNICAL' },
  { label: 'CULTURAL', value: 'CULTURAL' },
  { label: 'ACADEMIC', value: 'ACADEMIC' },
  { label: 'SPORTS', value: 'SPORTS' },
  { label: 'CAREER', value: 'CAREER' },
  { label: 'SOCIAL', value: 'SOCIAL' },
  { label: 'MY RSVPS', value: 'MY_RSVPS' },
  { label: 'SAVED', value: 'SAVED' },
];

export const Events: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // URL state synchronization
  const initialCategory = searchParams.get('category') || 'ALL';
  const initialSearch = searchParams.get('search') || '';
  const initialCollege = searchParams.get('college') || 'all';
  const initialMode = searchParams.get('mode') || 'all';

  const [activeTab, setActiveTab] = useState(initialCategory);
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCollege, setSelectedCollege] = useState(initialCollege);
  const [selectedMode, setSelectedMode] = useState(initialMode);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [events, setEvents] = useState<Event[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [colleges, setColleges] = useState<College[]>([]);

  useEffect(() => {
    collegeService.getColleges().then(setColleges);
  }, []);

  // Load events based on filters
  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);

      const filterOptions: EventFilterOptions = {
        searchQuery,
        userId: user?.id,
        collegeId: selectedCollege !== 'all' ? selectedCollege : undefined,
        isOnline: selectedMode === 'online' ? true : selectedMode === 'offline' ? false : null,
      };

      if (activeTab === 'MY_RSVPS') {
        filterOptions.onlyMyRsvps = true;
      } else if (activeTab === 'SAVED') {
        filterOptions.onlySaved = true;
      } else if (activeTab !== 'ALL') {
        filterOptions.category = activeTab as EventCategory;
      }

      const res = await eventService.getEvents(filterOptions);
      setEvents(res.events);
      setTotalEvents(res.total);
    } catch (err) {
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, selectedCollege, selectedMode, user]);

  // Sync to URL parameters
  useEffect(() => {
    const params: Record<string, string> = {};
    if (activeTab !== 'ALL') params.category = activeTab;
    if (searchQuery.trim()) params.search = searchQuery.trim();
    if (selectedCollege !== 'all') params.college = selectedCollege;
    if (selectedMode !== 'all') params.mode = selectedMode;
    setSearchParams(params, { replace: true });
  }, [activeTab, searchQuery, selectedCollege, selectedMode, setSearchParams]);

  useEffect(() => {
    fetchEvents();

    const handleRealtime = (event: MessageEvent) => {
      const data = event.data;
      if (data?.topic === 'event_published' || data?.topic === 'rsvp_updated' || data?.topic === 'event_cancelled' || data?.topic === 'event_rsvp_changed') {
        fetchEvents();
      }
    };

    if ('addEventListener' in realtimeBus) {
      realtimeBus.addEventListener('message', handleRealtime as EventListener);
    }

    // Supabase Realtime subscription
    let channel: any = null;
    if (isSupabaseConfigured) {
      channel = supabase
        .channel('public-events-feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, () => {
          fetchEvents();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'event_registrations' }, () => {
          fetchEvents();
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
  }, [fetchEvents]);

  const clearFilters = () => {
    setActiveTab('ALL');
    setSearchQuery('');
    setSelectedCollege('all');
    setSelectedMode('all');
  };

  const hasActiveFilters =
    activeTab !== 'ALL' ||
    searchQuery.trim() !== '' ||
    selectedCollege !== 'all' ||
    selectedMode !== 'all';

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
            DISCOVER EVENTS
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-600 mt-0.5">
            Find hackathons, competitions, workshops, cultural events and opportunities happening across campuses.
          </p>
        </div>

        <Link to="/events/create">
          <Button variant="primary" size="md" leftIcon={<PlusCircle className="w-4 h-4" />}>
            PUBLISH EVENT
          </Button>
        </Link>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Input
            placeholder="Search events by title, topic, college, city..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant={filterDrawerOpen ? 'primary' : 'outline'}
            size="md"
            onClick={() => setFilterDrawerOpen(!filterDrawerOpen)}
            leftIcon={<Filter className="w-4 h-4" />}
            className="w-full sm:w-auto"
          >
            FILTERS {hasActiveFilters && '•'}
          </Button>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="md"
              onClick={clearFilters}
              leftIcon={<X className="w-4 h-4" />}
              className="text-xs font-bold"
            >
              CLEAR
            </Button>
          )}
        </div>
      </div>

      {/* Filter Options Expandable Drawer */}
      {filterDrawerOpen && (
        <div className="p-4 sm:p-5 bg-white border-2 border-black rounded-2xl shadow-retro-md grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 animate-in slide-in-from-top-2">
          <Select
            label="College Campus"
            value={selectedCollege}
            onChange={e => setSelectedCollege(e.target.value)}
          >
            <option value="all">All Campuses</option>
            {colleges.map(c => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            label="Event Format"
            value={selectedMode}
            onChange={e => setSelectedMode(e.target.value)}
          >
            <option value="all">All Formats</option>
            <option value="offline">In-Person (Campus)</option>
            <option value="online">Online / Virtual</option>
          </Select>
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none select-none">
        {CATEGORY_TABS.map(tab => {
          const isActive = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider whitespace-nowrap border-2 transition-all ${
                isActive
                  ? 'bg-[#FFC83D] text-black border-black shadow-retro-sm -translate-y-0.5'
                  : 'bg-white text-gray-700 border-gray-300 hover:border-black hover:text-black'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Events Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <EventCardSkeleton />
          <EventCardSkeleton />
          <EventCardSkeleton />
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title={activeTab === 'MY_RSVPS' ? 'No Registered Events' : 'No Events Found'}
          description={
            activeTab === 'MY_RSVPS'
              ? 'You have not registered for any events yet. Explore upcoming hackathons and fests!'
              : activeTab === 'SAVED'
              ? 'You have not bookmarked any events yet. Click the bookmark icon on any card to save it.'
              : 'No events match your current search and filter combination.'
          }
          actionText={hasActiveFilters ? 'CLEAR ALL FILTERS' : 'BROWSE ALL EVENTS'}
          onAction={clearFilters}
        />
      ) : (
        <div className="space-y-4">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">
            SHOWING {events.length} OF {totalEvents} EVENTS
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map(event => (
              <EventCard
                key={event.id}
                event={event}
                onBookmarkToggle={() => fetchEvents()}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
