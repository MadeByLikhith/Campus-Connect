import React from 'react';
import { Link } from 'react-router-dom';
import { Github, Twitter, Linkedin, Instagram, ArrowUpRight, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-[#0A0A0A] text-white border-t-3 border-black pt-16 pb-12 select-none">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b-2 border-white/20">
          {/* Brand info */}
          <div className="md:col-span-2 space-y-4">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#4F78FF] border-2 border-white flex items-center justify-center">
                <span className="font-black text-white text-base">CC</span>
              </div>
              <span className="text-2xl font-black tracking-tight text-white font-display">
                CAMPUS<span className="text-[#4F78FF]">CONNECT</span>
              </span>
            </Link>
            <p className="text-sm font-semibold text-[#FFC83D] tracking-wide">
              &ldquo;ONE PLATFORM. EVERY CAMPUS. EVERY OPPORTUNITY.&rdquo;
            </p>
            <p className="text-xs text-gray-400 max-w-md leading-relaxed font-medium">
              Campus Connect solves the fragmented student opportunity problem by uniting hackathons, technical workshops, cultural fests, sports tourneys, and student networking in one real-time platform.
            </p>
            <div className="flex items-center gap-3 pt-2">
              <a
                href="https://github.com"
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-white/10 hover:bg-[#FFC83D] hover:text-black border border-white/20 transition-all"
                aria-label="GitHub"
              >
                <Github className="w-4 h-4" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-white/10 hover:bg-[#4F78FF] hover:text-white border border-white/20 transition-all"
                aria-label="Twitter"
              >
                <Twitter className="w-4 h-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-white/10 hover:bg-[#4F78FF] hover:text-white border border-white/20 transition-all"
                aria-label="LinkedIn"
              >
                <Linkedin className="w-4 h-4" />
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                className="p-2 rounded-lg bg-white/10 hover:bg-[#A855F7] hover:text-white border border-white/20 transition-all"
                aria-label="Instagram"
              >
                <Instagram className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Platform Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#FFC83D]">
              PLATFORM
            </h4>
            <ul className="space-y-2 text-xs font-bold text-gray-300">
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  Explore Events
                </Link>
              </li>
              <li>
                <Link to="/discover" className="hover:text-white transition-colors">
                  Discover Students
                </Link>
              </li>
              <li>
                <Link to="/opportunities" className="hover:text-white transition-colors">
                  Opportunities
                </Link>
              </li>
              <li>
                <Link to="/events/create" className="hover:text-white transition-colors">
                  Host an Event
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-white transition-colors">
                  Organizer Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Trust & Legal */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase tracking-wider text-[#FFC83D]">
              TRUST & SAFETY
            </h4>
            <ul className="space-y-2 text-xs font-bold text-gray-300">
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/guidelines" className="hover:text-white transition-colors">
                  Community Guidelines
                </Link>
              </li>
              <li>
                <a href="mailto:support@campusconnect.edu" className="hover:text-white transition-colors flex items-center gap-1">
                  Contact Support <ArrowUpRight className="w-3 h-3" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium text-gray-400">
          <p>© {new Date().getFullYear()} Campus Connect. All rights reserved.</p>
          <p className="flex items-center gap-1">
            Built for Students. Powered by Campuses.
          </p>
        </div>
      </div>
    </footer>
  );
};
