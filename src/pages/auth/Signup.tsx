import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Mail, Lock, User, GraduationCap, ArrowRight } from 'lucide-react';
import { authService } from '../../services/authService';
import { collegeService } from '../../services/collegeService';
import { College } from '../../types';

export const Signup: React.FC = () => {
  const navigate = useNavigate();
  const { signUp } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [colleges, setColleges] = useState<College[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    collegeService.getColleges().then(setColleges).catch(() => {});
  }, []);

  const validate = () => {
    const errs: Record<string, string> = {};

    if (!fullName.trim()) {
      errs.fullName = 'Full name is required.';
    }

    if (!email.trim()) {
      errs.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errs.email = 'Please enter a valid email address.';
    }

    if (!collegeName.trim()) {
      errs.collegeName = 'College / University is required.';
    }

    if (!password) {
      errs.password = 'Password is required.';
    } else if (password.length < 8) {
      errs.password = 'Password must contain at least 8 characters.';
    }

    if (!confirmPassword) {
      errs.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setIsLoading(true);
      const res = await signUp(email, password, fullName, collegeName);
      if (res.requiresVerification) {
        toast.success('Account created! Please check your email for the verification link.');
        navigate('/verify-email', { state: { email: res.email } });
      } else {
        toast.success('Account created successfully!');
        navigate('/onboarding');
      }
    } catch (err: any) {
      toast.error(err.message || 'Signup failed. Please try again.');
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
          <Badge variant="blue" size="sm">JOIN THE NETWORK</Badge>
        </div>
        <h2 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
          CREATE ACCOUNT
        </h2>
        <p className="mt-1 text-sm font-semibold text-gray-600">
          Connect with campus opportunities and thousands of peers.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 border-3 border-black rounded-3xl shadow-retro-lg">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label="Full Name *"
              type="text"
              placeholder="e.g. Rahul Kumar"
              value={fullName}
              onChange={e => {
                setFullName(e.target.value);
                if (errors.fullName) setErrors(prev => ({ ...prev, fullName: undefined! }));
              }}
              error={errors.fullName}
              leftIcon={<User className="w-4 h-4" />}
              required
            />

            <Input
              label="Email Address *"
              type="email"
              placeholder="you@college.edu"
              value={email}
              onChange={e => {
                setEmail(e.target.value);
                if (errors.email) setErrors(prev => ({ ...prev, email: undefined! }));
              }}
              error={errors.email}
              leftIcon={<Mail className="w-4 h-4" />}
              required
            />

            <div>
              <Input
                label="College / University *"
                type="text"
                list="college-options-signup"
                placeholder="e.g. Vignan's Institute of Information Tech"
                value={collegeName}
                onChange={e => {
                  setCollegeName(e.target.value);
                  if (errors.collegeName) setErrors(prev => ({ ...prev, collegeName: undefined! }));
                }}
                error={errors.collegeName}
                leftIcon={<GraduationCap className="w-4 h-4" />}
                required
              />
              <datalist id="college-options-signup">
                {colleges.map(c => (
                  <option key={c.id} value={c.name} />
                ))}
              </datalist>
            </div>

            <Input
              label="Password *"
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                if (errors.password) setErrors(prev => ({ ...prev, password: undefined! }));
              }}
              error={errors.password}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            <Input
              label="Confirm Password *"
              type="password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={e => {
                setConfirmPassword(e.target.value);
                if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: undefined! }));
              }}
              error={errors.confirmPassword}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                isLoading={isLoading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                CREATE ACCOUNT
              </Button>
            </div>
          </form>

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

          <div className="mt-6 pt-4 text-center border-t border-gray-100">
            <p className="text-xs font-semibold text-gray-600">
              Already have an account?{' '}
              <Link to="/login" className="font-black text-black underline decoration-2 decoration-[#FFC83D] hover:text-[#4F78FF]">
                LOG IN
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
