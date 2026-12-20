import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { eventService } from '../../services/eventService';
import { profileService } from '../../services/profileService';
import { collegeService } from '../../services/collegeService';
import { Event, Profile, College } from '../../types';
import { Search, X, Calendar, User, Building2, ArrowRight } from 'lucide-react';
import { Badge } from '../ui/Badge';

export interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [events, setEvents] = useState<Event[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
      // Command/Ctrl + K shortcut
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!query.trim()) {
      setEvents([]);
      setStudents([]);
      setColleges([]);
      return;
    }

    const q = query.toLowerCase().trim();
    let isCurrent = true;

    const timer = setTimeout(async () => {
      try {
        const [eventRes, studentRes, allColleges] = await Promise.all([
          eventService.getEvents({ searchQuery: q, pageSize: 4 }),
          profileService.searchStudents({ searchQuery: q, pageSize: 4 }),
          collegeService.getColleges(),
        ]);

        if (!isCurrent) return;

        setEvents(eventRes.events || []);
        setStudents(studentRes.students || []);

        const matchedColleges = allColleges
          .filter(c =>
            c.name.toLowerCase().includes(q) ||
            (c.city && c.city.toLowerCase().includes(q)) ||
            (c.location && c.location.toLowerCase().includes(q))
          )
          .slice(0, 4);

        setColleges(matchedColleges);
      } catch (err) {
        console.error('Error during global search:', err);
      }
    }, 200);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [query]);

  if (!isOpen) return null;

  const handleSelect = (url: string) => {
    onClose();
    navigate(url);
  };

  const hasResults = events.length > 0 || students.length > 0 || colleges.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Box */}
      <div className="relative w-full max-w-2xl bg-white border-3 border-black rounded-2xl shadow-retro-xl overflow-hidden z-10 animate-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b-2 border-black bg-white gap-3">
          <Search className="w-5 h-5 text-gray-500 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search events, students, colleges, skills..."
            className="w-full bg-transparent text-base font-bold text-[#0A0A0A] placeholder-gray-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-black"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-xs font-bold bg-gray-100 border border-black rounded shadow-retro-sm">
            ESC
          </kbd>
        </div>

        {/* Results Area */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-5">
          {!query.trim() && (
            <div className="py-8 text-center text-gray-500 font-medium text-sm">
              Type to search across <span className="font-bold text-black">Events</span>,{' '}
              <span className="font-bold text-black">Students</span>, and{' '}
              <span className="font-bold text-black">Colleges</span>.
            </div>
          )}

          {query.trim() && !hasResults && (
            <div className="py-8 text-center text-gray-500 font-medium text-sm">
              No results found for &ldquo;<span className="font-bold text-black">{query}</span>&rdquo;.
            </div>
          )}

          {/* Group 1: Events */}
          {events.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-gray-400">
                  EVENTS ({events.length})
                </span>
                <button
                  onClick={() => handleSelect(`/events?search=${encodeURIComponent(query)}`)}
                  className="text-xs font-bold text-[#4F78FF] hover:underline flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-1.5">
                {events.map(evt => (
                  <div
                    key={evt.id}
                    onClick={() => handleSelect(`/events/${evt.id}`)}
                    className="flex items-center justify-between p-2.5 rounded-xl border-2 border-transparent hover:border-black hover:bg-[#EEF3FF] cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-[#EEF3FF] border border-black/20 flex-shrink-0">
                        <Calendar className="w-4 h-4 text-[#4F78FF]" />
                      </div>
                      <div className="truncate">
                        <h5 className="text-sm font-bold text-black truncate">{evt.title}</h5>
                        <p className="text-xs text-gray-500 truncate">{evt.college?.name || 'Campus Event'}</p>
                      </div>
                    </div>
                    <Badge variant="blue" size="sm">{evt.category}</Badge>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Group 2: Students */}
          {students.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-gray-400">
                  STUDENTS ({students.length})
                </span>
                <button
                  onClick={() => handleSelect(`/discover?search=${encodeURIComponent(query)}`)}
                  className="text-xs font-bold text-[#4F78FF] hover:underline flex items-center gap-1"
                >
                  View all <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-1.5">
                {students.map(std => (
                  <div
                    key={std.id}
                    onClick={() => handleSelect(`/profile/${std.id}`)}
                    className="flex items-center justify-between p-2.5 rounded-xl border-2 border-transparent hover:border-black hover:bg-[#FFF7D6] cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-[#FFF7D6] border border-black/20 flex-shrink-0">
                        <User className="w-4 h-4 text-black" />
                      </div>
                      <div className="truncate">
                        <h5 className="text-sm font-bold text-black truncate">{std.full_name}</h5>
                        <p className="text-xs text-gray-500 truncate">
                          {std.degree} • {std.college_name}
                        </p>
                      </div>
                    </div>
                    {std.is_verified && <Badge variant="verified" size="sm" />}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Group 3: Colleges */}
          {colleges.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black uppercase tracking-wider text-gray-400">
                  COLLEGES ({colleges.length})
                </span>
              </div>
              <div className="space-y-1.5">
                {colleges.map(col => (
                  <div
                    key={col.id}
                    onClick={() => handleSelect(`/colleges/${col.id}`)}
                    className="flex items-center justify-between p-2.5 rounded-xl border-2 border-transparent hover:border-black hover:bg-[#F4ECFF] cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 rounded-lg bg-[#F4ECFF] border border-black/20 flex-shrink-0">
                        <Building2 className="w-4 h-4 text-[#A855F7]" />
                      </div>
                      <div className="truncate">
                        <h5 className="text-sm font-bold text-black truncate">{col.name}</h5>
                        <p className="text-xs text-gray-500 truncate">{col.city}, {col.state}</p>
                      </div>
                    </div>
                    {col.is_verified && <Badge variant="verified" size="sm" />}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
