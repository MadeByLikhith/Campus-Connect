import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminService, AdminStats } from '../../services/adminService';
import { College, EventReport, Profile, VerificationStatus } from '../../types';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { Modal } from '../../components/ui/Modal';
import { Avatar } from '../../components/ui/Avatar';
import { formatRelativeTime } from '../../lib/utils';
import {
  Shield,
  Users,
  Building2,
  Calendar,
  AlertTriangle,
  Send,
  CheckCircle2,
  XCircle,
  FileCheck,
  Megaphone,
  Eye,
  RotateCcw,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const toast = useToast();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<Profile[]>([]);
  const [colleges, setColleges] = useState<College[]>([]);
  const [reports, setReports] = useState<EventReport[]>([]);
  const [activeTab, setActiveTab] = useState<'metrics' | 'students' | 'colleges' | 'reports' | 'announcements'>('metrics');
  const [selectedIdDoc, setSelectedIdDoc] = useState<{ name: string; url: string } | null>(null);

  // Rejection reason modal state
  const [rejectModalStudent, setRejectModalStudent] = useState<{
    id: string;
    name: string;
    action: 'rejected' | 'resubmission_required';
  } | null>(null);
  const [rejectionReasonInput, setRejectionReasonInput] = useState('');
  const [isSubmittingRejection, setIsSubmittingRejection] = useState(false);

  // Announcement form
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementMessage, setAnnouncementMessage] = useState('');
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  const loadAdminData = useCallback(async () => {
    try {
      const s = await adminService.getAdminStats();
      const u = await adminService.getAllUsers();
      const c = await adminService.getAllColleges();
      const r = await adminService.getAllReports();

      setStats(s);
      setUsers(u);
      setColleges(c);
      setReports(r);
    } catch {
      toast.error('Failed to load admin data.');
    }
  }, [toast]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleViewIdDoc = async (student: Profile) => {
    if (!student.college_id_card_url) return;
    let url = student.college_id_card_url;
    if (isSupabaseConfigured && !url.startsWith('http') && !url.startsWith('data:')) {
      try {
        const { data: signed } = await supabase.storage
          .from('college-id-verification')
          .createSignedUrl(url, 3600);
        if (signed?.signedUrl) {
          url = signed.signedUrl;
        }
      } catch (err) {
        console.warn('Could not generate signed URL for admin document view:', err);
      }
    }
    setSelectedIdDoc({ name: student.full_name, url });
  };

  const handleVerifyStudent = async (studentId: string, status: 'approved' | 'rejected' | 'resubmission_required', studentName?: string) => {
    if (status === 'rejected' || status === 'resubmission_required') {
      setRejectModalStudent({
        id: studentId,
        name: studentName || 'Student',
        action: status,
      });
      setRejectionReasonInput('');
      return;
    }

    try {
      await adminService.verifyStudent(studentId, 'approved', undefined, user?.id);
      toast.success('Student verified & approved! Verified badge issued.');
      loadAdminData();
    } catch {
      toast.error('Could not update student status.');
    }
  };

  const handleConfirmRejection = async () => {
    if (!rejectModalStudent) return;
    try {
      setIsSubmittingRejection(true);
      await adminService.verifyStudent(
        rejectModalStudent.id,
        rejectModalStudent.action,
        rejectionReasonInput.trim() || undefined,
        user?.id
      );

      if (rejectModalStudent.action === 'resubmission_required') {
        toast.info('Requested student to resubmit ID document.');
      } else {
        toast.error('Student verification rejected.');
      }

      setRejectModalStudent(null);
      loadAdminData();
    } catch {
      toast.error('Failed to process rejection.');
    } finally {
      setIsSubmittingRejection(false);
    }
  };

  const handleToggleCollege = async (collegeId: string, current: boolean) => {
    try {
      await adminService.toggleCollegeVerification(collegeId, !current);
      toast.success(!current ? 'Campus marked as Verified!' : 'Campus verification removed.');
      loadAdminData();
    } catch {
      toast.error('Could not update campus verification.');
    }
  };

  const handleResolveReport = async (reportId: string, action: 'resolved' | 'dismissed', cancelEvent: boolean = false) => {
    try {
      await adminService.resolveReport(reportId, action, cancelEvent);
      toast.success(cancelEvent ? 'Report resolved and event cancelled.' : 'Report dismissed.');
      loadAdminData();
    } catch {
      toast.error('Failed to resolve report.');
    }
  };

  const handleBroadcastAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !announcementTitle.trim() || !announcementMessage.trim()) return;

    try {
      setIsBroadcasting(true);
      await adminService.broadcastAnnouncement(announcementTitle.trim(), announcementMessage.trim(), user.id);
      toast.success('Platform announcement broadcast to all students!');
      setAnnouncementTitle('');
      setAnnouncementMessage('');
    } catch {
      toast.error('Failed to broadcast announcement.');
    } finally {
      setIsBroadcasting(false);
    }
  };

  return (
    <div className="space-y-6 select-none max-w-6xl mx-auto">
      {/* Admin Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-black uppercase tracking-wider mb-2">
            <Shield className="w-3.5 h-3.5" />
            <span>CAMPUS CONNECT ADMINISTRATION</span>
          </div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
            PLATFORM CONTROL CENTER
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-600 mt-0.5">
            Verify student identities, validate college campuses, moderate events, and broadcast announcements.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b-2 border-black pb-2 overflow-x-auto select-none">
        {[
          { id: 'metrics', label: 'METRICS & STATS' },
          { id: 'students', label: `STUDENT VERIFICATION (${users.filter(u => u.verification_status === 'pending').length})` },
          { id: 'colleges', label: `COLLEGES (${colleges.length})` },
          { id: 'reports', label: `REPORTS (${reports.filter(r => r.status === 'pending').length})` },
          { id: 'announcements', label: 'ANNOUNCEMENTS' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#FFC83D] text-black border-black shadow-retro-sm -translate-y-0.5'
                : 'bg-white text-gray-600 border-gray-200 hover:border-black'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. METRICS TAB */}
      {activeTab === 'metrics' && stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">TOTAL USERS</span>
            <p className="text-3xl font-black text-black mt-1">{stats.totalUsers}</p>
            <p className="text-xs font-bold text-gray-500 mt-1">{stats.verifiedStudents} verified students</p>
          </div>

          <div className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">COLLEGES</span>
            <p className="text-3xl font-black text-[#4F78FF] mt-1">{stats.totalColleges}</p>
            <p className="text-xs font-bold text-gray-500 mt-1">{stats.verifiedColleges} verified campuses</p>
          </div>

          <div className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">TOTAL EVENTS</span>
            <p className="text-3xl font-black text-[#22C55E] mt-1">{stats.totalEvents}</p>
            <p className="text-xs font-bold text-gray-500 mt-1">{stats.upcomingEvents} upcoming</p>
          </div>

          <div className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro">
            <span className="text-[11px] font-black uppercase tracking-wider text-gray-400">REGISTRATIONS</span>
            <p className="text-3xl font-black text-[#A855F7] mt-1">{stats.totalRegistrations}</p>
            <p className="text-xs font-bold text-gray-500 mt-1">Confirmed student RSVPs</p>
          </div>
        </div>
      )}

      {/* 2. STUDENT VERIFICATION TAB */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro divide-y-2 divide-gray-100">
            {users.map(u => (
              <div key={u.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <Avatar src={u.avatar_url} name={u.full_name} id={u.id} size="md" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-black text-black">{u.full_name}</h4>
                      {u.is_verified && <Badge variant="verified" size="sm" />}
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                        {u.role}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-gray-600">
                      {u.degree} • {u.college_name || 'Campus Student'}
                    </p>
                    {u.rejection_reason && (
                      <p className="text-[11px] font-bold text-[#DC2626] mt-0.5">
                        Rejection Note: "{u.rejection_reason}"
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {u.college_id_card_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleViewIdDoc(u)}
                      leftIcon={<Eye className="w-3.5 h-3.5 text-[#4F78FF]" />}
                    >
                      VIEW ID CARD
                    </Button>
                  )}

                  {u.verification_status !== 'verified' && u.verification_status !== 'approved' ? (
                    <>
                      <Button
                        variant="green"
                        size="sm"
                        onClick={() => handleVerifyStudent(u.id, 'approved', u.full_name)}
                        leftIcon={<CheckCircle2 className="w-4 h-4" />}
                      >
                        APPROVE
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleVerifyStudent(u.id, 'resubmission_required', u.full_name)}
                        leftIcon={<RotateCcw className="w-3.5 h-3.5 text-[#B45309]" />}
                        className="text-xs"
                      >
                        REQUEST RESUBMIT
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleVerifyStudent(u.id, 'rejected', u.full_name)}
                        leftIcon={<XCircle className="w-3.5 h-3.5" />}
                        className="text-xs"
                      >
                        REJECT
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleVerifyStudent(u.id, 'rejected', u.full_name)}
                      className="text-xs text-[#EF4444] hover:bg-[#FEE2E2]"
                    >
                      REVOKE
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ID Document Preview Modal */}
      <Modal
        isOpen={Boolean(selectedIdDoc)}
        onClose={() => setSelectedIdDoc(null)}
        title={`Student ID Document: ${selectedIdDoc?.name}`}
      >
        <div className="space-y-4">
          <div className="p-3 border-2 border-black rounded-2xl bg-gray-50 flex items-center justify-center min-h-64 overflow-hidden">
            {selectedIdDoc?.url?.endsWith('.pdf') ? (
              <iframe src={selectedIdDoc.url} className="w-full h-96 rounded-xl" title="Student ID PDF" />
            ) : (
              <img
                src={selectedIdDoc?.url}
                alt={`Student ID of ${selectedIdDoc?.name}`}
                className="max-h-96 w-auto object-contain rounded-xl border border-gray-300 shadow-sm"
              />
            )}
          </div>
          <p className="text-xs text-gray-500 font-semibold text-center">
            Private document uploaded for verification. Only authorized administrators have access.
          </p>
          <div className="flex justify-end pt-2">
            <Button variant="outline" size="md" onClick={() => setSelectedIdDoc(null)}>
              CLOSE
            </Button>
          </div>
        </div>
      </Modal>

      {/* Rejection / Resubmission Reason Modal */}
      <Modal
        isOpen={Boolean(rejectModalStudent)}
        onClose={() => setRejectModalStudent(null)}
        title={
          rejectModalStudent?.action === 'resubmission_required'
            ? `REQUEST ID RESUBMISSION: ${rejectModalStudent?.name}`
            : `REJECT VERIFICATION: ${rejectModalStudent?.name}`
        }
        description="Provide a clear reason for the student explaining what needs to be corrected in their college ID submission."
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="text-xs font-black uppercase text-gray-700 block">
              Quick Suggestions:
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                'College ID photo is blurry or unreadable',
                'College name does not match the uploaded card',
                'Student ID card is expired',
                'Name on profile does not match the ID card',
                'Document provided is not an official college ID',
              ].map((reason, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setRejectionReasonInput(reason)}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-black bg-gray-50 hover:bg-[#FFF7D6] transition-all text-left"
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          <Textarea
            label="Rejection / Resubmission Reason *"
            value={rejectionReasonInput}
            onChange={e => setRejectionReasonInput(e.target.value)}
            placeholder="Describe why this student ID could not be verified..."
            rows={3}
          />

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRejectModalStudent(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={rejectModalStudent?.action === 'resubmission_required' ? 'primary' : 'danger'}
              size="sm"
              isLoading={isSubmittingRejection}
              onClick={handleConfirmRejection}
            >
              {rejectModalStudent?.action === 'resubmission_required'
                ? 'SEND RESUBMISSION REQUEST'
                : 'CONFIRM REJECTION'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* 3. COLLEGES VERIFICATION TAB */}
      {activeTab === 'colleges' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {colleges.map(c => (
            <div key={c.id} className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <h4 className="text-base font-black text-black">{c.name}</h4>
                  {c.is_verified ? (
                    <Badge variant="verified" size="sm" />
                  ) : (
                    <Badge variant="gray" size="sm">UNVERIFIED</Badge>
                  )}
                </div>
                <p className="text-xs font-semibold text-gray-600">{c.location}, {c.city}</p>
              </div>

              <div className="pt-4 mt-4 border-t-2 border-gray-100 flex justify-end">
                <Button
                  variant={c.is_verified ? 'outline' : 'primary'}
                  size="sm"
                  onClick={() => handleToggleCollege(c.id, c.is_verified)}
                >
                  {c.is_verified ? 'Remove Verified Status' : 'Approve Campus Verification'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 4. REPORTS MODERATION TAB */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          {reports.length === 0 ? (
            <div className="p-8 bg-white border-2 border-black rounded-2xl text-center text-xs font-bold text-gray-500">
              No reported events. The campus platform is clean and compliant!
            </div>
          ) : (
            reports.map(r => (
              <div key={r.id} className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="red">{r.reason}</Badge>
                    <span className="text-xs text-gray-500">{formatRelativeTime(r.created_at)}</span>
                  </div>
                  <span className="text-xs font-bold uppercase text-gray-500">Status: {r.status}</span>
                </div>

                <p className="text-xs font-semibold text-gray-700">
                  <span className="font-bold text-black">Details:</span> {r.details || 'No additional details.'}
                </p>

                {r.event && (
                  <p className="text-xs font-bold text-[#4F78FF]">
                    Event: &ldquo;{r.event.title}&rdquo; (Organizer: {r.event.organizer_id})
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleResolveReport(r.id, 'dismissed')}
                  >
                    Dismiss Report
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => handleResolveReport(r.id, 'resolved', true)}
                  >
                    Cancel Violating Event
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 5. ANNOUNCEMENTS TAB */}
      {activeTab === 'announcements' && (
        <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-8 shadow-retro space-y-6">
          <div>
            <h3 className="text-lg font-black uppercase text-black flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#FFC83D]" />
              BROADCAST PLATFORM ANNOUNCEMENT
            </h3>
            <p className="text-xs font-semibold text-gray-600 mt-0.5">
              Send an urgent notification and alert to all active students across colleges in real time.
            </p>
          </div>

          <form onSubmit={handleBroadcastAnnouncement} className="space-y-4">
            <Input
              label="Announcement Title"
              placeholder="e.g. Scheduled Campus Connect Server Maintenance"
              value={announcementTitle}
              onChange={e => setAnnouncementTitle(e.target.value)}
              required
            />

            <Textarea
              label="Announcement Message"
              placeholder="Full details of the announcement..."
              value={announcementMessage}
              onChange={e => setAnnouncementMessage(e.target.value)}
              rows={4}
              required
            />

            <div className="flex justify-end">
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={isBroadcasting}
                rightIcon={<Send className="w-4 h-4" />}
              >
                BROADCAST TO ALL STUDENTS
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
