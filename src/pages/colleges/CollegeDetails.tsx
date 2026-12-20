import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { collegeService } from '../../services/collegeService';
import { eventService } from '../../services/eventService';
import { profileService } from '../../services/profileService';
import { College, Event, Profile } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EventCard } from '../../components/events/EventCard';
import { StudentCard } from '../../components/students/StudentCard';
import { Building2, MapPin, Globe, Calendar, Users, ArrowLeft, ArrowUpRight } from 'lucide-react';

export const CollegeDetails: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [college, setCollege] = useState<College | null>(null);
  const [events, setEvents] = useState<Event[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);

  useEffect(() => {
    async function loadCollegeData() {
      if (!id) return;
      const col = await collegeService.getCollegeById(id);
      if (!col) {
        navigate('/events');
        return;
      }
      setCollege(col);

      // Load college events & students from Supabase
      const [eventsRes, studentsRes] = await Promise.all([
        eventService.getEvents({ collegeId: id }),
        profileService.searchStudents({ collegeName: col.name }),
      ]);

      setEvents(eventsRes.events);
      setStudents(studentsRes.students);
    }
    loadCollegeData();
  }, [id, navigate]);

  if (!college) return null;

  return (
    <div className="max-w-5xl mx-auto space-y-8 select-none">
      <div>
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black hover:text-[#4F78FF]"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
      </div>

      {/* College Banner */}
      <div className="bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl">
        <div className="h-32 sm:h-44 bg-gradient-to-r from-[#4F78FF] via-[#FFC83D] to-[#22C55E] border-b-3 border-black" />

        <div className="p-6 sm:p-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-16 sm:-mt-20 mb-6">
            <div className="flex items-end gap-4">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-white border-3 border-black flex items-center justify-center p-3 shadow-retro">
                <Building2 className="w-12 h-12 text-[#4F78FF]" />
              </div>
              <div className="space-y-1 mb-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black text-black font-display">
                    {college.name}
                  </h1>
                  {college.is_verified && <Badge variant="verified" size="sm" />}
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-700">
                  <MapPin className="w-3.5 h-3.5 text-[#FFC83D]" />
                  <span>{college.location}, {college.city}, {college.state}</span>
                </div>
              </div>
            </div>

            {college.website && (
              <a href={college.website} target="_blank" rel="noreferrer">
                <Button variant="outline" size="sm" rightIcon={<ArrowUpRight className="w-4 h-4" />}>
                  VISIT WEBSITE
                </Button>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* College Events */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#4F78FF]" />
            EVENTS HOSTED ({events.length})
          </h2>
        </div>

        {events.length === 0 ? (
          <div className="p-6 bg-white border-2 border-black rounded-2xl text-center text-xs font-bold text-gray-500">
            No active events published from this campus yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map(evt => (
              <EventCard key={evt.id} event={evt} />
            ))}
          </div>
        )}
      </div>

      {/* College Students */}
      <div className="space-y-4 pt-4 border-t-2 border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-black font-display flex items-center gap-2">
            <Users className="w-5 h-5 text-[#22C55E]" />
            STUDENTS ENROLLED ({students.length})
          </h2>
        </div>

        {students.length === 0 ? (
          <div className="p-6 bg-white border-2 border-black rounded-2xl text-center text-xs font-bold text-gray-500">
            No students registered from this college yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {students.map(std => (
              <StudentCard key={std.id} student={std} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
