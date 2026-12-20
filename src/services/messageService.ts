import { Conversation, Message, Profile } from '../types';
import { supabase, isSupabaseConfigured, broadcastRealtimeEvent } from '../lib/supabase';
import { buildOfflineConversations, genId, loadOfflineDB, saveOfflineDB } from '../lib/offlineStore';

const SAFE_PROFILE_SELECT = 'id, full_name, email, avatar_url, college_name, degree, branch, is_verified, verification_status, role';

export const messageService = {
  /**
   * Fetch all conversations for user, INCLUDING connected peers with whom a conversation
   * has not yet had messages exchanged.
   */
  async getConversations(userId: string): Promise<Conversation[]> {
    if (!userId) return [];
    if (!isSupabaseConfigured) {
      return buildOfflineConversations(loadOfflineDB(), userId);
    }

    try {
      // 1. Fetch user's ACCEPTED connections
      const { data: acceptedConns, error: connErr } = await supabase
        .from('connections')
        .select('id, sender_id, receiver_id, status, created_at, updated_at')
        .eq('status', 'accepted')
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);

      if (connErr) {
        console.warn('[messageService] Error fetching accepted connections:', connErr);
      }

      // Map of partnerId -> connection details
      const partnerConnectionMap = new Map<string, any>();
      (acceptedConns || []).forEach(conn => {
        const partnerId = conn.sender_id === userId ? conn.receiver_id : conn.sender_id;
        if (partnerId && partnerId !== userId) {
          partnerConnectionMap.set(partnerId, conn);
        }
      });

      // 2. Fetch conversation memberships for current user
      const { data: userMemberships, error: memErr } = await supabase
        .from('conversation_members')
        .select('conversation_id')
        .eq('user_id', userId);

      const convIds = (userMemberships || []).map(m => m.conversation_id).filter(Boolean);

      // Maps to hold messages & members
      const latestMsgMap: Record<string, Message> = {};
      const unreadCountMap: Record<string, number> = {};
      const membersMap: Record<string, Profile[]> = {};
      const partnerToConvMap = new Map<string, string>();

      if (convIds.length > 0) {
        // Fetch all members for existing conversations
        const { data: allMembers, error: membersErr } = await supabase
          .from('conversation_members')
          .select(`conversation_id, user_id, user:profiles(${SAFE_PROFILE_SELECT})`)
          .in('conversation_id', convIds);

        if (!membersErr && allMembers) {
          allMembers.forEach((item: any) => {
            if (!membersMap[item.conversation_id]) {
              membersMap[item.conversation_id] = [];
            }
            if (item.user) {
              const p = item.user as Profile;
              membersMap[item.conversation_id].push(p);
              if (p.id !== userId) {
                partnerToConvMap.set(p.id, item.conversation_id);
              }
            }
          });
        }

        // Fetch messages for existing conversations
        const { data: allMessages, error: msgsErr } = await supabase
          .from('messages')
          .select('id, conversation_id, sender_id, content, is_read, created_at')
          .in('conversation_id', convIds)
          .order('created_at', { ascending: false });

        if (!msgsErr && allMessages) {
          allMessages.forEach((m: any) => {
            if (!latestMsgMap[m.conversation_id]) {
              latestMsgMap[m.conversation_id] = m as Message;
            }
            if (!m.is_read && m.sender_id !== userId) {
              unreadCountMap[m.conversation_id] = (unreadCountMap[m.conversation_id] || 0) + 1;
            }
          });
        }
      }

      // 3. Assemble list of existing conversations
      const resultConversations: Conversation[] = [];
      const accountedPartnerIds = new Set<string>();

      convIds.forEach(cId => {
        const members = membersMap[cId] || [];
        const partner = members.find(p => p.id !== userId) || members[0];
        if (partner) {
          accountedPartnerIds.add(partner.id);
        }

        resultConversations.push({
          id: cId,
          created_at: latestMsgMap[cId]?.created_at || new Date().toISOString(),
          members,
          participant: partner || {
            id: 'unknown',
            full_name: 'Campus Student',
            email: '',
            role: 'student',
            verification_status: 'pending',
            is_verified: false,
            onboarding_completed: true,
          },
          last_message: latestMsgMap[cId],
          unread_count: unreadCountMap[cId] || 0,
        });
      });

      // 4. For connected partners who do NOT yet have an existing conversation entry in conversation_members:
      // Fetch their profiles and include them as contacts so they appear in Messages!
      const missingPartnerIds = Array.from(partnerConnectionMap.keys()).filter(
        pId => !accountedPartnerIds.has(pId)
      );

      if (missingPartnerIds.length > 0) {
        const { data: missingProfiles, error: pErr } = await supabase
          .from('profiles')
          .select(SAFE_PROFILE_SELECT)
          .in('id', missingPartnerIds);

        if (!pErr && missingProfiles) {
          missingProfiles.forEach((partnerProf: any) => {
            const partner = partnerProf as Profile;
            const conn = partnerConnectionMap.get(partner.id);

            resultConversations.push({
              id: `pending:${partner.id}`,
              created_at: conn?.created_at || new Date().toISOString(),
              members: [partner],
              participant: partner,
              last_message: undefined,
              unread_count: 0,
            });
          });
        }
      }

      // 5. Sort: conversations with messages first (by message created_at DESC),
      // then pending/newly connected partners by connection date
      return resultConversations.sort((a, b) => {
        const timeA = a.last_message ? new Date(a.last_message.created_at).getTime() : 0;
        const timeB = b.last_message ? new Date(b.last_message.created_at).getTime() : 0;

        if (timeA > 0 && timeB > 0) {
          return timeB - timeA;
        }
        if (timeA > 0) return -1;
        if (timeB > 0) return 1;

        // Both have no messages: sort by connection / creation time
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
    } catch (err) {
      console.error('[messageService] Error fetching conversations:', err);
      return [];
    }
  },

  /**
   * Fetch messages in a conversation
   */
  async getMessages(conversationId: string): Promise<Message[]> {
    if (!conversationId || conversationId.startsWith('pending:')) {
      return [];
    }
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      return db.messages
        .filter(m => m.conversation_id === conversationId)
        .map(m => ({ ...m, sender: db.profiles.find(p => p.id === m.sender_id) }))
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    }

    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`*, sender:profiles(${SAFE_PROFILE_SELECT})`)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data || []) as Message[];
    } catch (err) {
      console.error('[messageService] Error fetching messages:', err);
      return [];
    }
  },

  /**
   * Send a message in a conversation
   */
  async sendMessage(conversationId: string, senderId: string, content: string): Promise<Message> {
    if (!content.trim()) throw new Error('Message cannot be empty.');
    if (conversationId.startsWith('pending:')) {
      throw new Error('Please select a valid conversation before sending.');
    }
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const now = new Date().toISOString();
      const msg: Message = {
        id: genId('msg'),
        conversation_id: conversationId,
        sender_id: senderId,
        content: content.trim(),
        is_read: false,
        created_at: now,
        sender: db.profiles.find(p => p.id === senderId),
      };
      db.messages.push(msg);
      const conv = db.conversations.find(c => c.id === conversationId);
      if (conv) conv.updated_at = now;
      saveOfflineDB(db);
      broadcastRealtimeEvent('message_sent', msg);
      return msg;
    }

    const trimmed = content.trim();

    // 1. Insert message
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_id: senderId,
        content: trimmed,
        is_read: false,
        created_at: new Date().toISOString(),
      })
      .select(`*, sender:profiles(${SAFE_PROFILE_SELECT})`)
      .single();

    if (error) {
      console.error('[messageService] Error sending message:', error);
      throw error;
    }

    // 2. Update conversation updated_at
    try {
      await supabase
        .from('conversations')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', conversationId);
    } catch (updateErr) {
      console.warn('[messageService] Could not update conversation timestamp:', updateErr);
    }

    broadcastRealtimeEvent('message_sent', data);
    return data as Message;
  },

  /**
   * Get existing conversation between two users, or create a new one safely.
   * Guarantees no duplicate conversations exist.
   */
  async getOrCreateDirectConversation(userId: string, targetUserId: string): Promise<string> {
    if (!userId || !targetUserId) throw new Error('Both user IDs are required.');
    if (userId === targetUserId) throw new Error('Cannot start conversation with yourself.');
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      const userConvIds = db.conversation_members.filter(m => m.user_id === userId).map(m => m.conversation_id);
      const existing = db.conversation_members.find(
        m => m.user_id === targetUserId && userConvIds.includes(m.conversation_id)
      );
      if (existing) return existing.conversation_id;
      const newId = genId('conv');
      const now = new Date().toISOString();
      db.conversations.push({ id: newId, created_at: now, updated_at: now });
      db.conversation_members.push(
        { conversation_id: newId, user_id: userId },
        { conversation_id: newId, user_id: targetUserId }
      );
      saveOfflineDB(db);
      return newId;
    }

    // 1. Try atomic database RPC function if installed
    try {
      const { data: rpcConvId, error: rpcErr } = await supabase.rpc('get_or_create_conversation', {
        p_partner_id: targetUserId,
      });

      if (!rpcErr && rpcConvId) {
        return rpcConvId as string;
      }
    } catch {
      // Fallback to direct client table operations
    }

    // 2. Find if a conversation already exists between both users
    const { data: userConvs } = await supabase
      .from('conversation_members')
      .select('conversation_id')
      .eq('user_id', userId);

    if (userConvs && userConvs.length > 0) {
      const convIds = userConvs.map(c => c.conversation_id);

      const { data: shared } = await supabase
        .from('conversation_members')
        .select('conversation_id')
        .eq('user_id', targetUserId)
        .in('conversation_id', convIds)
        .limit(1)
        .maybeSingle();

      if (shared?.conversation_id) {
        return shared.conversation_id;
      }
    }

    // 3. Create new conversation row
    const { data: newConv, error: convErr } = await supabase
      .from('conversations')
      .insert({
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (convErr || !newConv) {
      console.error('[messageService] Failed to create conversation:', convErr);
      throw convErr || new Error('Could not create conversation');
    }

    // 4. Add both members to conversation_members
    const { error: memErr } = await supabase.from('conversation_members').insert([
      { conversation_id: newConv.id, user_id: userId },
      { conversation_id: newConv.id, user_id: targetUserId },
    ]);

    if (memErr) {
      console.error('[messageService] Failed to add conversation members:', memErr);
      throw memErr;
    }

    return newConv.id;
  },

  /**
   * Mark messages in a conversation as read
   */
  async markAsRead(conversationId: string, readerId: string): Promise<void> {
    if (!conversationId || conversationId.startsWith('pending:')) return;
    if (!isSupabaseConfigured) {
      const db = loadOfflineDB();
      db.messages = db.messages.map(m =>
        m.conversation_id === conversationId && m.sender_id !== readerId ? { ...m, is_read: true } : m
      );
      saveOfflineDB(db);
      return;
    }

    try {
      await supabase
        .from('messages')
        .update({ is_read: true })
        .eq('conversation_id', conversationId)
        .neq('sender_id', readerId);
    } catch (err) {
      console.warn('[messageService] Error marking messages as read:', err);
    }
  },
};
