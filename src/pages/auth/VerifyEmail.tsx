import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { authService } from '../../services/authService';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { MailCheck, RotateCcw, ArrowLeft, ShieldCheck, RefreshCw } from 'lucide-react';

export const VerifyEmail: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const { refreshProfile } = useAuth();

  const email =
    location.state?.email ||
    authService.getPendingVerificationEmail() ||
    'your email address';

  const [isResending, setIsResending] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Cooldown timer countdown
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleResend = async () => {
    if (resendCooldown > 0) return;
    try {
      setIsResending(true);
      await authService.resendVerification(email);
      toast.success('Verification link resent. Please check your inbox and spam folder.');
      setResendCooldown(60);
    } catch (err: any) {
      toast.error(err.message || 'Could not resend email. Please try again later.');
    } finally {
      setIsResending(false);
    }
  };

  // Check real Supabase authentication state - NEVER fakes verification
  const handleCheckStatus = async () => {
    if (!isSupabaseConfigured) return;
    try {
      setIsChecking(true);
      // Re-fetch user session from Supabase
      const { data: { user } } = await supabase.auth.getUser();

      if (user?.email_confirmed_at) {
        await refreshProfile();
        toast.success('Email confirmed! Complete your student onboarding.');
        navigate('/onboarding', { replace: true });
      } else {
        toast.info('Email not confirmed yet. Please check your inbox and click the verification link.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Could not verify status. Please click the link in your email.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4 selection:bg-[#FFC83D]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#EEF3FF] border-3 border-black flex items-center justify-center shadow-retro mx-auto mb-4">
          <MailCheck className="w-8 h-8 text-[#4F78FF]" />
        </div>
        <div className="flex justify-center mb-2">
          <Badge variant="blue" size="sm">EMAIL VERIFICATION</Badge>
        </div>
        <h2 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
          CHECK YOUR EMAIL
        </h2>
        <p className="mt-2 text-sm font-medium text-gray-700 max-w-sm mx-auto">
          We sent a verification link to <span className="font-bold text-black">{email}</span>. Click the link in your email to activate your account.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 border-3 border-black rounded-3xl shadow-retro-lg space-y-5">
          <div className="p-4 rounded-2xl bg-[#FFF7D6] border-2 border-black flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-black flex-shrink-0 mt-0.5" />
            <p className="text-xs font-semibold text-gray-800 leading-relaxed">
              Protected campus routes remain locked until email ownership is confirmed. Check your Spam or Promotions folder if the email does not arrive within a few minutes.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {/* Re-check real session status (never fakes verification) */}
            <Button
              type="button"
              variant="primary"
              size="lg"
              className="w-full"
              onClick={handleCheckStatus}
              isLoading={isChecking}
              leftIcon={<RefreshCw className={`w-4 h-4 ${isChecking ? 'animate-spin' : ''}`} />}
            >
              I HAVE VERIFIED (CHECK STATUS)
            </Button>

            {/* Resend Verification with cooldown */}
            <Button
              type="button"
              variant="outline"
              size="md"
              className="w-full"
              onClick={handleResend}
              isLoading={isResending}
              disabled={resendCooldown > 0 || isResending}
              leftIcon={<RotateCcw className="w-4 h-4" />}
            >
              {resendCooldown > 0 ? `RESEND IN ${resendCooldown}s` : 'RESEND VERIFICATION EMAIL'}
            </Button>

            {/* Back to Login */}
            <Link to="/login" className="block w-full">
              <Button
                type="button"
                variant="ghost"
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
};
