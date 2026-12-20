import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { Avatar } from '../ui/Avatar';
import { Button } from '../ui/Button';
import { GlobalSearchModal } from '../common/GlobalSearchModal';
import { ConfirmModal } from '../ui/ConfirmModal';
import { formatRelativeTime } from '../../lib/utils';
import {
  Search,
  Bell,
  PlusCircle,
  LogOut,
  User,
  Settings,
  Shield,
  CheckCircle,
  ExternalLink,
} from 'lucide-react';

export const AppHeader: React.FC = () => {
  const { profile, signOut } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setLogoutModalOpen(false);
    await signOut();
    navigate('/');
  };

  return (
    <>
      <header className="sticky top-0 z-30 w-full bg-white border-b-2 border-black px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Mobile Logo & Quick Brand */}
        <div className="flex items-center gap-3">
          <Link to="/dashboard" className="flex items-center gap-2 group">
            <div className="w-9 h-9 rounded-xl bg-[#4F78FF] border-2 border-black flex items-center justify-center shadow-retro-sm">
              <span className="font-black text-white text-base">CC</span>
            </div>
            <span className="font-black text-lg tracking-tight text-[#0A0A0A] font-display hidden sm:inline-block">
              CAMPUS<span className="text-[#4F78FF]">CONNECT</span>
            </span>
          </Link>
        </div>

        {/* Center: Global Search Bar */}
        <div className="flex-1 max-w-md mx-2 sm:mx-6">
          <button
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center justify-between px-3.5 py-2 bg-gray-50 hover:bg-[#EEF3FF] border-2 border-black rounded-xl text-left text-xs sm:text-sm font-semibold text-gray-500 shadow-retro-sm transition-all"
          >
            <div className="flex items-center gap-2 truncate">
              <Search className="w-4 h-4 text-gray-700 flex-shrink-0" />
              <span className="truncate">Search events, students, colleges...</span>
            </div>
            <kbd className="hidden md:inline-block text-[10px] font-black uppercase bg-white px-2 py-0.5 border border-black rounded shadow-retro-sm text-black">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* Quick Create Event */}
          <Link to="/events/create" className="hidden sm:inline-flex">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusCircle className="w-4 h-4" />}
            >
              CREATE EVENT
            </Button>
          </Link>

          {/* Notification Bell Dropdown */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setNotifDropdownOpen(!notifDropdownOpen)}
              className="relative p-2.5 rounded-xl border-2 border-black bg-white hover:bg-gray-50 shadow-retro-sm active:translate-x-0 active:translate-y-0"
              aria-label="View notifications"
            >
              <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-[#FFC83D] text-black text-[10px] font-black w-5 h-5 rounded-full border-2 border-black flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Notification Dropdown Menu */}
            {notifDropdownOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border-3 border-black rounded-2xl shadow-retro-lg overflow-hidden z-50 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between p-3.5 border-b-2 border-black bg-[#FFF7D6]">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm uppercase tracking-wide">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-black text-white">
                        {unreadCount} NEW
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-xs font-black text-[#4F78FF] hover:underline"
                    >
                      MARK ALL AS READ
                    </button>
                  )}
                </div>

                {/* Notifications list */}
                <div className="max-h-80 overflow-y-auto divide-y-2 divide-gray-100">
                  {notifications.length === 0 ? (
                    <div className="p-8 text-center text-xs text-gray-500 font-semibold">
                      You are all caught up! No notifications yet.
                    </div>
                  ) : (
                    notifications.slice(0, 8).map(n => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markAsRead(n.id);
                          setNotifDropdownOpen(false);
                          if (n.related_event_id) navigate(`/events/${n.related_event_id}`);
                          else if (n.type.includes('connection')) navigate('/connections');
                          else if (n.type === 'message') navigate('/messages');
                        }}
                        className={`p-3.5 hover:bg-[#EEF3FF] cursor-pointer transition-colors ${
                          !n.is_read ? 'bg-[#EEF3FF]/40 font-bold' : 'bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="text-xs font-black text-black leading-snug">{n.title}</h5>
                          <span className="text-[10px] text-gray-500 flex-shrink-0">
                            {formatRelativeTime(n.created_at)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1 line-clamp-2 leading-relaxed">
                          {n.message}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-2.5 border-t-2 border-black bg-gray-50 text-center">
                  <Link
                    to="/notifications"
                    onClick={() => setNotifDropdownOpen(false)}
                    className="text-xs font-black text-black hover:text-[#4F78FF] uppercase tracking-wider"
                  >
                    View All Notifications →
                  </Link>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Avatar Dropdown */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
              className="flex items-center gap-2 p-1 rounded-xl hover:bg-gray-100 transition-colors"
              aria-label="User menu"
            >
              <Avatar
                src={profile?.avatar_url}
                name={profile?.full_name || 'Student'}
                id={profile?.id}
                size="sm"
              />
            </button>

            {/* Profile Dropdown Menu */}
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border-3 border-black rounded-2xl shadow-retro-lg overflow-hidden z-50 animate-in fade-in zoom-in-95">
                <div className="p-3.5 border-b-2 border-black bg-[#EEF3FF]">
                  <p className="text-sm font-black text-black truncate">{profile?.full_name}</p>
                  <p className="text-xs text-gray-600 truncate">{profile?.email}</p>
                  <span className="inline-block mt-1 text-[10px] font-black uppercase px-2 py-0.5 rounded bg-black text-white">
                    {profile?.role || 'STUDENT'}
                  </span>
                </div>

                <div className="p-1.5 space-y-0.5">
                  <Link
                    to="/profile"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-[#FFF7D6] rounded-lg transition-colors"
                  >
                    <User className="w-4 h-4" />
                    <span>My Profile</span>
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setProfileDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-gray-800 hover:bg-[#FFF7D6] rounded-lg transition-colors"
                  >
                    <Settings className="w-4 h-4" />
                    <span>Settings</span>
                  </Link>
                  {profile?.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Shield className="w-4 h-4" />
                      <span>Admin Dashboard</span>
                    </Link>
                  )}
                </div>

                <div className="p-1.5 border-t-2 border-gray-100">
                  <button
                    onClick={() => {
                      setProfileDropdownOpen(false);
                      setLogoutModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-[#EF4444] hover:bg-red-50 rounded-lg transition-colors text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Log Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Modal */}
      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleLogout}
        title="CONFIRM LOGOUT"
        message="Are you sure you want to log out of Campus Connect? You will need to sign back in to access events and your student network."
        confirmText="LOG OUT"
        variant="danger"
      />
    </>
  );
};
