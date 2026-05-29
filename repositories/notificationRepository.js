import { db } from '../config/firebase.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';
import { fetchRowByPrimaryOrFirebase } from '../utils/supabaseFlexibleId.js';

const useSupabaseRead = () =>
  shouldReadFromSupabase('notifications') && isSupabaseConfigured;

const transformSupabase = (row) => ({
  id: row.firebase_id || row.id,
  userId: row.userId,
  title: row.title,
  body: row.body,
  type: row.type,
  data: row.data ?? null,
  read: row.read ?? false,
  createdAt: row.createdAt,
  sentAt: row.sentAt ?? null,
  updatedAt: row.updatedAt,
});

export const notificationRepository = {
  async list({ pageSize, lastDocId, userId, type, isRead }) {
    if (!useSupabaseRead()) {
      let query = db.collection('notifications').orderBy('createdAt', 'desc');
      if (userId) query = query.where('userId', '==', userId);
      if (type) query = query.where('type', '==', type);
      if (isRead !== undefined && isRead !== '') {
        query = query.where('read', '==', isRead === 'true');
      }
      if (lastDocId) {
        const lastDoc = await db.collection('notifications').doc(lastDocId).get();
        if (lastDoc.exists) query = query.startAfter(lastDoc);
      }
      query = query.limit(pageSize + 1);
      const snapshot = await query.get();
      let hasMore = false;
      const docs = [...snapshot.docs];
      if (docs.length > pageSize) {
        hasMore = true;
        docs.pop();
      }
      const notifications = docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      return {
        notifications,
        hasMore,
        lastDocId: notifications.length ? notifications[notifications.length - 1].id : null,
        total: notifications.length,
      };
    }

    let query = supabase
      .from('notifications')
      .select('*')
      .order('createdAt', { ascending: false })
      .limit(pageSize + 1);
    if (userId) query = query.eq('userId', userId);
    if (type) query = query.eq('type', type);
    if (isRead !== undefined && isRead !== '') query = query.eq('read', isRead === 'true');
    if (lastDocId) {
      const cursorRow = await fetchRowByPrimaryOrFirebase(
        supabase,
        'notifications',
        lastDocId,
        'createdAt'
      );
      if (cursorRow?.createdAt) query = query.lt('createdAt', cursorRow.createdAt);
    }
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    let hasMore = false;
    if (rows.length > pageSize) {
      hasMore = true;
      rows.pop();
    }
    const notifications = rows.map(transformSupabase);
    return {
      notifications,
      hasMore,
      lastDocId: notifications.length ? notifications[notifications.length - 1].id : null,
      total: notifications.length,
    };
  },

  async getById(id) {
    if (!useSupabaseRead()) {
      const doc = await db.collection('notifications').doc(id).get();
      if (!doc.exists) return null;
      return { id: doc.id, ...doc.data() };
    }
    const data = await fetchRowByPrimaryOrFirebase(supabase, 'notifications', id, '*');
    if (!data) return null;
    return transformSupabase(data);
  },

  async summary() {
    if (!useSupabaseRead()) {
      const snapshot = await db.collection('notifications').get();
      const summary = { total: 0, unreadCount: 0, readCount: 0, byType: {}, recentCount: 0 };
      const twentyFourHoursAgoISO = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      snapshot.forEach((doc) => {
        const data = doc.data();
        summary.total += 1;
        if (data.read) summary.readCount += 1;
        else summary.unreadCount += 1;
        const entryType = data.type || 'unknown';
        summary.byType[entryType] = (summary.byType[entryType] || 0) + 1;
        if (data.createdAt >= twentyFourHoursAgoISO) summary.recentCount += 1;
      });
      return summary;
    }
    const { data, error } = await supabase.from('notifications').select('type,read,createdAt');
    if (error) throw error;
    const summary = { total: 0, unreadCount: 0, readCount: 0, byType: {}, recentCount: 0 };
    const twentyFourHoursAgoISO = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    (data || []).forEach((row) => {
      summary.total += 1;
      if (row.read) summary.readCount += 1;
      else summary.unreadCount += 1;
      const entryType = row.type || 'unknown';
      summary.byType[entryType] = (summary.byType[entryType] || 0) + 1;
      if (row.createdAt >= twentyFourHoursAgoISO) summary.recentCount += 1;
    });
    return summary;
  },
};
