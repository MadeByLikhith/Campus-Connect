import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { Badge } from '../../components/ui/Badge';
import { Avatar } from '../../components/ui/Avatar';
import { authService } from '../../services/authService';
import {
  Bell,
  Shield,
  User,
  Lock,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  Mail,
  School,
  GraduationCap,
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { user, profile, deleteAccount } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'notifications' | 'privacy' | 'security' | 'account'>('notifications');

  // Preferences state
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem('campus_connect_user_prefs');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      eventRecommendations: true,
      connectionRequests: true,
      messages: true,
      eventReminders: true,
      platformAnnouncements: true,
    };
  });

  const [passwords, setPasswords] = useState({
    current: '',
    newPass: '',
    confirm: '',
  });
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  // Delete account modal state
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const togglePref = (key: keyof typeof prefs) => {
    setPrefs((prev: any) => {
      const updated = { ...prev, [key]: !prev[key] };
      localStorage.setItem('campus_connect_user_prefs', JSON.stringify(updated));
      toast.success('Notification preferences updated.');
      return updated;
    });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.newPass.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    if (passwords.newPass !== passwords.confirm) {
      toast.error('Passwords do not match.');
      return;
    }

    try {
      setIsUpdatingPassword(true);
      await authService.updatePassword(passwords.newPass);
      toast.success('Password updated successfully!');
      setPasswords({ current: '', newPass: '', confirm: '' });
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password.');
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
      toast.error('Please type DELETE to confirm account deletion.');
      return;
    }

    setIsDeleting(true);
    try {
      await deleteAccount();
      setIsDeleteModalOpen(false);
      toast.success('Your account and all associated data have been permanently deleted.');
      navigate('/');
    } catch (err: any) {
      console.error('Account deletion error:', err);
      toast.error(err.message || 'Failed to delete account. Please try again.');
      setIsDeleting(false);
    }
  };

  const isVerified = profile?.verification_status === 'verified' || profile?.is_verified;

  return (
    <div className="max-w-4xl mx-auto space-y-6 select-none">
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
          ACCOUNT SETTINGS
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-gray-600 mt-0.5">
          Manage your notification alerts, security preferences, and account controls.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b-2 border-black pb-2">
        <button
          onClick={() => setActiveTab('notifications')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
            activeTab === 'notifications'
              ? 'bg-[#FFC83D] text-black border-black shadow-retro-sm -translate-y-0.5'
              : 'bg-white text-gray-600 border-gray-200 hover:border-black'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>NOTIFICATIONS</span>
        </button>

        <button
          onClick={() => setActiveTab('privacy')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
            activeTab === 'privacy'
              ? 'bg-[#4F78FF] text-white border-black shadow-retro-sm -translate-y-0.5'
              : 'bg-white text-gray-600 border-gray-200 hover:border-black'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>PRIVACY</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
            activeTab === 'security'
              ? 'bg-[#A855F7] text-white border-black shadow-retro-sm -translate-y-0.5'
              : 'bg-white text-gray-600 border-gray-200 hover:border-black'
          }`}
        >
          <Lock className="w-4 h-4" />
          <span>SECURITY</span>
        </button>

        <button
          onClick={() => setActiveTab('account')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
            activeTab === 'account'
              ? 'bg-[#EF4444] text-white border-black shadow-retro-sm -translate-y-0.5'
              : 'bg-white text-gray-600 border-gray-200 hover:border-black'
          }`}
        >
          <User className="w-4 h-4" />
          <span>ACCOUNT & DANGER ZONE</span>
        </button>
      </div>

      {/* 1. NOTIFICATIONS TAB */}
      {activeTab === 'notifications' && (
        <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-6">
          <h3 className="text-lg font-black uppercase text-black">
            NOTIFICATION PREFERENCES
          </h3>

          <div className="space-y-4 divide-y divide-gray-100">
            {[
              {
                id: 'eventRecommendations',
                title: 'Event Recommendations',
                desc: 'Alert me when new events matching my skills and interests are published.',
              },
              {
                id: 'connectionRequests',
                title: 'Connection Requests',
                desc: 'Notify me when students from other campuses want to connect.',
              },
              {
                id: 'messages',
                title: 'Direct Messages',
                desc: 'Receive alerts when teammates or connected students send chat messages.',
              },
              {
                id: 'eventReminders',
                title: 'Event Reminders',
                desc: 'Remind me 24 hours before registered hackathons or workshops start.',
              },
              {
                id: 'platformAnnouncements',
                title: 'Platform Announcements',
                desc: 'Receive critical campus network announcements from system administrators.',
              },
            ].map(item => (
              <div key={item.id} className="pt-4 flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-black text-black">{item.title}</h4>
                  <p className="text-xs text-gray-500 font-medium">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => togglePref(item.id as any)}
                  className={`w-12 h-6 flex items-center rounded-full p-1 border-2 border-black transition-colors ${
                    (prefs as any)[item.id] ? 'bg-[#22C55E]' : 'bg-gray-200'
                  }`}
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full border border-black shadow-sm transform transition-transform ${
                      (prefs as any)[item.id] ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. PRIVACY TAB */}
      {activeTab === 'privacy' && (
        <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-6">
          <h3 className="text-lg font-black uppercase text-black">
            STUDENT PRIVACY CONTROLS
          </h3>

          <div className="p-4 rounded-2xl bg-[#EEF3FF] border-2 border-black">
            <h4 className="text-xs font-black uppercase tracking-wider text-black">
              COLLEGE ID PRIVACY GUARANTEE
            </h4>
            <p className="text-xs font-medium text-gray-700 leading-relaxed mt-1">
              Your uploaded College ID card is encrypted and stored in a private security bucket. It is never displayed on your public profile or shared with external parties.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-gray-50 border-2 border-black space-y-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-black">
              PUBLIC DIRECTORY VISIBILITY
            </h4>
            <p className="text-xs font-medium text-gray-600">
              Only your Name, College, Degree, Branch, Skills, and Interests are visible to peers on the directory. Your personal email and phone number remain completely private.
            </p>
          </div>
        </div>
      )}

      {/* 3. SECURITY TAB */}
      {activeTab === 'security' && (
        <div className="space-y-6">
          <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-6">
            <h3 className="text-lg font-black uppercase text-black">
              PASSWORD & AUTHENTICATION
            </h3>

            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
              <Input
                label="New Password"
                type="password"
                placeholder="Minimum 8 characters"
                value={passwords.newPass}
                onChange={e => setPasswords(prev => ({ ...prev, newPass: e.target.value }))}
                required
              />

              <Input
                label="Confirm New Password"
                type="password"
                placeholder="Re-type new password"
                value={passwords.confirm}
                onChange={e => setPasswords(prev => ({ ...prev, confirm: e.target.value }))}
                required
              />

              <Button type="submit" variant="primary" size="md" isLoading={isUpdatingPassword}>
                UPDATE PASSWORD
              </Button>
            </form>
          </div>

          {/* Quick link to Danger Zone from Security */}
          <div className="bg-[#FFF1F2] border-3 border-black rounded-3xl p-6 shadow-retro flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-red-100 rounded-xl border-2 border-black text-red-600 flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-black text-black uppercase">DANGER ZONE</h4>
                <p className="text-xs text-gray-600 font-medium">Permanently delete your account and all associated student data.</p>
              </div>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setDeleteConfirmText('');
                setIsDeleteModalOpen(true);
              }}
              className="flex items-center gap-2 whitespace-nowrap bg-[#EF4444] text-white border-2 border-black font-black uppercase hover:bg-[#DC2626]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>DELETE ACCOUNT</span>
            </Button>
          </div>
        </div>
      )}

      {/* 4. ACCOUNT & DANGER ZONE TAB */}
      {activeTab === 'account' && (
        <div className="space-y-6">
          {/* Account Overview Card */}
          <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-6">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <Avatar
                  src={profile?.avatar_url}
                  name={profile?.full_name || 'Student'}
                  id={profile?.id}
                  size="lg"
                />
                <div>
                  <h3 className="text-lg font-black uppercase text-black">
                    {profile?.full_name || 'Campus Student'}
                  </h3>
                  <p className="text-xs font-semibold text-gray-500 mt-0.5 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>{user?.email || profile?.email || 'No email attached'}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {isVerified ? (
                  <Badge variant="green">
                    <CheckCircle2 className="w-3 h-3 inline mr-1" />
                    VERIFIED
                  </Badge>
                ) : (
                  <Badge variant="yellow">
                    PENDING VERIFICATION
                  </Badge>
                )}
                <Badge variant={profile?.role === 'admin' ? 'purple' : 'blue'}>
                  {profile?.role?.toUpperCase() || 'STUDENT'}
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t-2 border-gray-100">
              <div className="p-3 bg-gray-50 rounded-xl border-2 border-black flex items-center gap-3">
                <School className="w-4 h-4 text-gray-600 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase text-gray-500">College</div>
                  <div className="text-xs font-bold text-black truncate">
                    {profile?.college_name || 'Not provided'}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border-2 border-black flex items-center gap-3">
                <GraduationCap className="w-4 h-4 text-gray-600 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase text-gray-500">Degree & Branch</div>
                  <div className="text-xs font-bold text-black truncate">
                    {profile?.degree || 'Degree N/A'} {profile?.branch ? `• ${profile.branch}` : ''}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* DANGER ZONE CARD */}
          <div className="bg-[#FFF1F2] border-3 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-5">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-100 border-2 border-black text-[#EF4444] shadow-retro-sm">
                <AlertTriangle className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="text-lg font-black uppercase text-[#EF4444] tracking-tight">
                  DANGER ZONE
                </h3>
                <p className="text-[11px] font-black uppercase tracking-wider text-red-700">
                  IRREVERSIBLE ACTION • PERMANENT ACCOUNT REMOVAL
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border-2 border-black space-y-3">
              <h4 className="text-sm font-black uppercase text-black">
                Delete Account & Purge Data
              </h4>
              <p className="text-xs font-medium text-gray-700 leading-relaxed">
                Permanently deletes your Campus Connect student account, profile, all event RSVPs, verified documents, uploaded certificates, campus network connections, and chat messages. Once deleted, this action <strong>cannot be undone</strong>.
              </p>

              <div className="pt-2">
                <Button
                  variant="danger"
                  size="md"
                  onClick={() => {
                    setDeleteConfirmText('');
                    setIsDeleteModalOpen(true);
                  }}
                  className="flex items-center gap-2 bg-[#EF4444] hover:bg-[#DC2626] text-white border-2 border-black font-black uppercase shadow-retro transition-transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>DELETE MY ACCOUNT</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE ACCOUNT CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      <Modal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          if (!isDeleting) {
            setIsDeleteModalOpen(false);
            setDeleteConfirmText('');
          }
        }}
        title="PERMANENTLY DELETE ACCOUNT?"
        maxWidth="md"
      >
        <div className="space-y-5">
          {/* Warning Banner */}
          <div className="p-4 rounded-2xl bg-red-50 border-2 border-red-500 flex gap-3 items-start">
            <div className="p-2 bg-red-100 rounded-xl border border-red-400 flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h4 className="text-sm font-black uppercase text-red-700 tracking-wide">
                Warning: Irreversible Action
              </h4>
              <p className="text-xs text-red-700 font-medium mt-1 leading-relaxed">
                Deleting your account will permanently wipe your records from the database. You will immediately be logged out and cannot recover this account.
              </p>
            </div>
          </div>

          {/* Deletion Summary */}
          <div className="p-4 rounded-2xl bg-gray-50 border-2 border-black space-y-2">
            <h5 className="text-xs font-black uppercase tracking-wider text-black">
              The following will be permanently erased:
            </h5>
            <ul className="text-xs font-medium text-gray-700 space-y-1.5 list-disc list-inside">
              <li>Your profile, avatar, skills, interests, and bio</li>
              <li>All registered event RSVPs and attendance check-ins</li>
              <li>Uploaded College ID cards & student verification requests</li>
              <li>Achievement certificates and portfolios</li>
              <li>Campus network connections and direct messages</li>
              <li>Any campus events organized or published by you</li>
            </ul>
          </div>

          {/* Confirmation Safety Typing Check */}
          <div className="space-y-2">
            <label className="block text-xs font-black uppercase tracking-wider text-black">
              To proceed, please type <span className="text-red-600 underline font-mono font-black">DELETE</span> below:
            </label>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={e => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              disabled={isDeleting}
              autoFocus
              className="w-full px-4 py-2.5 rounded-xl border-2 border-black bg-white font-mono text-sm uppercase placeholder:normal-case placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-red-500 shadow-retro-sm"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t-2 border-gray-100">
            <Button
              variant="outline"
              size="md"
              onClick={() => {
                setIsDeleteModalOpen(false);
                setDeleteConfirmText('');
              }}
              disabled={isDeleting}
            >
              CANCEL
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={deleteConfirmText.trim().toUpperCase() !== 'DELETE' || isDeleting}
              isLoading={isDeleting}
              onClick={handleDeleteAccount}
              className="flex items-center gap-2 bg-[#EF4444] text-white hover:bg-[#DC2626]"
            >
              <Trash2 className="w-4 h-4" />
              <span>PERMANENTLY DELETE ACCOUNT</span>
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
