import { db } from '../config/firebase.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';
import { fetchRowByPrimaryOrFirebase } from '../utils/supabaseFlexibleId.js';

const useSupabaseRead = () =>
  shouldReadFromSupabase('conversations') && isSupabaseConfigured;

const toMillis = (value) => {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const mapConversation = (id, data) => ({
  id,
  name: data.name || '',
  isGroup: data.isGroup || data.type === 'group' || false,
  members: data.members || [],
  memberCount: Array.isArray(data.members) ? data.members.length : 0,
  createdAt: data.createdAt,
  lastMessageAt: data.lastMessageAt,
  lastMessage: data.lastMessage || null,
  unreadCount: data.unreadCount || data.readBy || {},
});

const resolveChannelRow = async (id) => {
  if (!isSupabaseConfigured || !supabase) return null;
  return fetchRowByPrimaryOrFirebase(supabase, 'channels', id, '*');
};

export const conversationRepository = {
  async list({ pageSize, lastDocId, keyword, isActive }) {
    if (!useSupabaseRead()) {
      let query = db.collection('conversations').orderBy('lastMessageAt', 'desc');
      if (lastDocId) {
        const lastDoc = await db.collection('conversations').doc(lastDocId).get();
        if (lastDoc.exists) query = query.startAfter(lastDoc);
      }
      query = query.limit(Number(pageSize) + 1);
      const snapshot = await query.get();
      const docs = [...snapshot.docs];
      let hasMore = false;
      if (docs.length > Number(pageSize)) {
        hasMore = true;
        docs.pop();
      }
      let conversations = docs.map((doc) => mapConversation(doc.id, doc.data()));
      if (keyword) {
        const term = keyword.toLowerCase();
        conversations = conversations.filter((conv) =>
          (conv.name || '').toLowerCase().includes(term)
        );
      }
      if (isActive === 'true') {
        const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
        conversations = conversations.filter((conv) => toMillis(conv.lastMessageAt) >= oneDayAgo);
      }
      return {
        conversations,
        hasMore,
        lastDocId: conversations.length ? conversations[conversations.length - 1].id : null,
        total: conversations.length,
      };
    }

    let query = supabase
      .from('channels')
      .select('*')
      .order('lastMessageAt', { ascending: false })
      .limit(Number(pageSize) + 1);
    if (lastDocId) {
      const cursor = await resolveChannelRow(lastDocId);
      if (cursor?.lastMessageAt) query = query.lt('lastMessageAt', cursor.lastMessageAt);
    }
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    let hasMore = false;
    if (rows.length > Number(pageSize)) {
      hasMore = true;
      rows.pop();
    }
    let conversations = rows.map((row) => mapConversation(row.firebase_id || row.id, row));
    if (keyword) {
      const term = keyword.toLowerCase();
      conversations = conversations.filter((conv) =>
        (conv.name || '').toLowerCase().includes(term)
      );
    }
    if (isActive === 'true') {
      const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
      conversations = conversations.filter((conv) => toMillis(conv.lastMessageAt) >= oneDayAgo);
    }
    return {
      conversations,
      hasMore,
      lastDocId: conversations.length ? conversations[conversations.length - 1].id : null,
      total: conversations.length,
    };
  },

  async getById(id) {
    if (!useSupabaseRead()) {
      const doc = await db.collection('conversations').doc(id).get();
      if (!doc.exists) return null;
      return mapConversation(doc.id, doc.data());
    }
    const row = await resolveChannelRow(id);
    if (!row) return null;
    return mapConversation(row.firebase_id || row.id, row);
  },

  async getMessages({ conversationId, pageSize, lastDocId }) {
    if (!useSupabaseRead()) {
      const convDoc = await db.collection('conversations').doc(conversationId).get();
      if (!convDoc.exists) return null;
      let query = db
        .collection('conversations')
        .doc(conversationId)
        .collection('messages')
        .orderBy('timestamp', 'desc');
      if (lastDocId) {
        const lastDoc = await db
          .collection('conversations')
          .doc(conversationId)
          .collection('messages')
          .doc(lastDocId)
          .get();
        if (lastDoc.exists) query = query.startAfter(lastDoc);
      }
      query = query.limit(Number(pageSize) + 1);
      const snapshot = await query.get();
      const docs = [...snapshot.docs];
      let hasMore = false;
      if (docs.length > Number(pageSize)) {
        hasMore = true;
        docs.pop();
      }
      const messages = docs.map((doc) => ({
        id: doc.id,
        text: doc.data().text || '',
        senderId: doc.data().senderId || '',
        senderName: doc.data().senderName || '',
        timestamp: doc.data().timestamp,
        attachments: doc.data().attachments || [],
      }));
      return {
        messages,
        hasMore,
        lastDocId: messages.length ? messages[messages.length - 1].id : null,
      };
    }

    const channel = await resolveChannelRow(conversationId);
    if (!channel) return null;
    let query = supabase
      .from('messages')
      .select('*')
      .eq('channelId', channel.id)
      .order('createdAt', { ascending: false })
      .limit(Number(pageSize) + 1);
    if (lastDocId) {
      const cursor = await fetchRowByPrimaryOrFirebase(supabase, 'messages', lastDocId, 'createdAt');
      if (cursor?.createdAt) query = query.lt('createdAt', cursor.createdAt);
    }
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    let hasMore = false;
    if (rows.length > Number(pageSize)) {
      hasMore = true;
      rows.pop();
    }
    const messages = rows.map((row) => ({
      id: row.firebase_id || row.id,
      text: row.text || '',
      senderId: row.senderId || row.userId || '',
      senderName: row.senderName || row.userName || '',
      timestamp: row.timestamp || row.createdAt,
      attachments: row.attachments || [],
    }));
    return {
      messages,
      hasMore,
      lastDocId: messages.length ? messages[messages.length - 1].id : null,
    };
  },

  async summary() {
    if (!useSupabaseRead()) {
      const convSnapshot = await db.collection('conversations').get();
      let totalConversations = 0;
      let directMessages = 0;
      let groupChats = 0;
      let activeToday = 0;
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);
      const todayTimestamp = todayStart.getTime();
      convSnapshot.docs.forEach((doc) => {
        totalConversations += 1;
        const data = doc.data();
        if (data.isGroup) groupChats += 1;
        else directMessages += 1;
        if (toMillis(data.lastMessageAt) >= todayTimestamp) activeToday += 1;
      });
      return {
        totalConversations,
        directMessages,
        groupChats,
        activeToday,
        totalMessages: 'See individual conversation details',
        note: 'For privacy, message content is not displayed. Only metadata is available.',
      };
    }
    const { data, error } = await supabase.from('channels').select('type,lastMessageAt');
    if (error) throw error;
    const rows = data || [];
    let directMessages = 0;
    let groupChats = 0;
    let activeToday = 0;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayTimestamp = todayStart.getTime();
    rows.forEach((row) => {
      if (row.type === 'group') groupChats += 1;
      else directMessages += 1;
      if (toMillis(row.lastMessageAt) >= todayTimestamp) activeToday += 1;
    });
    return {
      totalConversations: rows.length,
      directMessages,
      groupChats,
      activeToday,
      totalMessages: 'See individual conversation details',
      note: 'For privacy, message content is not displayed. Only metadata is available.',
    };
  },

  async byUser(userId) {
    if (!useSupabaseRead()) {
      const snapshot = await db
        .collection('conversations')
        .where('members', 'array-contains', userId)
        .get();
      return snapshot.docs.map((doc) => mapConversation(doc.id, doc.data()));
    }
    const { data, error } = await supabase.from('channels').select('*').contains('members', [userId]);
    if (error) throw error;
    return (data || []).map((row) => mapConversation(row.firebase_id || row.id, row));
  },
};
