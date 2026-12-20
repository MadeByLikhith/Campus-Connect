import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import {
  Briefcase,
  Trophy,
  GraduationCap,
  Sparkles,
  ExternalLink,
  Building2,
  Calendar,
  MapPin,
  ArrowRight,
} from 'lucide-react';

interface Opportunity {
  id: string;
  title: string;
  organization: string;
  type: 'INTERNSHIP' | 'FELLOWSHIP' | 'HACKATHON' | 'RESEARCH' | 'SCHOLARSHIP';
  stipendOrPrize: string;
  deadline: string;
  location: string;
  description: string;
  link: string;
  isVerified: boolean;
}

const OPPORTUNITIES_DATA: Opportunity[] = [
  {
    id: 'opp-1',
    title: 'Google Summer of Code (GSoC) 2026 Student Program',
    organization: 'Google Open Source',
    type: 'FELLOWSHIP',
    stipendOrPrize: '$1,500 - $3,000 Stipend',
    deadline: 'April 15, 2026',
    location: 'Remote / Global',
    description: 'Work with open source organizations under expert developer mentorship on world-changing software projects.',
    link: 'https://summerofcode.withgoogle.com',
    isVerified: true,
  },
  {
    id: 'opp-2',
    title: 'Smart India Hackathon (SIH) 2026',
    organization: 'Ministry of Education & AICTE',
    type: 'HACKATHON',
    stipendOrPrize: '₹1,00,000 per problem statement',
    deadline: 'May 30, 2026',
    location: 'Pan-India Nodal Centres',
    description: 'World’s biggest open innovation model. Solve pressing national challenges posed by government ministries and top industries.',
    link: 'https://sih.gov.in',
    isVerified: true,
  },
  {
    id: 'opp-3',
    title: 'Undergraduate Research Fellowship in Machine Learning',
    organization: 'Center for AI Research, IIT Madras',
    type: 'RESEARCH',
    stipendOrPrize: '₹25,000 / month Stipend',
    deadline: 'June 10, 2026',
    location: 'Chennai / Hybrid',
    description: 'Summer fellowship for undergraduate engineering students interested in foundational LLMs and robotics research.',
    link: 'https://iitm.ac.in/research',
    isVerified: true,
  },
  {
    id: 'opp-4',
    title: 'Frontend Engineer Intern (React & TypeScript)',
    organization: 'Vercel Ecosystem Labs',
    type: 'INTERNSHIP',
    stipendOrPrize: '₹40,000 / month',
    deadline: 'April 30, 2026',
    location: 'Bengaluru / Remote',
    description: 'Join a high-growth campus startup team building modern web developer tooling, edge computing platforms, and reactive UI frameworks.',
    link: 'https://campusconnect.edu/careers',
    isVerified: true,
  },
];

export const Opportunities: React.FC = () => {
  const [selectedType, setSelectedType] = useState<string>('ALL');

  const filtered = selectedType === 'ALL'
    ? OPPORTUNITIES_DATA
    : OPPORTUNITIES_DATA.filter(o => o.type === selectedType);

  return (
    <div className="space-y-6 select-none max-w-5xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
            CAMPUS OPPORTUNITIES
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-600 mt-0.5">
            Verified internships, fellowships, national hackathons, and research grants for students.
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b-2 border-black pb-2 overflow-x-auto">
        {['ALL', 'INTERNSHIP', 'FELLOWSHIP', 'HACKATHON', 'RESEARCH'].map(type => (
          <button
            key={type}
            onClick={() => setSelectedType(type)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
              selectedType === type
                ? 'bg-[#FFC83D] text-black border-black shadow-retro-sm -translate-y-0.5'
                : 'bg-white text-gray-600 border-gray-200 hover:border-black'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {/* Opportunities List */}
      <div className="space-y-4">
        {filtered.map(opp => (
          <div
            key={opp.id}
            className="p-6 bg-white border-2 border-black rounded-3xl shadow-retro hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-retro-lg transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
          >
            <div className="space-y-3 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant={opp.type === 'HACKATHON' ? 'blue' : opp.type === 'FELLOWSHIP' ? 'purple' : 'green'}>
                  {opp.type}
                </Badge>
                {opp.isVerified && <Badge variant="verified" size="sm" />}
              </div>

              <h3 className="text-xl font-black text-black leading-snug">
                {opp.title}
              </h3>

              <p className="text-xs font-medium text-gray-600 leading-relaxed max-w-2xl">
                {opp.description}
              </p>

              <div className="flex flex-wrap items-center gap-4 text-xs font-bold text-gray-700 pt-1">
                <div className="flex items-center gap-1.5 text-black">
                  <Building2 className="w-4 h-4 text-[#4F78FF]" />
                  <span>{opp.organization}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#22C55E]">
                  <Trophy className="w-4 h-4" />
                  <span>{opp.stipendOrPrize}</span>
                </div>
                <div className="flex items-center gap-1.5 text-gray-500">
                  <Calendar className="w-4 h-4" />
                  <span>Deadline: {opp.deadline}</span>
                </div>
              </div>
            </div>

            <div className="flex-shrink-0">
              <a href={opp.link} target="_blank" rel="noreferrer">
                <Button variant="primary" size="md" rightIcon={<ExternalLink className="w-4 h-4" />}>
                  APPLY NOW
                </Button>
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
