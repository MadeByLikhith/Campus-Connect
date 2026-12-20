import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Notification } from '../types';
import { notificationService } from '../services/notificationService';
import { useAuth } from './AuthContext';
import { supabase, isSupabaseConfigured, realtimeBus } from '../lib/supabase';
import { useToast } from './ToastContext';

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const toast = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!user) {
      setNotifications([]);
      return;
    }
    try {
      setLoading(true);
      const data = await notificationService.getNotifications(user.id);
      setNotifications(data);
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchNotifications();

    const handleRealtime = (event: MessageEvent) => {
      const data = event.data;
      if (data?.topic === 'notification_created') {
        const notif: Notification = data.payload;
        if (user && notif.user_id === user.id) {
          setNotifications(prev => [notif, ...prev.filter(n => n.id !== notif.id)]);
          toast.info(`${notif.title}: ${notif.message}`);
        }
      }
    };

    if ('addEventListener' in realtimeBus) {
      realtimeBus.addEventListener('message', handleRealtime as EventListener);
    }

    // Supabase Realtime subscription
    let channel: any = null;
    if (isSupabaseConfigured && user?.id) {
      channel = supabase
        .channel(`user-notifications-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${user.id}`,
          },
          (payload) => {
            const newNotif = payload.new as Notification;
            setNotifications(prev => [newNotif, ...prev.filter(n => n.id !== newNotif.id)]);
            toast.info(`${newNotif.title}: ${newNotif.message}`);
          }
        )
        .subscribe();
    }

    return () => {
      if ('removeEventListener' in realtimeBus) {
        realtimeBus.removeEventListener('message', handleRealtime as EventListener);
      }
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, [fetchNotifications, user?.id]);

  const markAsRead = async (id: string) => {
    await notificationService.markAsRead(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const markAllAsRead = async () => {
    if (!user) return;
    await notificationService.markAllAsRead(user.id);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const contextValue = React.useMemo(() => ({
    notifications,
    unreadCount,
    loading,
    markAsRead,
    markAllAsRead,
    refreshNotifications: fetchNotifications,
  }), [notifications, unreadCount, loading, fetchNotifications]);

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
};

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
