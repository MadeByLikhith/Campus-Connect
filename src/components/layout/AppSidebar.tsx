import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import {
  Home,
  Compass,
  Calendar,
  Briefcase,
  Users,
  MessageSquare,
  Bell,
  User,
  Shield,
  PlusCircle,
} from 'lucide-react';

export const AppSidebar: React.FC = () => {
  const { profile } = useAuth();
  const { unreadCount } = useNotifications();

  const navItems = [
    { label: 'HOME', to: '/dashboard', icon: Home },
    { label: 'DISCOVER', to: '/discover', icon: Compass },
    { label: 'EVENTS', to: '/events', icon: Calendar },
    { label: 'OPPORTUNITIES', to: '/opportunities', icon: Briefcase },
    { label: 'CONNECTIONS', to: '/connections', icon: Users },
    { label: 'MESSAGES', to: '/messages', icon: MessageSquare },
    { label: 'NOTIFICATIONS', to: '/notifications', icon: Bell, badge: unreadCount },
    { label: 'PROFILE', to: '/profile', icon: User },
  ];

  if (profile?.role === 'admin') {
    navItems.push({ label: 'ADMIN', to: '/admin', icon: Shield });
  }

  return (
    <aside className="hidden lg:flex flex-col w-64 border-r-3 border-[#0A0A0A] bg-white h-[calc(100vh-4rem)] sticky top-16 select-none p-4 justify-between">
      <div className="space-y-1.5">
        <div className="px-3 py-2 mb-2">
          <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
            CAMPUS NAVIGATION
          </p>
        </div>

        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center justify-between px-3.5 py-2.5 rounded-xl font-black text-xs tracking-wider uppercase transition-all duration-150 ${
                  isActive
                    ? 'bg-[#FFC83D] text-[#0A0A0A] border-2 border-[#0A0A0A] shadow-retro-sm translate-x-0.5'
                    : 'text-gray-700 hover:text-black hover:bg-gray-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-3">
                    <Icon className={`w-4 h-4 ${isActive ? 'stroke-[2.5]' : ''}`} />
                    <span>{item.label}</span>
                  </div>
                  {Boolean(item.badge && item.badge > 0) && (
                    <span
                      className={`text-[10px] font-black px-1.5 py-0.2 rounded-full border border-black ${
                        isActive ? 'bg-black text-white' : 'bg-[#FFC83D] text-black'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Organizer Quick Card / Post Opportunity */}
      <div className="p-3.5 bg-[#EEF3FF] border-2 border-black rounded-xl shadow-retro-sm">
        <h5 className="text-xs font-black uppercase text-black mb-1">Hosting an event?</h5>
        <p className="text-[11px] text-gray-600 font-medium mb-3 leading-snug">
          Reach thousands of students across verified colleges today.
        </p>
        <NavLink
          to="/events/create"
          className="flex items-center justify-center gap-2 py-2 px-3 bg-white hover:bg-[#FFC83D] text-black font-black text-xs uppercase rounded-lg border-2 border-black shadow-retro-sm transition-all text-center"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          <span>Publish Event</span>
        </NavLink>
      </div>
    </aside>
  );
};
