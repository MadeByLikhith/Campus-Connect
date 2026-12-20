import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { connectionService } from '../../services/connectionService';
import { Connection } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/EmptyState';
import { supabase, isSupabaseConfigured, realtimeBus } from '../../lib/supabase';
import {
  Users,
  UserCheck,
  Clock,
  Inbox,
  MessageSquare,
  UserMinus,
  Check,
  X,
  ExternalLink,
} from 'lucide-react';

export const Connections: React.FC = () => {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<'my' | 'received' | 'sent'>('my');
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConnections = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const data = await connectionService.getConnections(user.id);
      setConnections(data);
    } catch {
      toast.error('Failed to load connections.');
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchConnections();

    const handleRealtime = (event: MessageEvent) => {
      const data = event.data;
      if (data?.topic === 'connection_requested' || data?.topic === 'connection_accepted' || data?.topic === 'connection_updated') {
        fetchConnections();
      }
    };

    if ('addEventListener' in realtimeBus) {
      realtimeBus.addEventListener('message', handleRealtime as EventListener);
    }

    let channel: any = null;
    if (isSupabaseConfigured && user) {
      channel = supabase
        .channel(`connections-feed-${user.id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'connections' }, () => {
          fetchConnections();
        })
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
  }, [fetchConnections, user]);

  const handleAccept = async (connId: string, senderName: string) => {
    try {
      await connectionService.acceptConnection(connId);
      toast.success(`You are now connected with ${senderName}!`);
      fetchConnections();
    } catch {
      toast.error('Failed to accept connection.');
    }
  };

  const handleReject = async (connId: string) => {
    try {
      await connectionService.rejectConnection(connId);
      toast.info('Connection request rejected.');
      fetchConnections();
    } catch {
      toast.error('Failed to reject connection.');
    }
  };

  const handleRemove = async (connId: string) => {
    try {
      await connectionService.removeConnection(connId);
      toast.info('Connection removed.');
      fetchConnections();
    } catch {
      toast.error('Failed to remove connection.');
    }
  };

  if (!user) return null;

  // Filter connections into tabs
  const myAccepted = connections.filter(c => c.status === 'accepted');
  const requestsReceived = connections.filter(c => c.receiver_id === user.id && c.status === 'pending');
  const requestsSent = connections.filter(c => c.sender_id === user.id && c.status === 'pending');

  return (
    <div className="space-y-6 select-none max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black uppercase tracking-tight text-[#0A0A0A] font-display">
          CAMPUS CONNECTIONS
        </h1>
        <p className="text-xs sm:text-sm font-semibold text-gray-600 mt-0.5">
          Manage your peer network across colleges, accept requests, and collaborate.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b-2 border-black pb-2 select-none overflow-x-auto">
        <button
          onClick={() => setActiveTab('my')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
            activeTab === 'my'
              ? 'bg-[#FFC83D] text-black border-black shadow-retro-sm -translate-y-0.5'
              : 'bg-white text-gray-600 border-gray-200 hover:border-black'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          <span>MY CONNECTIONS ({myAccepted.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('received')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
            activeTab === 'received'
              ? 'bg-[#4F78FF] text-white border-black shadow-retro-sm -translate-y-0.5'
              : 'bg-white text-gray-600 border-gray-200 hover:border-black'
          }`}
        >
          <Inbox className="w-4 h-4" />
          <span>REQUESTS RECEIVED ({requestsReceived.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('sent')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 transition-all ${
            activeTab === 'sent'
              ? 'bg-[#A855F7] text-white border-black shadow-retro-sm -translate-y-0.5'
              : 'bg-white text-gray-600 border-gray-200 hover:border-black'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>REQUESTS SENT ({requestsSent.length})</span>
        </button>
      </div>

      {/* Content Tab 1: MY CONNECTIONS */}
      {activeTab === 'my' && (
        <div className="space-y-4">
          {myAccepted.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No Connections Yet"
              description="Start building your campus network! Browse student profiles from other colleges and send connection requests."
              actionText="DISCOVER STUDENTS"
              onAction={() => navigate('/discover')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myAccepted.map(conn => {
                const partner = conn.sender_id === user.id ? conn.receiver : conn.sender;
                if (!partner) return null;

                return (
                  <div
                    key={conn.id}
                    className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro flex flex-col justify-between"
                  >
                    <div className="flex items-start gap-3.5 mb-4">
                      <Avatar
                        src={partner.avatar_url}
                        name={partner.full_name}
                        id={partner.id}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-base font-black text-black truncate">
                            {partner.full_name}
                          </h4>
                          {partner.is_verified && <Badge variant="verified" size="sm" />}
                        </div>
                        <p className="text-xs font-semibold text-gray-600 truncate mt-0.5">
                          {partner.degree} in {partner.branch}
                        </p>
                        <p className="text-xs font-bold text-gray-500 truncate mt-0.5">
                          {partner.college_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t-2 border-gray-100">
                      <Link to={`/messages?user=${partner.id}`} className="flex-1">
                        <Button variant="primary" size="sm" className="w-full" leftIcon={<MessageSquare className="w-4 h-4" />}>
                          MESSAGE
                        </Button>
                      </Link>
                      <Link to={`/profile/${partner.id}`}>
                        <Button variant="outline" size="sm">
                          PROFILE
                        </Button>
                      </Link>
                      <button
                        onClick={() => handleRemove(conn.id)}
                        className="p-2 rounded-xl border border-transparent hover:border-black hover:bg-red-50 text-gray-400 hover:text-[#EF4444] transition-all"
                        title="Remove Connection"
                      >
                        <UserMinus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Content Tab 2: REQUESTS RECEIVED */}
      {activeTab === 'received' && (
        <div className="space-y-4">
          {requestsReceived.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No Pending Requests"
              description="You do not have any incoming connection requests at this time."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {requestsReceived.map(conn => {
                const sender = conn.sender;
                if (!sender) return null;

                return (
                  <div
                    key={conn.id}
                    className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro flex flex-col justify-between"
                  >
                    <div className="flex items-start gap-3.5 mb-4">
                      <Avatar
                        src={sender.avatar_url}
                        name={sender.full_name}
                        id={sender.id}
                        size="lg"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h4 className="text-base font-black text-black truncate">
                            {sender.full_name}
                          </h4>
                          {sender.is_verified && <Badge variant="verified" size="sm" />}
                        </div>
                        <p className="text-xs font-semibold text-gray-600 truncate mt-0.5">
                          {sender.degree} in {sender.branch}
                        </p>
                        <p className="text-xs font-bold text-gray-500 truncate mt-0.5">
                          {sender.college_name}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t-2 border-gray-100">
                      <Button
                        variant="green"
                        size="sm"
                        className="flex-1"
                        onClick={() => handleAccept(conn.id, sender.full_name)}
                        leftIcon={<Check className="w-4 h-4" />}
                      >
                        ACCEPT
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-[#EF4444] border-gray-300 hover:border-black"
                        onClick={() => handleReject(conn.id)}
                        leftIcon={<X className="w-4 h-4" />}
                      >
                        REJECT
                      </Button>
                      <Link to={`/profile/${sender.id}`}>
                        <Button variant="ghost" size="sm">
                          VIEW
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Content Tab 3: REQUESTS SENT */}
      {activeTab === 'sent' && (
        <div className="space-y-4">
          {requestsSent.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No Pending Sent Requests"
              description="You have no pending invitations awaiting response."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {requestsSent.map(conn => {
                const receiver = conn.receiver;
                if (!receiver) return null;

                return (
                  <div
                    key={conn.id}
                    className="p-5 bg-white border-2 border-black rounded-2xl shadow-retro flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Avatar
                        src={receiver.avatar_url}
                        name={receiver.full_name}
                        id={receiver.id}
                        size="md"
                      />
                      <div className="min-w-0">
                        <h4 className="text-sm font-black text-black truncate">
                          {receiver.full_name}
                        </h4>
                        <p className="text-xs text-gray-500 truncate">{receiver.college_name}</p>
                        <Badge variant="yellow" size="sm" className="mt-1">
                          AWAITING ACCEPTANCE
                        </Badge>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemove(conn.id)}
                      className="text-xs"
                    >
                      CANCEL
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
