import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Compass, Calendar, MessageSquare, User } from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const items = [
    { label: 'HOME', to: '/dashboard', icon: Home },
    { label: 'DISCOVER', to: '/discover', icon: Compass },
    { label: 'EVENTS', to: '/events', icon: Calendar },
    { label: 'MESSAGES', to: '/messages', icon: MessageSquare },
    { label: 'PROFILE', to: '/profile', icon: User },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t-3 border-black py-2 px-3 flex items-center justify-around shadow-retro">
      {items.map(item => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 py-1 px-2.5 rounded-xl transition-all ${
                isActive
                  ? 'bg-[#FFC83D] text-black border-2 border-black font-black shadow-retro-sm -translate-y-1'
                  : 'text-gray-600 font-bold hover:text-black'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] tracking-wider uppercase">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
