import { db } from '../config/firebase.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';
import { fetchRowByPrimaryOrFirebase } from '../utils/supabaseFlexibleId.js';

const useSupabaseRead = () =>
  shouldReadFromSupabase('appointments') && isSupabaseConfigured;

const mapRow = (row) => ({ ...row, id: row.firebase_id || row.id });

const getCursorScheduledFor = async (lastDocId) => {
  const cursor = await fetchRowByPrimaryOrFirebase(
    supabase,
    'appointments',
    lastDocId,
    'scheduledFor'
  );
  return cursor?.scheduledFor || null;
};

export const appointmentRepository = {
  async create(data) {
    // New appointments are written directly to Supabase; the Firebase path is read-only
    // for migrated records. Mobile app already creates appointments in Supabase the same way.
    const { data: row, error } = await supabase
      .from('appointments')
      .insert(data)
      .select()
      .single();
    if (error) throw error;
    return mapRow(row);
  },

  async list({ pageSize, lastDocId, status, patientId, professionalId, startDate, endDate }) {
    if (!useSupabaseRead()) {
      let query = db.collection('appointments').orderBy('scheduledFor', 'desc');
      if (status) query = query.where('status', '==', status);
      if (patientId) query = query.where('patientId', '==', patientId);
      if (professionalId) query = query.where('professionalId', '==', professionalId);
      if (startDate) query = query.where('scheduledFor', '>=', startDate);
      if (endDate) query = query.where('scheduledFor', '<=', endDate);
      if (lastDocId) {
        const lastDoc = await db.collection('appointments').doc(lastDocId).get();
        if (lastDoc.exists) query = query.startAfter(lastDoc);
      }
      query = query.limit(pageSize + 1);
      const snapshot = await query.get();
      const docs = [...snapshot.docs];
      let hasMore = false;
      if (docs.length > pageSize) {
        hasMore = true;
        docs.pop();
      }
      const appointments = docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      let countQuery = db.collection('appointments');
      if (status) countQuery = countQuery.where('status', '==', status);
      if (patientId) countQuery = countQuery.where('patientId', '==', patientId);
      if (professionalId) countQuery = countQuery.where('professionalId', '==', professionalId);
      if (startDate) countQuery = countQuery.where('scheduledFor', '>=', startDate);
      if (endDate) countQuery = countQuery.where('scheduledFor', '<=', endDate);
      const countSnapshot = await countQuery.count().get();
      return {
        appointments,
        hasMore,
        lastDocId: appointments.length ? appointments[appointments.length - 1].id : null,
        total: countSnapshot.data().count,
      };
    }

    let query = supabase
      .from('appointments')
      .select('*')
      .order('scheduledFor', { ascending: false })
      .limit(pageSize + 1);
    if (status) query = query.eq('status', status);
    if (patientId) query = query.eq('patientId', patientId);
    if (professionalId) query = query.eq('professionalId', professionalId);
    if (startDate) query = query.gte('scheduledFor', startDate);
    if (endDate) query = query.lte('scheduledFor', endDate);
    if (lastDocId) {
      const cursorScheduled = await getCursorScheduledFor(lastDocId);
      if (cursorScheduled) query = query.lt('scheduledFor', cursorScheduled);
    }
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    let hasMore = false;
    if (rows.length > pageSize) {
      hasMore = true;
      rows.pop();
    }
    const appointments = rows.map(mapRow);
    let totalQuery = supabase.from('appointments').select('*', { count: 'exact', head: true });
    if (status) totalQuery = totalQuery.eq('status', status);
    if (patientId) totalQuery = totalQuery.eq('patientId', patientId);
    if (professionalId) totalQuery = totalQuery.eq('professionalId', professionalId);
    if (startDate) totalQuery = totalQuery.gte('scheduledFor', startDate);
    if (endDate) totalQuery = totalQuery.lte('scheduledFor', endDate);
    const { count } = await totalQuery;
    return {
      appointments,
      hasMore,
      lastDocId: appointments.length ? appointments[appointments.length - 1].id : null,
      total: count || appointments.length,
    };
  },

  async getById(id) {
    if (!useSupabaseRead()) {
      const doc = await db.collection('appointments').doc(id).get();
      if (!doc.exists) return null;
      return { id: doc.id, ...doc.data() };
    }
    const data = await fetchRowByPrimaryOrFirebase(supabase, 'appointments', id, '*');
    if (!data) return null;
    return mapRow(data);
  },

  async updateFields(id, patch) {
    if (!useSupabaseRead()) {
      await db.collection('appointments').doc(id).update(patch);
      return;
    }
    const row = await fetchRowByPrimaryOrFirebase(supabase, 'appointments', id, 'id');
    if (!row?.id) {
      const err = new Error('Appointment not found');
      err.statusCode = 404;
      throw err;
    }
    const { error } = await supabase.from('appointments').update(patch).eq('id', row.id);
    if (error) throw error;
  },

  async deleteById(id) {
    if (!useSupabaseRead()) {
      await db.collection('appointments').doc(id).delete();
      return;
    }
    const row = await fetchRowByPrimaryOrFirebase(supabase, 'appointments', id, 'id');
    if (!row?.id) {
      const err = new Error('Appointment not found');
      err.statusCode = 404;
      throw err;
    }
    const { error } = await supabase.from('appointments').delete().eq('id', row.id);
    if (error) throw error;
  },

  async summary() {
    if (!useSupabaseRead()) {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
      const dayOfWeek = now.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const weekStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + diffToMonday
      ).toISOString();
      const weekEnd = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + (7 - dayOfWeek)
      ).toISOString();

      const [pendingQuery, confirmedQuery, completedQuery, cancelledQuery, todayQuery, thisWeekQuery] =
        await Promise.all([
          db.collection('appointments').where('status', '==', 'pending').count().get(),
          db.collection('appointments').where('status', '==', 'confirmed').count().get(),
          db.collection('appointments').where('status', '==', 'completed').count().get(),
          db.collection('appointments').where('status', '==', 'cancelled').count().get(),
          db
            .collection('appointments')
            .where('scheduledFor', '>=', todayStart)
            .where('scheduledFor', '<', todayEnd)
            .count()
            .get(),
          db
            .collection('appointments')
            .where('scheduledFor', '>=', weekStart)
            .where('scheduledFor', '<=', weekEnd)
            .count()
            .get(),
        ]);
      const pending = pendingQuery.data().count;
      const confirmed = confirmedQuery.data().count;
      const completed = completedQuery.data().count;
      const cancelled = cancelledQuery.data().count;
      return {
        pending,
        confirmed,
        completed,
        cancelled,
        total: pending + confirmed + completed + cancelled,
        today: todayQuery.data().count,
        thisWeek: thisWeekQuery.data().count,
      };
    }

    const { data, error } = await supabase.from('appointments').select('status,scheduledFor');
    if (error) throw error;
    const rows = data || [];
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const dayOfWeek = now.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday);
    const weekEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - dayOfWeek));
    const summary = { pending: 0, confirmed: 0, completed: 0, cancelled: 0, total: rows.length, today: 0, thisWeek: 0 };
    rows.forEach((row) => {
      if (row.status in summary) summary[row.status] += 1;
      const when = row.scheduledFor ? new Date(row.scheduledFor) : null;
      if (!when || Number.isNaN(when.getTime())) return;
      if (when >= todayStart && when < todayEnd) summary.today += 1;
      if (when >= weekStart && when <= weekEnd) summary.thisWeek += 1;
    });
    return summary;
  },
};
