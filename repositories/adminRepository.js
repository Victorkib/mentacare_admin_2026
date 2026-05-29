import { db } from '../config/firebase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { fetchRowByPrimaryOrFirebase } from '../utils/supabaseFlexibleId.js';

const normalizeSupabaseAdmin = (row) => ({
  _id: row.firebase_id || row.id,
  name: row.name || '',
  email: row.email || '',
  role: row.role || 'admin',
  permissions: row.permissions || [],
  createdAt: row.created_at,
  updatedAt: row.updated_at,
  password: row.password,
});

const normalizeFirestoreAdmin = (doc) => {
  const data = doc.data();
  return {
    _id: doc.id,
    name: data.name || '',
    email: data.email || '',
    role: data.role || 'admin',
    permissions: data.permissions || [],
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    password: data.password,
  };
};

const useSupabaseRead = () => shouldReadFromSupabase('admins') && isSupabaseConfigured;

export const adminRepository = {
  async findByEmail(email) {
    if (useSupabaseRead()) {
      const { data, error } = await supabase
        .from('admins')
        .select('*')
        .eq('email', email)
        .limit(1)
        .maybeSingle();
      if (error || !data) return null;
      return normalizeSupabaseAdmin(data);
    }

    const snapshot = await db.collection('admins').where('email', '==', email).limit(1).get();
    if (snapshot.empty) return null;
    return normalizeFirestoreAdmin(snapshot.docs[0]);
  },

  async findById(id) {
    if (useSupabaseRead()) {
      const data = await fetchRowByPrimaryOrFirebase(supabase, 'admins', id, '*');
      if (!data) return null;
      return normalizeSupabaseAdmin(data);
    }

    const doc = await db.collection('admins').doc(id).get();
    if (!doc.exists) return null;
    return normalizeFirestoreAdmin(doc);
  },

  async listAll() {
    if (useSupabaseRead()) {
      const { data, error } = await supabase.from('admins').select('*').order('created_at', {
        ascending: false,
      });
      if (error || !data) return [];
      return data.map(normalizeSupabaseAdmin);
    }

    const snapshot = await db.collection('admins').get();
    return snapshot.docs.map(normalizeFirestoreAdmin);
  },

  /**
   * @param {object} payload — name, email, password (already hashed), role, permissions, createdAt, updatedAt (ISO strings)
   */
  async createAdmin(payload) {
    if (!useSupabaseRead()) {
      const docRef = await db.collection('admins').add({
        name: payload.name,
        email: payload.email,
        password: payload.password,
        role: payload.role || 'admin',
        permissions: payload.permissions || [],
        createdAt: payload.createdAt,
        updatedAt: payload.updatedAt,
      });
      const snap = await docRef.get();
      return normalizeFirestoreAdmin(snap);
    }

    const { data, error } = await supabase
      .from('admins')
      .insert({
        name: payload.name,
        email: payload.email,
        password: payload.password,
        role: payload.role || 'admin',
        permissions: payload.permissions || [],
        is_active: true,
        created_at: payload.createdAt,
        updated_at: payload.updatedAt,
      })
      .select('*')
      .single();
    if (error) throw error;
    return normalizeSupabaseAdmin(data);
  },

  /** Patch uses Firestore-style field names; maps to Postgres columns on Supabase. */
  async updateAdminById(externalId, patch) {
    if (!useSupabaseRead()) {
      const ref = db.collection('admins').doc(externalId);
      const doc = await ref.get();
      if (!doc.exists) return null;
      await ref.update(patch);
      const updated = await ref.get();
      return normalizeFirestoreAdmin(updated);
    }

    const row = await fetchRowByPrimaryOrFirebase(supabase, 'admins', externalId, 'id');
    if (!row?.id) return null;

    const supabasePatch = {};
    if (patch.name !== undefined) supabasePatch.name = patch.name;
    if (patch.email !== undefined) supabasePatch.email = patch.email;
    if (patch.role !== undefined) supabasePatch.role = patch.role;
    if (patch.permissions !== undefined) supabasePatch.permissions = patch.permissions;
    if (patch.password !== undefined) supabasePatch.password = patch.password;
    if (patch.updatedAt !== undefined) supabasePatch.updated_at = patch.updatedAt;

    const { data, error } = await supabase
      .from('admins')
      .update(supabasePatch)
      .eq('id', row.id)
      .select('*')
      .single();
    if (error) throw error;
    return normalizeSupabaseAdmin(data);
  },

  async deleteAdminById(externalId) {
    if (!useSupabaseRead()) {
      const ref = db.collection('admins').doc(externalId);
      const doc = await ref.get();
      if (!doc.exists) return false;
      await ref.delete();
      return true;
    }

    const row = await fetchRowByPrimaryOrFirebase(supabase, 'admins', externalId, 'id');
    if (!row?.id) return false;
    const { error } = await supabase.from('admins').delete().eq('id', row.id);
    if (error) throw error;
    return true;
  },
};
