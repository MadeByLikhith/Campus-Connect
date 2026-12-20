import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft } from 'lucide-react';

export const Terms: React.FC = () => {
  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-8 select-none">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black hover:text-[#4F78FF]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </div>

      <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-10 shadow-retro-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#FFF7D6] border-2 border-black rounded-2xl">
            <FileText className="w-6 h-6 text-black" />
          </div>
          <div>
            <h1 className="text-3xl font-black uppercase text-black font-display">
              TERMS OF SERVICE
            </h1>
            <p className="text-xs font-bold text-gray-500">Effective: September 2026</p>
          </div>
        </div>

        <div className="space-y-4 text-sm font-medium text-gray-700 leading-relaxed">
          <h3 className="text-base font-black text-black uppercase pt-2">
            1. Acceptance of Terms
          </h3>
          <p>
            By creating an account or accessing the Campus Connect platform, you agree to comply with these Terms of Service, all applicable laws, and our Community Guidelines.
          </p>

          <h3 className="text-base font-black text-black uppercase pt-2">
            2. Authentic Representation
          </h3>
          <p>
            You agree to provide true and accurate information regarding your academic enrollment, college affiliation, and event postings. Misrepresentation or impersonation will lead to immediate account termination.
          </p>

          <h3 className="text-base font-black text-black uppercase pt-2">
            3. Event Organizer Responsibilities
          </h3>
          <p>
            Organizers publishing events warrant that all posted event dates, prizes, and venue details are genuine. Organizers must notify attendees promptly in case of schedule alterations or cancellations.
          </p>
        </div>
      </div>
    </div>
  );
};
