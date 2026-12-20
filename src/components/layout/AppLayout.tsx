import React from 'react';
import { Outlet } from 'react-router-dom';
import { AppHeader } from './AppHeader';
import { AppSidebar } from './AppSidebar';
import { MobileBottomNav } from './MobileBottomNav';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col font-sans">
      <AppHeader />
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        <AppSidebar />
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12">
          <Outlet />
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
};
