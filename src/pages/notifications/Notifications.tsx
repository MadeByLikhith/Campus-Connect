import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../context/NotificationContext';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { formatRelativeTime } from '../../lib/utils';
import {
  Bell,
  CheckCircle2,
  Calendar,
  Users,
  MessageSquare,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

export const Notifications: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications();
  const navigate = useNavigate();

  const handleNotificationClick = (notif: any) => {
    markAsRead(notif.id);
    if (notif.related_event_id) {
      navigate(`/events/${notif.related_event_id}`);
    } else if (notif.type.includes('connection')) {
      navigate('/connections');
    } else if (notif.type === 'message') {
      navigate('/messages');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
            NOTIFICATIONS
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-gray-600 mt-0.5">
            Real-time alerts for events matching your interests, RSVP confirmations, and connections.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={markAllAsRead}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
          >
            MARK ALL AS READ
          </Button>
        )}
      </div>

      {/* Notifications List */}
      <div className="bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl divide-y-2 divide-gray-100">
        {notifications.length === 0 ? (
          <div className="p-12">
            <EmptyState
              icon={Bell}
              title="You're All Caught Up"
              description="No new alerts right now. We will notify you when relevant events are posted or peers connect!"
            />
          </div>
        ) : (
          notifications.map(notif => {
            const isUnread = !notif.is_read;
            let icon = <Calendar className="w-5 h-5 text-[#4F78FF]" />;
            let badgeVariant: 'blue' | 'yellow' | 'purple' | 'green' | 'red' = 'blue';

            if (notif.type.includes('connection')) {
              icon = <Users className="w-5 h-5 text-[#A855F7]" />;
              badgeVariant = 'purple';
            } else if (notif.type === 'registration') {
              icon = <CheckCircle2 className="w-5 h-5 text-[#22C55E]" />;
              badgeVariant = 'green';
            } else if (notif.type === 'event_cancelled') {
              icon = <AlertCircle className="w-5 h-5 text-[#EF4444]" />;
              badgeVariant = 'red';
            }

            return (
              <div
                key={notif.id}
                onClick={() => handleNotificationClick(notif)}
                className={`p-5 flex items-start gap-4 cursor-pointer transition-all hover:bg-[#EEF3FF] ${
                  isUnread ? 'bg-[#EEF3FF]/40 border-l-4 border-[#4F78FF]' : 'bg-white'
                }`}
              >
                <div className="p-2.5 rounded-xl bg-white border-2 border-black flex-shrink-0 shadow-retro-sm">
                  {icon}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h4 className="text-sm font-black text-black leading-snug truncate">
                      {notif.title}
                    </h4>
                    <span className="text-[11px] font-bold text-gray-400 flex-shrink-0">
                      {formatRelativeTime(notif.created_at)}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-gray-700 leading-relaxed">
                    {notif.message}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
