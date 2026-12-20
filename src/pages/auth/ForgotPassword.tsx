import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { authService } from '../../services/authService';
import { useToast } from '../../context/ToastContext';
import { Mail, ArrowLeft, Send, CheckCircle2 } from 'lucide-react';

export const ForgotPassword: React.FC = () => {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    try {
      setIsLoading(true);
      await authService.resetPassword(email);
      setSent(true);
      toast.success('Password reset email sent! Check your inbox.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to send password reset email.');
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
          RESET PASSWORD
        </h2>
        <p className="mt-1 text-sm font-semibold text-gray-600">
          Enter your registered email and we&apos;ll send you instructions.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 sm:px-10 border-3 border-black rounded-3xl shadow-retro-lg">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-[#EDFCF2] border-2 border-black flex items-center justify-center mx-auto text-[#22C55E]">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h4 className="text-lg font-black text-black">EMAIL DISPATCHED</h4>
              <p className="text-xs font-semibold text-gray-600 leading-relaxed">
                If an account exists with <span className="font-bold text-black">{email}</span>, you will receive password reset instructions shortly.
              </p>
              <div className="pt-2">
                <Link to="/reset-password">
                  <Button variant="primary" size="md" className="w-full">
                    ENTER NEW PASSWORD
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form className="space-y-5" onSubmit={handleSubmit}>
              <Input
                label="Registered Email"
                type="email"
                placeholder="you@college.edu"
                value={email}
                onChange={e => setEmail(e.target.value)}
                leftIcon={<Mail className="w-4 h-4" />}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                isLoading={isLoading}
                rightIcon={<Send className="w-4 h-4" />}
              >
                SEND RESET LINK
              </Button>
            </form>
          )}

          <div className="mt-6 pt-4 text-center border-t border-gray-100">
            <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-black hover:text-[#4F78FF]">
              <ArrowLeft className="w-4 h-4" /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
