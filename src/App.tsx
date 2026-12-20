import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import { TEMP_DISABLE_SUPABASE } from './lib/supabase';

// Layouts
import { PublicLayout } from './components/layout/PublicLayout';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Pages
import { Landing } from './pages/Landing';
import { Login } from './pages/auth/Login';
import { Signup } from './pages/auth/Signup';
import { VerifyEmail } from './pages/auth/VerifyEmail';
import { ForgotPassword } from './pages/auth/ForgotPassword';
import { ResetPassword } from './pages/auth/ResetPassword';
import { AuthCallback } from './pages/auth/AuthCallback';
import { Onboarding } from './pages/Onboarding';

import { Dashboard } from './pages/Dashboard';
import { Events } from './pages/events/Events';
import { EventDetails } from './pages/events/EventDetails';
import { CreateEvent } from './pages/events/CreateEvent';
import { EditEvent } from './pages/events/EditEvent';

import { Discover } from './pages/discover/Discover';
import { Profile } from './pages/profile/Profile';
import { StudentProfile } from './pages/profile/StudentProfile';
import { Connections } from './pages/connections/Connections';
import { Messages } from './pages/messages/Messages';
import { Notifications } from './pages/notifications/Notifications';
import { Opportunities } from './pages/opportunities/Opportunities';
import { CollegeDetails } from './pages/colleges/CollegeDetails';
import { Settings } from './pages/settings/Settings';
import { AdminDashboard } from './pages/admin/AdminDashboard';

import { Privacy } from './pages/legal/Privacy';
import { Terms } from './pages/legal/Terms';
import { Guidelines } from './pages/legal/Guidelines';
import { NotFound } from './pages/NotFound';

export const App: React.FC = () => {
  return (
    <Router>
      <ToastProvider>
        <AuthProvider>
          <NotificationProvider>
            {TEMP_DISABLE_SUPABASE && (
              <div className="bg-[#FFC83D] border-b-2 border-black px-4 py-1.5 text-center text-xs font-black uppercase tracking-wide text-black">
                Offline Demo Mode — Supabase is temporarily disabled (changes are saved locally in your browser)
              </div>
            )}
            <Routes>
              {/* Public Marketing & Legal Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<Landing />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/guidelines" element={<Guidelines />} />
              </Route>

              {/* Authentication Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/auth/callback" element={<AuthCallback />} />
              <Route path="/complete-profile" element={<AuthCallback />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

              {/* Onboarding & Mandatory Profile Completion Route (Requires auth, allows incomplete onboarding) */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute allowIncompleteOnboarding>
                    <Onboarding />
                  </ProtectedRoute>
                }
              />

              {/* Protected Application Routes */}
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/events" element={<Events />} />
                <Route path="/events/:id" element={<EventDetails />} />
                <Route path="/events/create" element={<CreateEvent />} />
                <Route path="/events/:id/edit" element={<EditEvent />} />

                <Route path="/discover" element={<Discover />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/profile/:id" element={<StudentProfile />} />
                <Route path="/connections" element={<Connections />} />
                <Route path="/messages" element={<Messages />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/opportunities" element={<Opportunities />} />
                <Route path="/colleges/:id" element={<CollegeDetails />} />
                <Route path="/settings" element={<Settings />} />

                {/* Admin Only Route */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* 404 Catch-All */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </NotificationProvider>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
};

export default App;
