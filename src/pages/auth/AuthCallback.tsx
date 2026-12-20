import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { authService } from '../../services/authService';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

export const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshProfile } = useAuth();
  const toast = useToast();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('Verifying your campus credentials...');

  useEffect(() => {
    let isMounted = true;

    async function handleAuthCallback() {
      // 1. Check for errors in URL parameters or hash
      const queryError = searchParams.get('error_description') || searchParams.get('error');
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const hashError = hashParams.get('error_description') || hashParams.get('error');

      if (queryError || hashError) {
        const errorDetail = queryError || hashError;
        setErrorMessage(decodeURIComponent(errorDetail || 'Authentication failed.'));
        return;
      }

      if (!isSupabaseConfigured) {
        setErrorMessage('Supabase is not configured.');
        return;
      }

      try {
        // 2. If PKCE code exists in search parameters, exchange it for session
        const code = searchParams.get('code');
        if (code) {
          setStatusMessage('Completing authentication...');
          const { error: exchangeErr } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeErr) {
            console.error('Error exchanging code for session:', exchangeErr);
            setErrorMessage(exchangeErr.message || 'Could not verify authentication code.');
            return;
          }
        }

        // 3. Obtain current Supabase session
        setStatusMessage('Establishing secure campus session...');
        const { data: { session }, error: sessionErr } = await supabase.auth.getSession();

        if (sessionErr) {
          throw sessionErr;
        }

        if (!session?.user) {
          // If no session found right away, wait briefly for Supabase auth listener to finish processing
          await new Promise(res => setTimeout(res, 800));
          const { data: retrySession } = await supabase.auth.getSession();
          if (!retrySession.session?.user) {
            setErrorMessage('No active session found. Please try logging in again.');
            return;
          }
        }

        const activeUser = session?.user || (await supabase.auth.getSession()).data.session?.user;
        if (!activeUser) {
          setErrorMessage('Failed to retrieve user session.');
          return;
        }

        // 4. Fetch or create user's profile
        setStatusMessage('Loading your student profile...');
        const profile = await authService.fetchOrCreateProfile(activeUser);
        await refreshProfile();

        if (!isMounted) return;

        // 5. Intelligent state-based redirection:
        const isEmailConfirmed = Boolean(activeUser.email_confirmed_at);
        const isAdmin = profile.role === 'admin';

        if (!isEmailConfirmed && !isAdmin) {
          toast.info('Please verify your email address to continue.');
          navigate('/verify-email', { state: { email: activeUser.email }, replace: true });
          return;
        }

        if (!profile.onboarding_completed && !isAdmin) {
          toast.success('Email confirmed! Please complete your student profile.');
          navigate('/onboarding', { replace: true });
          return;
        }

        // Fully verified & completed
        toast.success(`Welcome back, ${profile.full_name?.split(' ')[0] || 'Student'}!`);
        navigate('/dashboard', { replace: true });
      } catch (err: any) {
        console.error('AuthCallback error:', err);
        if (isMounted) {
          setErrorMessage(err.message || 'Authentication failed. Please try again.');
        }
      }
    }

    handleAuthCallback();

    return () => {
      isMounted = false;
    };
  }, [navigate, searchParams, refreshProfile, toast]);

  if (errorMessage) {
    return (
      <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4 selection:bg-[#FFC83D]">
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 sm:px-10 border-3 border-black rounded-3xl shadow-retro-lg text-center space-y-5">
            <div className="w-16 h-16 rounded-3xl bg-red-50 border-3 border-black flex items-center justify-center shadow-retro mx-auto text-red-600">
              <AlertCircle className="w-8 h-8" />
            </div>

            <div>
              <h2 className="text-xl font-black uppercase tracking-tight text-black">
                AUTHENTICATION ERROR
              </h2>
              <p className="mt-2 text-xs font-semibold text-gray-600 leading-relaxed">
                {errorMessage}
              </p>
            </div>

            <div className="pt-2">
              <Link to="/login" className="block w-full">
                <Button
                  variant="primary"
                  size="md"
                  className="w-full justify-center"
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                >
                  BACK TO LOGIN
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col items-center justify-center p-4 selection:bg-[#FFC83D]">
      <div className="bg-white border-3 border-black rounded-3xl p-8 sm:p-10 shadow-retro-lg max-w-sm w-full text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-[#4F78FF] border-3 border-black flex items-center justify-center shadow-retro mx-auto animate-bounce">
          <span className="font-black text-white text-2xl tracking-tight">CC</span>
        </div>

        <h3 className="text-lg font-black uppercase tracking-tight text-[#0A0A0A]">
          CAMPUS CONNECT
        </h3>

        <div className="flex items-center justify-center gap-2 text-xs font-black uppercase text-gray-700 tracking-wider">
          <Loader2 className="w-4 h-4 animate-spin text-[#4F78FF]" />
          <span>{statusMessage}</span>
        </div>

        <p className="text-[11px] font-semibold text-gray-500">
          Securing your cross-college network connection...
        </p>
      </div>
    </div>
  );
};
