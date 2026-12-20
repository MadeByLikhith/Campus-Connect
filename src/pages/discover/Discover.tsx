import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { profileService, StudentFilterOptions } from '../../services/profileService';
import { collegeService } from '../../services/collegeService';
import { College, Profile, Skill } from '../../types';
import { StudentCard } from '../../components/students/StudentCard';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Button } from '../../components/ui/Button';
import { StudentCardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Search, Filter, X, Users, Loader2 } from 'lucide-react';

export const Discover: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Immediate input state for typing responsiveness
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  // Debounced search query (updated 300ms after user pauses typing)
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('search') || '');

  const [selectedCollege, setSelectedCollege] = useState(searchParams.get('college') || 'all');
  const [selectedYear, setSelectedYear] = useState(searchParams.get('year') || 'all');
  const [selectedSkill, setSelectedSkill] = useState(searchParams.get('skill') || 'all');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [students, setStudents] = useState<Profile[]>([]);
  const [totalStudents, setTotalStudents] = useState(0);
  const [loading, setLoading] = useState(true);
  const [colleges, setColleges] = useState<College[]>([]);
  const [allSkills, setAllSkills] = useState<string[]>([]);

  // Ref to cancel stale in-flight requests
  const abortControllerRef = useRef<AbortController | null>(null);

  // 1. Debounce input by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 300);

    return () => clearTimeout(handler);
  }, [searchInput]);

  // 2. Load filter options on mount
  useEffect(() => {
    async function loadFilters() {
      const [cList, sList] = await Promise.all([
        collegeService.getColleges(),
        collegeService.getSkills(),
      ]);
      setColleges(cList);
      setAllSkills(sList.map(s => s.name));
    }
    loadFilters();
  }, []);

  // 3. Fetch students with request cancellation to prevent stale overwrites
  const fetchStudents = useCallback(async () => {
    // Abort previous in-flight request if any
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      setLoading(true);
      const options: StudentFilterOptions = {
        searchQuery: debouncedQuery,
        collegeName: selectedCollege !== 'all' ? selectedCollege : undefined,
        year: selectedYear !== 'all' ? selectedYear : undefined,
        skill: selectedSkill !== 'all' ? selectedSkill : undefined,
        excludeUserId: user?.id,
        pageSize: 24,
      };

      const res = await profileService.searchStudents(options, controller.signal);

      if (!controller.signal.aborted) {
        setStudents(res.students);
        setTotalStudents(res.total);
      }
    } catch (err: any) {
      if (err.name !== 'AbortError' && !controller.signal.aborted) {
        console.error('Failed to load students:', err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [debouncedQuery, selectedCollege, selectedYear, selectedSkill, user?.id]);

  // 4. Sync search parameters with URL
  useEffect(() => {
    const params: Record<string, string> = {};
    if (debouncedQuery) params.search = debouncedQuery;
    if (selectedCollege !== 'all') params.college = selectedCollege;
    if (selectedYear !== 'all') params.year = selectedYear;
    if (selectedSkill !== 'all') params.skill = selectedSkill;
    setSearchParams(params, { replace: true });
  }, [debouncedQuery, selectedCollege, selectedYear, selectedSkill, setSearchParams]);

  // 5. Trigger search when debounced query or filters change
  useEffect(() => {
    fetchStudents();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [fetchStudents]);

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedQuery('');
    setSelectedCollege('all');
    setSelectedYear('all');
    setSelectedSkill('all');
  };

  const hasFilters =
    searchInput.trim() !== '' ||
    selectedCollege !== 'all' ||
    selectedYear !== 'all' ||
    selectedSkill !== 'all';

  return (
    <div className="space-y-6 select-none">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
            DISCOVER STUDENTS
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-600 mt-0.5">
            Connect with students who share your skills, interests and ambitions.
          </p>
        </div>
      </div>

      {/* Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Input
            placeholder="Search students by name, college, branch, or bio..."
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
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
            FILTERS {hasFilters && '•'}
          </Button>

          {hasFilters && (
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

      {/* Filter Drawer */}
      {filterDrawerOpen && (
        <div className="p-4 sm:p-5 bg-white border-2 border-black rounded-2xl shadow-retro-md grid grid-cols-1 sm:grid-cols-3 gap-4 animate-in slide-in-from-top-2">
          <Select
            label="College"
            value={selectedCollege}
            onChange={e => setSelectedCollege(e.target.value)}
          >
            <option value="all">All Campuses</option>
            {colleges.map(c => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </Select>

          <Select
            label="Academic Year"
            value={selectedYear}
            onChange={e => setSelectedYear(e.target.value)}
          >
            <option value="all">All Years</option>
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </Select>

          <Select
            label="Skill"
            value={selectedSkill}
            onChange={e => setSelectedSkill(e.target.value)}
          >
            <option value="all">All Skills</option>
            {allSkills.map((sk, idx) => (
              <option key={idx} value={sk}>
                {sk}
              </option>
            ))}
          </Select>
        </div>
      )}

      {/* Students List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StudentCardSkeleton />
          <StudentCardSkeleton />
          <StudentCardSkeleton />
        </div>
      ) : students.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No Students Found"
          description="We couldn't find any students matching your exact search criteria. Try adjusting your search query."
          actionText={hasFilters ? 'CLEAR ALL FILTERS' : undefined}
          onAction={clearFilters}
        />
      ) : (
        <div className="space-y-4">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">
            SHOWING {students.length} OF {totalStudents} STUDENTS
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {students.map(student => (
              <StudentCard key={student.id} student={student} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
