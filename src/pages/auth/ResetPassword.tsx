import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { authService } from '../../services/authService';
import { useToast } from '../../context/ToastContext';
import { Lock, ArrowRight } from 'lucide-react';

export const ResetPassword: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    try {
      setIsLoading(true);
      await authService.updatePassword(password);
      toast.success('Password updated successfully! Please log in.');
      navigate('/login');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center py-12 sm:px-6 lg:px-8 px-4 selection:bg-[#FFC83D]">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-3">
          <div className="w-12 h-12 rounded-2xl bg-[#4F78FF] border-3 border-black flex items-center justify-center shadow-retro">
            <span className="font-black text-white text-xl">CC</span>
          </div>
        </Link>
        <h2 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
          SET NEW PASSWORD
        </h2>
        <p className="mt-1 text-sm font-semibold text-gray-600">
          Enter your new password below.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 border-3 border-black rounded-3xl shadow-retro-lg">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <Input
              label="New Password"
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={e => {
                setPassword(e.target.value);
                setError(null);
              }}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            <Input
              label="Confirm New Password"
              type="password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChange={e => {
                setConfirmPassword(e.target.value);
                setError(null);
              }}
              leftIcon={<Lock className="w-4 h-4" />}
              required
            />

            {error && <p className="text-xs font-bold text-[#EF4444]">{error}</p>}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
            >
              SAVE PASSWORD & LOGIN
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};
