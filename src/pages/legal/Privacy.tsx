import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowLeft, Lock } from 'lucide-react';

export const Privacy: React.FC = () => {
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
          <div className="p-3 bg-[#EEF3FF] border-2 border-black rounded-2xl">
            <Lock className="w-6 h-6 text-[#4F78FF]" />
          </div>
          <div>
            <h1 className="text-3xl font-black uppercase text-black font-display">
              PRIVACY POLICY
            </h1>
            <p className="text-xs font-bold text-gray-500">Last updated: September 2026</p>
          </div>
        </div>

        <div className="space-y-4 text-sm font-medium text-gray-700 leading-relaxed">
          <div className="p-4 bg-[#FFF7D6] border-2 border-black rounded-2xl">
            <h3 className="text-sm font-black text-black uppercase mb-1 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-black" />
              IMPORTANT PRIVACY COMMITMENT: COLLEGE ID CARDS
            </h3>
            <p className="text-xs text-gray-800 leading-relaxed">
              Your uploaded College ID card is used strictly for student identity validation by authorized campus moderators. It is never displayed on your public profile, never shared with third-party marketers, and never exposed via public APIs.
            </p>
          </div>

          <h3 className="text-base font-black text-black uppercase pt-2">
            1. Information We Collect
          </h3>
          <p>
            When registering on Campus Connect, we collect your full name, college email address, collegiate affiliation, branch, degree, and graduation year. You may optionally provide personal skills, project interests, and a profile photo.
          </p>

          <h3 className="text-base font-black text-black uppercase pt-2">
            2. Public vs. Private Student Information
          </h3>
          <p>
            Your public student profile only exhibits your Name, College, Course, Skills, and Interests so peers from other colleges can discover you for hackathons and projects. Your private email address, password hashes, and identity documents remain private.
          </p>

          <h3 className="text-base font-black text-black uppercase pt-2">
            3. Event Data & Registrations
          </h3>
          <p>
            When you register/RSVP for an event, your student profile information is made available to the specific event organizer solely for attendance coordination and communication.
          </p>
        </div>
      </div>
    </div>
  );
};
