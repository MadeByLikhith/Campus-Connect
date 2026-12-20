import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';
import { Avatar } from '../ui/Avatar';
import { Menu, X, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { session, user, profile, loading } = useAuth();
  const navigate = useNavigate();

  const navLinks = [
    { label: 'ABOUT', href: '/#why-us' },
    { label: 'EVENTS', href: '/events' },
    { label: 'OPPORTUNITIES', href: '/opportunities' },
    { label: 'HOW IT WORKS', href: '/#how-it-works' },
    { label: 'FAQ', href: '/#faq' },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href.startsWith('/#')) {
      const targetId = href.replace('/#', '');
      if (window.location.pathname === '/') {
        e.preventDefault();
        const element = document.getElementById(targetId) || (targetId === 'why-us' ? document.getElementById('about') : null);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
    setMobileMenuOpen(false);
  };

  return (
    <nav className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b-3 border-[#0A0A0A]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Left: Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-[#4F78FF] border-2 border-black flex items-center justify-center shadow-retro-sm group-hover:rotate-6 transition-transform">
              <span className="font-black text-white text-lg tracking-tighter">CC</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-[#0A0A0A] font-display flex items-center gap-1">
                CAMPUS<span className="text-[#4F78FF]">CONNECT</span>
              </span>
              <span className="text-[9px] font-black uppercase tracking-widest text-[#FFC83D] bg-black px-1.5 py-0.2 rounded-sm self-start">
                STUDENT NETWORK
              </span>
            </div>
          </Link>

          {/* Center: Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-7 lg:gap-8">
            {navLinks.map((link) => {
              const isAnchor = link.href.startsWith('/#');
              if (isAnchor) {
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="text-xs font-black tracking-wider uppercase text-[#0A0A0A] hover:text-[#4F78FF] transition-colors focus:outline-none focus:text-[#4F78FF]"
                  >
                    {link.label}
                  </a>
                );
              }
              return (
                <Link
                  key={link.label}
                  to={link.href}
                  className="text-xs font-black tracking-wider uppercase text-[#0A0A0A] hover:text-[#4F78FF] transition-colors focus:outline-none focus:text-[#4F78FF]"
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Right: Authentication / Action Controls */}
          <div className="hidden md:flex items-center gap-3">
            {loading ? (
              <div className="h-10 w-32 bg-gray-100 border-2 border-gray-200 rounded-xl animate-pulse" />
            ) : session ? (
              /* Authenticated View: GO TO DASHBOARD + PROFILE AVATAR */
              <div className="flex items-center gap-3">
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => navigate('/dashboard')}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  className="font-black uppercase tracking-wider"
                  aria-label="Go to Dashboard"
                >
                  GO TO DASHBOARD
                </Button>

                <Link
                  to="/profile"
                  className="flex items-center gap-2 p-1 rounded-xl border-2 border-black bg-white shadow-retro hover:shadow-retro-lg hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0 active:translate-y-0 transition-all group"
                  title="View Profile"
                  aria-label="View Profile"
                >
                  <Avatar
                    src={profile?.avatar_url}
                    name={profile?.full_name || user?.email?.split('@')[0] || 'Student'}
                    id={user?.id}
                    size="sm"
                  />
                  <span className="hidden lg:inline text-xs font-black uppercase text-black pr-1.5 max-w-[110px] truncate group-hover:text-[#4F78FF] transition-colors">
                    {profile?.full_name?.split(' ')[0] || 'PROFILE'}
                  </span>
                </Link>
              </div>
            ) : (
              /* Unauthenticated View: LOGIN + GET STARTED */
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center font-bold tracking-tight rounded-xl border-2 border-[#0A0A0A] bg-white text-[#0A0A0A] shadow-retro hover:bg-[#F9FAFB] hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-retro-lg active:translate-x-0 active:translate-y-0 active:shadow-retro-sm px-4 py-2 text-sm uppercase transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 select-none"
                  aria-label="Log in to Campus Connect"
                >
                  LOGIN
                </Link>

                <Link
                  to="/signup"
                  className="inline-flex items-center justify-center font-bold tracking-tight rounded-xl border-2 border-[#0A0A0A] bg-[#FFC83D] text-[#0A0A0A] shadow-retro hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-retro-lg active:translate-x-0 active:translate-y-0 active:shadow-retro-sm px-4 py-2 text-sm gap-2 uppercase transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2 select-none"
                  aria-label="Get started with Campus Connect"
                >
                  <span>GET STARTED</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl border-2 border-black bg-white shadow-retro-sm focus:outline-none focus:ring-2 focus:ring-black"
              aria-label={mobileMenuOpen ? 'Close Menu' : 'Open Menu'}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t-2 border-black bg-white px-4 pt-4 pb-6 space-y-4 animate-in slide-in-from-top-4">
          <div className="flex flex-col gap-2">
            {navLinks.map((link) => {
              const isAnchor = link.href.startsWith('/#');
              if (isAnchor) {
                return (
                  <a
                    key={link.label}
                    href={link.href}
                    onClick={(e) => handleNavClick(e, link.href)}
                    className="text-sm font-black tracking-wider uppercase text-black hover:text-[#4F78FF] py-2 border-b border-gray-100 transition-colors"
                  >
                    {link.label}
                  </a>
                );
              }
              return (
                <Link
                  key={link.label}
                  to={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-sm font-black tracking-wider uppercase text-black hover:text-[#4F78FF] py-2 border-b border-gray-100 transition-colors"
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="pt-2 flex flex-col gap-2.5">
            {loading ? (
              <div className="h-10 w-full bg-gray-100 rounded-xl animate-pulse" />
            ) : session ? (
              <>
                <Button
                  variant="primary"
                  size="md"
                  className="w-full justify-center font-black uppercase"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/dashboard');
                  }}
                >
                  GO TO DASHBOARD
                </Button>

                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-xl border-2 border-black bg-white shadow-retro-sm hover:shadow-retro transition-all"
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      src={profile?.avatar_url}
                      name={profile?.full_name || user?.email?.split('@')[0] || 'Student'}
                      id={user?.id}
                      size="sm"
                    />
                    <div>
                      <div className="text-xs font-black uppercase text-black">
                        {profile?.full_name || 'Student Profile'}
                      </div>
                      <div className="text-[10px] font-semibold text-gray-500">
                        {user?.email}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-black uppercase text-[#4F78FF]">VIEW →</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center font-bold tracking-tight rounded-xl border-2 border-[#0A0A0A] bg-white text-[#0A0A0A] shadow-retro hover:bg-[#F9FAFB] active:shadow-retro-sm px-4 py-2.5 text-sm uppercase transition-all duration-150 w-full"
                >
                  LOGIN
                </Link>

                <Link
                  to="/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center font-bold tracking-tight rounded-xl border-2 border-[#0A0A0A] bg-[#FFC83D] text-[#0A0A0A] shadow-retro hover:shadow-retro-lg active:shadow-retro-sm px-4 py-2.5 text-sm gap-2 uppercase transition-all duration-150 w-full"
                >
                  <span>GET STARTED</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
