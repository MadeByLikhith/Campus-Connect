import { Notification } from '../types';
import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';
import { genId, loadOfflineDB, saveOfflineDB } from '../lib/offlineStore';

export const notificationService = {
  /**
   * Fetch user notifications from Supabase
   */
  async getNotifications(userId: string): Promise<Notification[]> {
    if (!userId) return [];
    if (!isSupabaseConfigured) {
      return loadOfflineDB()
        .notifications.filter(n => n.user_id === userId)
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as Notification[];
    } catch (err) {
      console.error('Error fetching notifications:', err);
      return [];
    }
  },

  /**
   * Mark single notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      db.notifications = db.notifications.map(n => (n.id === notificationId ? { ...n, is_read: true } : n));
      saveOfflineDB(db);
      return;
    }

    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  },

  /**
   * Mark all notifications for user as read
   */
  async markAllAsRead(userId: string): Promise<void> {
    if (!userId) return;
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      db.notifications = db.notifications.map(n => (n.user_id === userId ? { ...n, is_read: true } : n));
      saveOfflineDB(db);
      return;
    }

    try {
      await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', userId);
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  },

  /**
   * Create new notification
   */
  async createNotification(notif: Omit<Notification, 'id' | 'is_read' | 'created_at'>): Promise<Notification> {
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const created: Notification = {
        ...notif,
        id: genId('notif'),
        is_read: false,
        created_at: new Date().toISOString(),
      };
      db.notifications.unshift(created);
      saveOfflineDB(db);
      broadcastRealtimeEvent('notification_created', created);
      return created;
    }

    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: notif.user_id,
        type: notif.type,
        title: notif.title,
        message: notif.message,
        related_event_id: notif.related_event_id || null,
        related_user_id: notif.related_user_id || null,
        is_read: false,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    broadcastRealtimeEvent('notification_created', data);
    return data as Notification;
  },
};
