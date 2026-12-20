import { College, EventReport, PlatformAnnouncement, Profile } from '../types';
import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';
import { genId, loadOfflineDB, saveOfflineDB } from '../lib/offlineStore';

export interface AdminStats {
  totalUsers: number;
  verifiedStudents: number;
  totalColleges: number;
  verifiedColleges: number;
  totalEvents: number;
  upcomingEvents: number;
  totalRegistrations: number;
  pendingReports: number;
}

export const adminService = {
  /**
   * Calculate live platform statistics directly from Supabase
   */
  async getAdminStats(): Promise<AdminStats> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const today = new Date().toISOString().split('T')[0];
      return {
        totalUsers: db.profiles.length,
        verifiedStudents: db.profiles.filter(p => p.is_verified || p.verification_status === 'verified' || p.verification_status === 'approved').length,
        totalColleges: db.colleges.length,
        verifiedColleges: db.colleges.filter(c => c.is_verified).length,
        totalEvents: db.events.length,
        upcomingEvents: db.events.filter(e => e.event_date >= today && e.status === 'published').length,
        totalRegistrations: db.registrations.filter(r => r.status === 'registered').length,
        pendingReports: db.reports.filter(r => r.status === 'pending').length,
      };
    }

    try {
      const today = new Date().toISOString().split('T')[0];

      const [
        usersRes,
        verifiedUsersRes,
        collegesRes,
        verifiedCollegesRes,
        eventsRes,
        upcomingEventsRes,
        regRes,
        reportsRes,
      ] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }).or('verification_status.eq.verified,verification_status.eq.approved,is_verified.eq.true'),
        supabase.from('colleges').select('*', { count: 'exact', head: true }),
        supabase.from('colleges').select('*', { count: 'exact', head: true }).eq('is_verified', true),
        supabase.from('events').select('*', { count: 'exact', head: true }),
        supabase.from('events').select('*', { count: 'exact', head: true }).gte('event_date', today).eq('status', 'published'),
        supabase.from('event_registrations').select('*', { count: 'exact', head: true }).eq('status', 'registered'),
        supabase.from('event_reports').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      ]);

      return {
        totalUsers: usersRes.count || 0,
        verifiedStudents: verifiedUsersRes.count || 0,
        totalColleges: collegesRes.count || 0,
        verifiedColleges: verifiedCollegesRes.count || 0,
        totalEvents: eventsRes.count || 0,
        upcomingEvents: upcomingEventsRes.count || 0,
        totalRegistrations: regRes.count || 0,
        pendingReports: reportsRes.count || 0,
      };
    } catch (err) {
      console.error('Error fetching admin stats:', err);
      return {
        totalUsers: 0,
        verifiedStudents: 0,
        totalColleges: 0,
        verifiedColleges: 0,
        totalEvents: 0,
        upcomingEvents: 0,
        totalRegistrations: 0,
        pendingReports: 0,
      };
    }
  },

  /**
   * Fetch all registered profiles
   */
  async getAllUsers(): Promise<Profile[]> {
    if (!isSupabaseConfigured) {
      return loadOfflineDB().profiles;
    }

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as Profile[];
    } catch (err) {
      console.error('Error fetching users for admin:', err);
      return [];
    }
  },

  /**
   * Verify or reject student profile
   */
  async verifyStudent(
    userId: string,
    status: 'verified' | 'approved' | 'rejected' | 'resubmission_required',
    rejectionReason?: string,
    reviewerId?: string
  ): Promise<void> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const target = db.profiles.find(p => p.id === userId);
      if (!target) return;
      const isVerified = status === 'verified' || status === 'approved';
      const normalizedStatus = status === 'approved' ? 'verified' : status;
      target.verification_status = normalizedStatus;
      target.is_verified = isVerified;
      target.rejection_reason = isVerified ? undefined : rejectionReason;
      target.updated_at = new Date().toISOString();
      saveOfflineDB(db);
      broadcastRealtimeEvent('profile_updated', target);
      return;
    }

    const isVerified = status === 'verified' || status === 'approved';
    const normalizedStatus = status === 'approved' ? 'verified' : status;

    const updatePayload: any = {
      verification_status: normalizedStatus,
      is_verified: isVerified,
      rejection_reason: isVerified ? null : (rejectionReason || null),
      updated_at: new Date().toISOString(),
    };

    let updated: any = null;
    const { data: updatedData, error } = await supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .select()
      .single();

    if (!error && updatedData) {
      updated = updatedData;
    } else if (error && (error.message?.includes('rejection_reason') || error.message?.includes('schema cache'))) {
      const fallbackPayload = {
        verification_status: normalizedStatus,
        is_verified: isVerified,
        updated_at: new Date().toISOString(),
      };
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('profiles')
        .update(fallbackPayload)
        .eq('id', userId)
        .select()
        .single();
      if (fallbackError) throw fallbackError;
      updated = fallbackData;
    } else if (error) {
      throw error;
    }

    // Also update student_verifications record
    try {
      await supabase
        .from('student_verifications')
        .update({
          status: normalizedStatus,
          reviewed_at: new Date().toISOString(),
          reviewed_by: reviewerId || null,
          rejection_reason: isVerified ? null : (rejectionReason || null),
          updated_at: new Date().toISOString(),
        })
        .eq('user_id', userId);
    } catch (verifErr) {
      console.warn('Could not update student_verifications record:', verifErr);
    }

    // Send notification to the student
    let notifTitle = 'Student Verification Status 🎓';
    let notifMsg = 'Your student verification has been updated by an administrator.';

    if (isVerified) {
      notifTitle = '🎉 Student Verification Approved!';
      notifMsg = 'Your student identity has been verified! You now have full access to publish live campus events and join peer networks.';
    } else if (status === 'rejected') {
      notifTitle = 'Student Verification Rejected ❌';
      notifMsg = rejectionReason
        ? `Your college verification was rejected: "${rejectionReason}". Please review and resubmit with valid college credentials.`
        : 'Your college verification was rejected. Please resubmit with a clear, valid college ID card.';
    } else if (status === 'resubmission_required') {
      notifTitle = 'Verification Resubmission Required ⚠️';
      notifMsg = rejectionReason
        ? `Verification update: "${rejectionReason}". Please upload a clearer photo of your college ID card.`
        : 'Your college ID document was blurry or incomplete. Please upload a clear photo of your student ID card.';
    }

    try {
      await supabase.from('notifications').insert({
        user_id: userId,
        type: 'system',
        title: notifTitle,
        message: notifMsg,
      });
    } catch (notifErr) {
      console.warn('Could not insert verification notification:', notifErr);
    }

    broadcastRealtimeEvent('profile_updated', updated);
  },

  /**
   * Fetch all colleges
   */
  async getAllColleges(): Promise<College[]> {
    if (!isSupabaseConfigured) {
      return loadOfflineDB().colleges;
    }

    try {
      const { data, error } = await supabase
        .from('colleges')
        .select('*')
        .order('name', { ascending: true });

      if (error) throw error;
      return (data || []) as College[];
    } catch (err) {
      console.error('Error fetching colleges for admin:', err);
      return [];
    }
  },

  /**
   * Toggle college verification
   */
  async toggleCollegeVerification(collegeId: string, isVerified: boolean): Promise<void> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const col = db.colleges.find(c => c.id === collegeId);
      if (col) {
        col.is_verified = isVerified;
        saveOfflineDB(db);
      }
      return;
    }

    const { error } = await supabase
      .from('colleges')
      .update({ is_verified: isVerified, updated_at: new Date().toISOString() })
      .eq('id', collegeId);

    if (error) throw error;
  },

  /**
   * Fetch all moderation reports
   */
  async getAllReports(): Promise<EventReport[]> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      return db.reports.map(r => ({
        ...r,
        reporter: db.profiles.find(p => p.id === r.reporter_id),
        event: db.events.find(e => e.id === r.event_id),
      }));
    }

    try {
      const { data, error } = await supabase
        .from('event_reports')
        .select('*, reporter:profiles(*), event:events(*)')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as EventReport[];
    } catch (err) {
      console.error('Error fetching reports for admin:', err);
      return [];
    }
  },

  /**
   * Resolve moderation report
   */
  async resolveReport(reportId: string, action: 'resolved' | 'dismissed', cancelReportedEvent: boolean = false): Promise<void> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const rep = db.reports.find(r => r.id === reportId);
      if (rep) {
        rep.status = action;
        if (cancelReportedEvent) {
          const evt = db.events.find(e => e.id === rep.event_id);
          if (evt) {
            evt.status = 'cancelled';
            broadcastRealtimeEvent('event_cancelled', { id: evt.id });
          }
        }
        saveOfflineDB(db);
      }
      return;
    }

    const { data: rep, error } = await supabase
      .from('event_reports')
      .update({ status: action })
      .eq('id', reportId)
      .select()
      .single();

    if (error) throw error;

    if (cancelReportedEvent && rep?.event_id) {
      await supabase
        .from('events')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('id', rep.event_id);

      broadcastRealtimeEvent('event_cancelled', { id: rep.event_id });
    }
  },

  /**
   * Broadcast platform announcement
   */
  async broadcastAnnouncement(title: string, message: string, authorId: string): Promise<PlatformAnnouncement> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const ann: PlatformAnnouncement = {
        id: genId('ann'),
        title,
        message,
        author_id: authorId,
        created_at: new Date().toISOString(),
      };
      db.announcements.unshift(ann);
      saveOfflineDB(db);
      broadcastRealtimeEvent('announcement_broadcast', ann);
      return ann;
    }

    const { data, error } = await supabase
      .from('platform_announcements')
      .insert({
        title,
        message,
        author_id: authorId,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    broadcastRealtimeEvent('announcement_broadcast', data);
    return data as PlatformAnnouncement;
  },
};
