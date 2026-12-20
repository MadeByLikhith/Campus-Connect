import { Connection } from '../types';
import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';
import { genId, loadOfflineDB, saveOfflineDB } from '../lib/offlineStore';

export const connectionService = {
  /**
   * Fetch all connections involving the user from Supabase
   */
  async getConnections(userId: string): Promise<Connection[]> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      return db.connections
        .filter(c => c.sender_id === userId || c.receiver_id === userId)
        .map(c => ({
          ...c,
          sender: db.profiles.find(p => p.id === c.sender_id),
          receiver: db.profiles.find(p => p.id === c.receiver_id),
        }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    try {
      const { data, error } = await supabase
        .from('connections')
        .select(`
          *,
          sender:profiles!connections_sender_id_fkey(*),
          receiver:profiles!connections_receiver_id_fkey(*)
        `)
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as Connection[];
    } catch (err) {
      console.error('Error fetching connections:', err);
      return [];
    }
  },

  /**
   * Send connection request
   */
  async sendConnectionRequest(senderId: string, receiverId: string): Promise<{ success: boolean; message: string }> {
    if (senderId === receiverId) throw new Error('You cannot connect with yourself.');
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const existing = db.connections.find(
        c =>
          (c.sender_id === senderId && c.receiver_id === receiverId) ||
          (c.sender_id === receiverId && c.receiver_id === senderId)
      );
      if (existing?.status === 'accepted') return { success: false, message: 'You are already connected.' };
      if (existing?.status === 'pending') return { success: false, message: 'Connection request is already pending.' };
      const now = new Date().toISOString();
      const newConn: Connection = {
        id: genId('conn'),
        sender_id: senderId,
        receiver_id: receiverId,
        status: 'pending',
        created_at: now,
        updated_at: now,
      };
      db.connections.unshift(newConn);
      saveOfflineDB(db);
      broadcastRealtimeEvent('connection_requested', newConn);
      return { success: true, message: 'Connection request sent successfully!' };
    }

    try {
      // Check existing connection
      const { data: existing } = await supabase
        .from('connections')
        .select('id, status, sender_id')
        .or(`and(sender_id.eq.${senderId},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${senderId})`)
        .maybeSingle();

      if (existing) {
        if (existing.status === 'accepted') {
          return { success: false, message: 'You are already connected.' };
        }
        if (existing.status === 'pending') {
          return { success: false, message: 'Connection request is already pending.' };
        }
      }

      const { data: newConn, error } = await supabase
        .from('connections')
        .insert({
          sender_id: senderId,
          receiver_id: receiverId,
          status: 'pending',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      // Send notification to receiver
      try {
        const { data: senderProfile } = await supabase
          .from('profiles')
          .select('full_name, college_name')
          .eq('id', senderId)
          .single();

        const senderName = senderProfile?.full_name || 'A student';
        const senderCollege = senderProfile?.college_name ? ` from ${senderProfile.college_name}` : '';

        await supabase.from('notifications').insert({
          user_id: receiverId,
          type: 'connection_request',
          title: 'New Connection Request 🤝',
          message: `${senderName}${senderCollege} sent you a connection request.`,
          related_user_id: senderId,
        });
      } catch (notifErr) {
        console.warn('Could not send notification:', notifErr);
      }

      broadcastRealtimeEvent('connection_requested', newConn);
      return { success: true, message: 'Connection request sent successfully!' };
    } catch (err: any) {
      console.error('Error sending connection request:', err);
      return { success: false, message: err.message || 'Failed to send connection request.' };
    }
  },

  /**
   * Accept connection request
   */
  async acceptConnection(connectionId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const conn = db.connections.find(c => c.id === connectionId);
      if (!conn) return false;
      conn.status = 'accepted';
      conn.updated_at = new Date().toISOString();
      saveOfflineDB(db);
      broadcastRealtimeEvent('connection_accepted', conn);
      return true;
    }

    try {
      const { data: conn, error } = await supabase
        .from('connections')
        .update({
          status: 'accepted',
          updated_at: new Date().toISOString(),
        })
        .eq('id', connectionId)
        .select()
        .single();

      if (error || !conn) throw error;

      // Notify the sender that request was accepted
      try {
        const { data: receiverProfile } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', conn.receiver_id)
          .single();

        await supabase.from('notifications').insert({
          user_id: conn.sender_id,
          type: 'connection_accepted',
          title: 'Connection Accepted! 🎉',
          message: `${receiverProfile?.full_name || 'A student'} accepted your connection request. Start a conversation!`,
          related_user_id: conn.receiver_id,
        });
      } catch (notifErr) {
        console.warn('Could not send acceptance notification:', notifErr);
      }

      broadcastRealtimeEvent('connection_accepted', conn);
      return true;
    } catch (err) {
      console.error('Error accepting connection:', err);
      return false;
    }
  },

  /**
   * Reject connection request
   */
  async rejectConnection(connectionId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const conn = db.connections.find(c => c.id === connectionId);
      if (!conn) return false;
      conn.status = 'rejected';
      conn.updated_at = new Date().toISOString();
      saveOfflineDB(db);
      return true;
    }

    try {
      const { error } = await supabase
        .from('connections')
        .update({
          status: 'rejected',
          updated_at: new Date().toISOString(),
        })
        .eq('id', connectionId);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Error rejecting connection:', err);
      return false;
    }
  },

  /**
   * Remove connection
   */
  async removeConnection(connectionId: string): Promise<boolean> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      db.connections = db.connections.filter(c => c.id !== connectionId);
      saveOfflineDB(db);
      return true;
    }

    try {
      const { error } = await supabase
        .from('connections')
        .delete()
        .eq('id', connectionId);

      if (error) throw error;
      return true;
    } catch (err) {
      console.error('Error removing connection:', err);
      return false;
    }
  },

  /**
   * Get connection status between two users
   */
  async getConnectionStatus(
    userAId: string,
    userBId: string
  ): Promise<{ status: 'none' | 'pending_sent' | 'pending_received' | 'connected'; connectionId?: string }> {
    if (!userAId || !userBId) return { status: 'none' };
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const conn = db.connections.find(
        c =>
          (c.sender_id === userAId && c.receiver_id === userBId) ||
          (c.sender_id === userBId && c.receiver_id === userAId)
      );
      if (!conn) return { status: 'none' };
      if (conn.status === 'accepted') return { status: 'connected', connectionId: conn.id };
      if (conn.status === 'pending') {
        return { status: conn.sender_id === userAId ? 'pending_sent' : 'pending_received', connectionId: conn.id };
      }
      return { status: 'none' };
    }

    try {
      const { data: conn } = await supabase
        .from('connections')
        .select('*')
        .or(`and(sender_id.eq.${userAId},receiver_id.eq.${userBId}),and(sender_id.eq.${userBId},receiver_id.eq.${userAId})`)
        .maybeSingle();

      if (!conn) return { status: 'none' };
      if (conn.status === 'accepted') return { status: 'connected', connectionId: conn.id };
      if (conn.status === 'pending') {
        if (conn.sender_id === userAId) return { status: 'pending_sent', connectionId: conn.id };
        return { status: 'pending_received', connectionId: conn.id };
      }
      return { status: 'none' };
    } catch (err) {
      console.error('Error checking connection status:', err);
      return { status: 'none' };
    }
  },
};
