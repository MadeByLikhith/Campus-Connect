import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { authService } from '../../services/authService';

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [isLoading, setIsLoading] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errs.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!password) {
      errs.password = 'Please enter your password.';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setIsLoading(true);
      const session = await signIn(email, password);
      toast.success('Welcome back to Campus Connect!');

      // Route check
      if (!session.profile.onboarding_completed && session.profile.role !== 'admin') {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      if (err.message === 'EMAIL_NOT_VERIFIED') {
        toast.info('Please verify your email address to continue.');
        navigate('/verify-email', { state: { email } });
      } else {
        toast.error(err.message || 'Invalid email or password.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      setIsLoading(true);
      await authService.signInWithGoogle();
    } catch (err: any) {
      toast.error(err.message || 'Google authentication failed.');
      setIsLoading(false);
    }
  };

  const handleQuickDemo = async (role: 'admin' | 'student') => {
    try {
      setIsLoading(true);
      const demoEmail = role === 'admin' ? 'admin@campusconnect.com' : 'rahul.kumar@vignan.org';
      const demoPass =
        role === 'admin'
          ? import.meta.env.VITE_DEMO_ADMIN_PASSWORD || 'demo1234'
          : 'demo1234';
      const session = await signIn(demoEmail, demoPass);
      toast.success(`Logged in as ${role === 'admin' ? 'Platform Administrator' : 'Rahul Kumar (Student)'}!`);

      if (!session.profile.onboarding_completed && session.profile.role !== 'admin') {
        navigate('/onboarding', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      toast.error(err.message || 'Demo login failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4 selection:bg-[#FFC83D]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Logo */}
        <Link to="/" className="inline-flex items-center gap-2.5 mb-3 group">
          <div className="w-12 h-12 rounded-2xl bg-[#4F78FF] border-3 border-black flex items-center justify-center shadow-retro group-hover:rotate-6 transition-transform">
            <span className="font-black text-white text-xl">CC</span>
          </div>
        </Link>
        <div className="flex justify-center mb-2">
          <Badge variant="yellow" size="sm">STUDENT NETWORK</Badge>
        </div>
        <h2 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
          WELCOME BACK
        </h2>
        <p className="mt-1 text-sm font-semibold text-gray-600">
          Sign in to access events and your campus network.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 border-3 border-black rounded-3xl shadow-retro-lg">
          <form className="space-y-5" onSubmit={handleSubmit}>
            <Input
              label="Email Address"
              type="email"
              placeholder="you@college.edu"
              value={email}
              onChange={e => {
                setEmail(e.target.value);
                if (errors.email) setErrors(prev => ({ ...prev, email: undefined }));
              }}
              error={errors.email}
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-[#0A0A0A]">
                  Password <span className="text-[#EF4444]">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-bold text-[#4F78FF] hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
              <Input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors(prev => ({ ...prev, password: undefined }));
                }}
                error={errors.password}
                leftIcon={<Lock className="w-4 h-4" />}
                required
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              LOG IN
            </Button>
          </form>

          {/* Social Auth */}
          <div className="mt-5 relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t-2 border-gray-100" />
            </div>
            <div className="relative flex justify-center text-xs font-bold uppercase">
              <span className="bg-white px-3 text-gray-400">OR</span>
            </div>
          </div>

          <div className="mt-5">
            <Button
              type="button"
              variant="outline"
              size="md"
              className="w-full"
              onClick={handleGoogleAuth}
              disabled={isLoading}
            >
              CONTINUE WITH GOOGLE
            </Button>
          </div>

          {/* Quick Demo Logins - ONLY shown in local DEV mode */}
          {import.meta.env.DEV && (
            <div className="mt-6 pt-6 border-t-2 border-gray-100">
              <p className="text-[11px] font-black uppercase tracking-wider text-gray-500 text-center mb-3">
                DEV TEST ACCOUNTS (LOCAL ONLY)
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickDemo('student')}
                  disabled={isLoading}
                  className="text-xs"
                >
                  Student Demo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleQuickDemo('admin')}
                  disabled={isLoading}
                  className="text-xs border-purple-800"
                >
                  Admin Demo
                </Button>
              </div>
            </div>
          )}

          <div className="mt-6 pt-4 text-center border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-600">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="font-black text-black underline decoration-2 decoration-[#FFC83D] hover:text-[#4F78FF]">
                SIGN UP
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
