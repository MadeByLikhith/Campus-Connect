import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { messageService } from '../../services/messageService';
import { Conversation, Message, Profile } from '../../types';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatISTDate, formatRelativeTime } from '../../lib/utils';
import { supabase, isSupabaseConfigured, realtimeBus } from '../../lib/supabase';
import {
  Send,
  MessageSquare,
  Search,
  Users,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';

export const Messages: React.FC = () => {
  const { user, profile } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const targetUserIdParam = searchParams.get('user');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isResolvingConvo, setIsResolvingConvo] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const activeConvRef = useRef<string | null>(null);
  activeConvRef.current = activeConversationId;

  // 1. Fetch conversations and accepted connections
  const fetchConversations = useCallback(async (autoSelectTargetId?: string | null) => {
    if (!user) return;
    try {
      const data = await messageService.getConversations(user.id);
      setConversations(data);

      const targetId = autoSelectTargetId || targetUserIdParam;

      if (targetId) {
        // Look for matching conversation with this target user
        const matched = data.find(c => {
          const partner = c.participant || c.members.find(m => m.id !== user.id);
          return partner?.id === targetId;
        });

        if (matched) {
          if (matched.id.startsWith('pending:')) {
            // Lazily create the real conversation
            setIsResolvingConvo(true);
            try {
              const realId = await messageService.getOrCreateDirectConversation(user.id, targetId);
              setConversations(prev =>
                prev.map(c => (c.id === matched.id ? { ...c, id: realId } : c))
              );
              setActiveConversationId(realId);
            } catch (createErr) {
              console.error('Failed to initialize direct conversation:', createErr);
              setActiveConversationId(matched.id);
            } finally {
              setIsResolvingConvo(false);
            }
          } else {
            setActiveConversationId(matched.id);
          }
        } else {
          // Attempt to create direct conversation with this target user
          setIsResolvingConvo(true);
          try {
            const realId = await messageService.getOrCreateDirectConversation(user.id, targetId);
            // Refresh conversation list so new conversation is included
            const refreshed = await messageService.getConversations(user.id);
            setConversations(refreshed);
            setActiveConversationId(realId);
          } catch (createErr) {
            console.error('Failed to initialize direct conversation:', createErr);
          } finally {
            setIsResolvingConvo(false);
          }
        }
      } else if (!activeConvRef.current && data.length > 0) {
        // Auto-select first real conversation or first connected student
        const firstReal = data.find(c => !c.id.startsWith('pending:'));
        setActiveConversationId(firstReal ? firstReal.id : data[0].id);
      }
    } catch (err) {
      console.error('Failed to load conversations:', err);
      toast.error('Failed to load conversations.');
    } finally {
      setLoading(false);
    }
  }, [user, targetUserIdParam, toast]);

  // Initial load
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Handle clicking a conversation or selecting a pending contact
  const handleSelectConversation = async (convo: Conversation) => {
    if (!user) return;

    if (convo.id.startsWith('pending:')) {
      const partner = convo.participant || convo.members.find(m => m.id !== user.id);
      if (!partner) return;

      setIsResolvingConvo(true);
      try {
        const realId = await messageService.getOrCreateDirectConversation(user.id, partner.id);
        // Update local state with real conversation ID
        setConversations(prev =>
          prev.map(c => (c.id === convo.id ? { ...c, id: realId } : c))
        );
        setActiveConversationId(realId);
        // Clear query param if present
        if (targetUserIdParam) setSearchParams({});
      } catch (err: any) {
        toast.error('Could not start conversation with student.');
      } finally {
        setIsResolvingConvo(false);
      }
    } else {
      setActiveConversationId(convo.id);
      if (targetUserIdParam) setSearchParams({});
    }
  };

  // 2. Fetch messages for active conversation
  const fetchActiveMessages = useCallback(async () => {
    if (!activeConversationId || !user) {
      setMessages([]);
      return;
    }

    if (activeConversationId.startsWith('pending:')) {
      setMessages([]);
      return;
    }

    try {
      const msgs = await messageService.getMessages(activeConversationId);
      setMessages(msgs);
      await messageService.markAsRead(activeConversationId, user.id);
    } catch {
      toast.error('Failed to load chat messages.');
    }
  }, [activeConversationId, user, toast]);

  useEffect(() => {
    fetchActiveMessages();
  }, [fetchActiveMessages]);

  // Scroll to bottom whenever messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 3. Realtime subscription for messages and broadcast bus
  useEffect(() => {
    const handleBroadcast = (event: MessageEvent) => {
      const data = event.data;
      if (data?.topic === 'message_sent') {
        const newMsg: Message = data.payload;
        if (newMsg && newMsg.conversation_id === activeConvRef.current) {
          setMessages(prev => {
            if (prev.some(m => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }
        // Refresh conversations to update last message preview and unread counts
        if (user) {
          messageService.getConversations(user.id).then(setConversations);
        }
      }
    };

    if ('addEventListener' in realtimeBus) {
      realtimeBus.addEventListener('message', handleBroadcast as EventListener);
    }

    let chatChannel: any = null;
    if (isSupabaseConfigured && activeConversationId && !activeConversationId.startsWith('pending:')) {
      chatChannel = supabase
        .channel(`chat-room-${activeConversationId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'messages',
            filter: `conversation_id=eq.${activeConversationId}`,
          },
          async (payload) => {
            const newMsg = payload.new as Message;
            if (newMsg) {
              setMessages(prev => {
                if (prev.some(m => m.id === newMsg.id)) return prev;
                return [...prev, newMsg];
              });
              if (user && newMsg.sender_id !== user.id) {
                messageService.markAsRead(activeConversationId, user.id);
              }
            }
            if (user) {
              const updated = await messageService.getConversations(user.id);
              setConversations(updated);
            }
          }
        )
        .subscribe();
    }

    return () => {
      if ('removeEventListener' in realtimeBus) {
        realtimeBus.removeEventListener('message', handleBroadcast as EventListener);
      }
      if (chatChannel) {
        supabase.removeChannel(chatChannel);
      }
    };
  }, [activeConversationId, user]);

  // 4. Send Message Handler
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !messageInput.trim() || isSending) return;

    let targetConvId = activeConversationId;
    const content = messageInput.trim();

    // If active conversation is pending, resolve it first
    if (!targetConvId || targetConvId.startsWith('pending:')) {
      const activeConvo = conversations.find(c => c.id === targetConvId);
      const partner = activeConvo?.participant || activeConvo?.members.find(m => m.id !== user.id);

      if (!partner) {
        toast.error('Please select a student to chat with.');
        return;
      }

      setIsSending(true);
      try {
        const realId = await messageService.getOrCreateDirectConversation(user.id, partner.id);
        targetConvId = realId;
        setActiveConversationId(realId);
        setConversations(prev =>
          prev.map(c => (c.id === activeConvo?.id ? { ...c, id: realId } : c))
        );
      } catch (err: any) {
        toast.error('Could not initialize conversation.');
        setIsSending(false);
        return;
      }
    }

    setMessageInput('');
    setIsSending(true);

    try {
      const sent = await messageService.sendMessage(targetConvId, user.id, content);
      setMessages(prev => {
        if (prev.some(m => m.id === sent.id)) return prev;
        return [...prev, sent];
      });

      // Update conversations list with new last message
      setConversations(prev => {
        const updated = prev.map(c => {
          if (c.id === targetConvId) {
            return {
              ...c,
              last_message: sent,
              created_at: sent.created_at,
            };
          }
          return c;
        });
        return updated.sort((a, b) => {
          const tA = a.last_message ? new Date(a.last_message.created_at).getTime() : 0;
          const tB = b.last_message ? new Date(b.last_message.created_at).getTime() : 0;
          return tB - tA;
        });
      });
    } catch (err: any) {
      toast.error(err.message || 'Could not send message.');
      setMessageInput(content); // Restore input on failure
    } finally {
      setIsSending(false);
    }
  };

  if (!user) return null;

  const activeConversation = conversations.find(c => c.id === activeConversationId);
  const activePartner =
    activeConversation?.participant ||
    activeConversation?.members.find(m => m.id !== user.id);

  // Filter conversations in sidebar
  const filteredConversations = conversations.filter(c => {
    const partner = c.participant || c.members.find(m => m.id !== user.id);
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase().trim();
    return (
      partner?.full_name?.toLowerCase().includes(q) ||
      partner?.college_name?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="h-[calc(100vh-8.5rem)] bg-white border-3 border-black rounded-3xl overflow-hidden shadow-retro-xl flex flex-col md:flex-row select-none">
      {/* ========================================================================= */}
      {/* LEFT SIDEBAR: Conversations & Connected Peers */}
      {/* ========================================================================= */}
      <div
        className={`w-full md:w-80 lg:w-96 border-r-3 border-black flex flex-col ${
          activeConversationId ? 'hidden md:flex' : 'flex'
        }`}
      >
        {/* Header */}
        <div className="p-4 border-b-2 border-black bg-[#FFF7D6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-black" />
            <h2 className="text-base font-black uppercase tracking-tight text-black">
              MESSAGES
            </h2>
          </div>
          <span className="text-[11px] font-black uppercase px-2 py-0.5 rounded bg-black text-white">
            {conversations.length} {conversations.length === 1 ? 'CHAT' : 'CHATS'}
          </span>
        </div>

        {/* Search */}
        <div className="p-3 border-b-2 border-gray-100 bg-gray-50">
          <div className="relative">
            <input
              type="text"
              placeholder="Search chats or peers..."
              value={searchFilter}
              onChange={e => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-white border-2 border-black rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F78FF]"
            />
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2 pointer-events-none" />
          </div>
        </div>

        {/* Conversation List */}
        <div className="flex-1 overflow-y-auto divide-y-2 divide-gray-100">
          {loading ? (
            <div className="p-6 text-center text-xs text-gray-400 font-bold animate-pulse">
              Loading your campus chats...
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="p-8 text-center flex flex-col items-center justify-center">
              <Users className="w-10 h-10 text-gray-300 mb-2" />
              <p className="text-xs text-gray-600 font-bold mb-3">
                {conversations.length === 0
                  ? 'No connected peers yet. Connect with students to start chatting!'
                  : 'No conversations match your search.'}
              </p>
              {conversations.length === 0 && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate('/discover')}
                  className="text-xs"
                >
                  DISCOVER STUDENTS
                </Button>
              )}
            </div>
          ) : (
            filteredConversations.map(convo => {
              const partner = convo.participant || convo.members.find(m => m.id !== user.id);
              if (!partner) return null;
              const isSelected = convo.id === activeConversationId;
              const hasUnread = Boolean(convo.unread_count && convo.unread_count > 0);

              return (
                <div
                  key={convo.id}
                  onClick={() => handleSelectConversation(convo)}
                  className={`p-3.5 flex items-center gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#EEF3FF] border-l-4 border-[#4F78FF]'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <Avatar
                    src={partner.avatar_url}
                    name={partner.full_name}
                    id={partner.id}
                    size="md"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <h4 className="text-xs font-black text-black truncate flex items-center gap-1">
                        {partner.full_name}
                        {partner.is_verified && <Badge variant="verified" size="sm" />}
                      </h4>
                      {convo.last_message && (
                        <span className="text-[10px] text-gray-400 font-semibold flex-shrink-0">
                          {formatRelativeTime(convo.last_message.created_at)}
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        hasUnread ? 'font-bold text-black' : 'font-medium text-gray-500'
                      }`}
                    >
                      {convo.last_message
                        ? (convo.last_message.sender_id === user.id ? 'You: ' : '') + convo.last_message.content
                        : 'Connected • Say hello 👋'}
                    </p>
                  </div>
                  {hasUnread && (
                    <span className="w-5 h-5 rounded-full bg-[#FFC83D] border border-black text-black font-black text-[10px] flex items-center justify-center flex-shrink-0 shadow-retro-xs">
                      {convo.unread_count}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* RIGHT SIDE: Active Chat Thread */}
      {/* ========================================================================= */}
      <div
        className={`flex-1 flex flex-col bg-white ${
          !activeConversationId ? 'hidden md:flex' : 'flex'
        }`}
      >
        {activeConversation && activePartner ? (
          <>
            {/* Chat Topbar */}
            <div className="p-3.5 border-b-2 border-black bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveConversationId(null)}
                  className="md:hidden p-1.5 rounded-lg border-2 border-black bg-white hover:bg-gray-50 mr-1"
                  title="Back to conversations"
                >
                  <ArrowLeft className="w-4 h-4 text-black" />
                </button>
                <Avatar
                  src={activePartner.avatar_url}
                  name={activePartner.full_name}
                  id={activePartner.id}
                  size="md"
                />
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-black text-black">
                      {activePartner.full_name}
                    </h3>
                    {activePartner.is_verified && <Badge variant="verified" size="sm" />}
                  </div>
                  <p className="text-[11px] text-gray-500 font-semibold truncate max-w-xs sm:max-w-md">
                    {activePartner.college_name || 'Campus Student'}
                    {activePartner.degree && activePartner.branch
                      ? ` • ${activePartner.degree} (${activePartner.branch})`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(`/profile/${activePartner.id}`)}
                  className="text-xs hidden sm:flex"
                >
                  VIEW PROFILE
                </Button>
              </div>
            </div>

            {/* Message Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F9FAFB]">
              {isResolvingConvo ? (
                <div className="py-12 text-center text-xs font-semibold text-gray-400 animate-pulse">
                  Connecting to student...
                </div>
              ) : messages.length === 0 ? (
                <div className="py-16 text-center flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF7D6] border-2 border-black flex items-center justify-center mb-3 shadow-retro-sm">
                    <Sparkles className="w-6 h-6 text-black" />
                  </div>
                  <h4 className="text-sm font-black uppercase text-black">
                    Start the conversation!
                  </h4>
                  <p className="text-xs font-semibold text-gray-500 max-w-xs mt-1">
                    Say hello to {activePartner.full_name}. Plan hackathons, collaborate on projects, or discuss campus events.
                  </p>
                </div>
              ) : (
                messages.map(msg => {
                  const isMe = msg.sender_id === user.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-md p-3.5 rounded-2xl border-2 border-black text-xs sm:text-sm font-semibold shadow-retro-sm leading-relaxed ${
                          isMe
                            ? 'bg-[#FFC83D] text-black rounded-tr-none'
                            : 'bg-white text-black rounded-tl-none'
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="text-[10px] text-gray-400 mt-1 font-bold px-1">
                        {formatISTDate(msg.created_at, 'time-only')}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Send Message Input */}
            <form
              onSubmit={handleSendMessage}
              className="p-3.5 border-t-2 border-black bg-white flex gap-2 items-center"
            >
              <input
                type="text"
                placeholder={`Message ${activePartner.full_name}...`}
                value={messageInput}
                onChange={e => setMessageInput(e.target.value)}
                disabled={isSending || isResolvingConvo}
                className="flex-1 px-4 py-2.5 bg-gray-50 border-2 border-black rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#4F78FF] disabled:opacity-50"
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={!messageInput.trim() || isSending || isResolvingConvo}
                isLoading={isSending}
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gray-50">
            <div className="w-16 h-16 rounded-2xl bg-white border-2 border-black flex items-center justify-center mb-3 shadow-retro-sm">
              <MessageSquare className="w-8 h-8 text-gray-400" />
            </div>
            <h3 className="text-base font-black uppercase text-black">
              NO CONVERSATION SELECTED
            </h3>
            <p className="text-xs text-gray-500 font-semibold max-w-xs mt-1">
              Select a peer from the left list to read messages and start chatting.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
