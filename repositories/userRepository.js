import { db } from '../config/firebase.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';
import { fetchRowByPrimaryOrFirebase } from '../utils/supabaseFlexibleId.js';

const useSupabasePatientsRead = () =>
  shouldReadFromSupabase('users') && isSupabaseConfigured;
const useSupabaseTherapistsRead = () =>
  shouldReadFromSupabase('users') && isSupabaseConfigured;

const mapPatient = (id, data) => {
  const patient = { id, ...data };
  patient.full_name = patient.name;
  patient.dob = patient.age
    ? new Date(new Date().getFullYear() - patient.age, 0, 1).toISOString()
    : null;
  patient.phone = null;
  patient.notes = patient.concerns ? [patient.concerns] : [];
  patient.created_at = patient.createdAt;
  patient.updated_at = patient.updatedAt;
  return patient;
};

const mapTherapist = (id, data) => ({
  id,
  uid: data.uid,
  name: data.name,
  email: data.email,
  title: data.title || '',
  specialization: data.specialization,
  bio: data.bio || '',
  experience: data.experience || 0,
  isVerified: data.isVerified || false,
  isProfileComplete: data.isProfileComplete || false,
  role: data.role,
  availability: data.availability || {},
  education: data.education || [],
  certifications: data.certifications || [],
  identificationCard: data.identificationCard || null,
  maxPatients: data.maxPatients || 20,
  rating: data.rating || 0,
  notificationSettings: data.notificationSettings || {},
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
  lastAvailabilityUpdate: data.lastAvailabilityUpdate,
});

const resolveUserRow = async (id) => {
  if (!isSupabaseConfigured || !supabase) return null;
  return fetchRowByPrimaryOrFirebase(supabase, 'users', id, '*');
};

export const userRepository = {
  async listPatients({ pageSize, lastDocId, keyword, profileComplete, therapistId }) {
    if (!useSupabasePatientsRead()) {
      let query = db.collection('users').where('role', '==', 'patient');
      if (profileComplete !== undefined && profileComplete !== '') {
        query = query.where('isProfileComplete', '==', profileComplete === 'true');
      }
      if (therapistId) {
        query = query.where('assigned_therapist', '==', therapistId);
      }
      query = query.orderBy('createdAt', 'desc');
      if (lastDocId) {
        const lastDoc = await db.collection('users').doc(lastDocId).get();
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
      let patients = docs.map((doc) => mapPatient(doc.id, doc.data()));

      const therapistIds = new Set();
      patients.forEach((patient) => {
        if (patient.assigned_therapist) therapistIds.add(patient.assigned_therapist);
      });
      const therapistMap = {};
      if (therapistIds.size > 0) {
        const therapistsSnapshot = await db
          .collection('users')
          .where('role', '==', 'professional')
          .select('name', 'email')
          .get();
        therapistsSnapshot.docs.forEach((doc) => {
          if (!therapistIds.has(doc.id)) return;
          const data = doc.data();
          therapistMap[doc.id] = { id: doc.id, full_name: data.name, email: data.email };
        });
      }
      patients = patients.map((patient) => {
        if (patient.assigned_therapist && therapistMap[patient.assigned_therapist]) {
          patient.assigned_therapist_info = therapistMap[patient.assigned_therapist];
        }
        return patient;
      });

      if (keyword) {
        const term = keyword.toLowerCase();
        patients = patients.filter(
          (patient) =>
            patient.name.toLowerCase().includes(term) || patient.email.toLowerCase().includes(term)
        );
      }
      return {
        patients,
        hasMore,
        lastDocId: patients.length ? patients[patients.length - 1].id : null,
        total: patients.length,
      };
    }

    let query = supabase
      .from('users')
      .select('*')
      .eq('role', 'patient')
      .order('createdAt', { ascending: false })
      .limit(pageSize + 1);

    if (profileComplete !== undefined && profileComplete !== '') {
      query = query.eq('isProfileComplete', profileComplete === 'true');
    }
    if (therapistId) query = query.eq('assigned_therapist', therapistId);
    if (lastDocId) {
      const cursor = await resolveUserRow(lastDocId);
      if (cursor?.createdAt) query = query.lt('createdAt', cursor.createdAt);
    }

    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    let hasMore = false;
    if (rows.length > pageSize) {
      hasMore = true;
      rows.pop();
    }
    let patients = rows.map((row) => mapPatient(row.firebase_id || row.id, row));
    if (keyword) {
      const term = keyword.toLowerCase();
      patients = patients.filter(
        (patient) =>
          patient.name?.toLowerCase().includes(term) || patient.email?.toLowerCase().includes(term)
      );
    }
    return {
      patients,
      hasMore,
      lastDocId: patients.length ? patients[patients.length - 1].id : null,
      total: patients.length,
    };
  },

  async getPatientById(id) {
    if (!useSupabasePatientsRead()) {
      const doc = await db.collection('users').doc(id).get();
      if (!doc.exists) return null;
      const data = doc.data();
      if (data.role !== 'patient') return null;
      const patient = mapPatient(doc.id, data);
      if (patient.assigned_therapist) {
        const therapistDoc = await db.collection('users').doc(patient.assigned_therapist).get();
        if (therapistDoc.exists) {
          const therapistData = therapistDoc.data();
          patient.assigned_therapist_info = {
            id: therapistDoc.id,
            full_name: therapistData.name,
            email: therapistData.email,
          };
        }
      }
      return patient;
    }

    const row = await resolveUserRow(id);
    if (!row || row.role !== 'patient') return null;
    return mapPatient(row.firebase_id || row.id, row);
  },

  async getPatientsSummary() {
    if (!useSupabasePatientsRead()) {
      const [totalQuery, completeQuery, flaggedQuery] = await Promise.all([
        db.collection('users').where('role', '==', 'patient').get(),
        db
          .collection('users')
          .where('role', '==', 'patient')
          .where('isProfileComplete', '==', true)
          .get(),
        db.collection('users').where('role', '==', 'patient').where('flags', '!=', []).get(),
      ]);
      return {
        total: totalQuery.size,
        complete: completeQuery.size,
        flagged: flaggedQuery.size,
        incomplete: totalQuery.size - completeQuery.size,
        active: completeQuery.size,
        inactive: totalQuery.size - completeQuery.size,
      };
    }
    const { data, error } = await supabase
      .from('users')
      .select('isProfileComplete,flags')
      .eq('role', 'patient');
    if (error) throw error;
    const rows = data || [];
    const total = rows.length;
    const complete = rows.filter((row) => row.isProfileComplete).length;
    const flagged = rows.filter((row) => Array.isArray(row.flags) && row.flags.length > 0).length;
    return {
      total,
      complete,
      flagged,
      incomplete: total - complete,
      active: complete,
      inactive: total - complete,
    };
  },

  async listTherapists({
    pageSize,
    lastDocId,
    keyword,
    specialization,
    isVerified,
    isProfileComplete,
    experience,
  }) {
    if (!useSupabaseTherapistsRead()) {
      let query = db.collection('users').where('role', '==', 'professional');
      if (specialization && specialization !== 'all') {
        query = query.where('specialization', '==', specialization);
      }
      if (isVerified !== '' && isVerified !== 'all') {
        query = query.where('isVerified', '==', isVerified === 'true');
      }
      if (isProfileComplete !== '' && isProfileComplete !== 'all') {
        query = query.where('isProfileComplete', '==', isProfileComplete === 'true');
      }
      query = query.orderBy('updatedAt', 'desc');
      if (lastDocId) {
        const lastDoc = await db.collection('users').doc(lastDocId).get();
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
      let therapists = docs.map((doc) => mapTherapist(doc.id, doc.data()));
      if (keyword) {
        const term = keyword.toLowerCase();
        therapists = therapists.filter(
          (therapist) =>
            therapist.name?.toLowerCase().includes(term) ||
            therapist.email?.toLowerCase().includes(term) ||
            therapist.specialization?.toLowerCase().includes(term) ||
            therapist.title?.toLowerCase().includes(term) ||
            therapist.bio?.toLowerCase().includes(term)
        );
      }
      if (experience && experience !== 'all') {
        therapists = therapists.filter((therapist) => {
          if (experience === '0-2') return therapist.experience >= 0 && therapist.experience <= 2;
          if (experience === '3-5') return therapist.experience >= 3 && therapist.experience <= 5;
          if (experience === '6-10') return therapist.experience >= 6 && therapist.experience <= 10;
          if (experience === '10+') return therapist.experience > 10;
          return true;
        });
      }
      return {
        therapists,
        hasMore,
        lastDocId: therapists.length ? therapists[therapists.length - 1].id : null,
        total: therapists.length,
      };
    }

    let query = supabase
      .from('users')
      .select('*')
      .eq('role', 'professional')
      .order('updatedAt', { ascending: false })
      .limit(pageSize + 1);
    if (specialization && specialization !== 'all') query = query.eq('specialization', specialization);
    if (isVerified !== '' && isVerified !== 'all') query = query.eq('isVerified', isVerified === 'true');
    if (isProfileComplete !== '' && isProfileComplete !== 'all') {
      query = query.eq('isProfileComplete', isProfileComplete === 'true');
    }
    if (lastDocId) {
      const cursor = await resolveUserRow(lastDocId);
      if (cursor?.updatedAt) query = query.lt('updatedAt', cursor.updatedAt);
    }
    const { data, error } = await query;
    if (error) throw error;
    const rows = data || [];
    let hasMore = false;
    if (rows.length > pageSize) {
      hasMore = true;
      rows.pop();
    }
    let therapists = rows.map((row) => mapTherapist(row.firebase_id || row.id, row));
    if (keyword) {
      const term = keyword.toLowerCase();
      therapists = therapists.filter(
        (therapist) =>
          therapist.name?.toLowerCase().includes(term) ||
          therapist.email?.toLowerCase().includes(term) ||
          therapist.specialization?.toLowerCase().includes(term) ||
          therapist.title?.toLowerCase().includes(term) ||
          therapist.bio?.toLowerCase().includes(term)
      );
    }
    if (experience && experience !== 'all') {
      therapists = therapists.filter((therapist) => {
        if (experience === '0-2') return therapist.experience >= 0 && therapist.experience <= 2;
        if (experience === '3-5') return therapist.experience >= 3 && therapist.experience <= 5;
        if (experience === '6-10') return therapist.experience >= 6 && therapist.experience <= 10;
        if (experience === '10+') return therapist.experience > 10;
        return true;
      });
    }
    return {
      therapists,
      hasMore,
      lastDocId: therapists.length ? therapists[therapists.length - 1].id : null,
      total: therapists.length,
    };
  },

  async getTherapistById(id) {
    if (!useSupabaseTherapistsRead()) {
      const doc = await db.collection('users').doc(id).get();
      if (!doc.exists) return null;
      const therapist = mapTherapist(doc.id, doc.data());
      if (therapist.role !== 'professional') return null;
      return therapist;
    }
    const row = await resolveUserRow(id);
    if (!row || row.role !== 'professional') return null;
    return mapTherapist(row.firebase_id || row.id, row);
  },

  async getTherapistsSummary() {
    if (!useSupabaseTherapistsRead()) {
      const snapshot = await db
        .collection('users')
        .where('role', '==', 'professional')
        .select('isVerified', 'isProfileComplete', 'experience', 'uid', 'specialization')
        .get();
      let total = 0;
      let verified = 0;
      let unverified = 0;
      let profileComplete = 0;
      let profileIncomplete = 0;
      let totalExperience = 0;
      const specializationCounts = {};
      snapshot.docs.forEach((doc) => {
        const data = doc.data();
        total += 1;
        if (data.isVerified) verified += 1;
        else unverified += 1;
        if (data.isProfileComplete) profileComplete += 1;
        else profileIncomplete += 1;
        totalExperience += data.experience || 0;
        const spec = data.specialization || 'Other';
        specializationCounts[spec] = (specializationCounts[spec] || 0) + 1;
      });
      return {
        total,
        verified,
        unverified,
        profileComplete,
        profileIncomplete,
        totalPatients: 0,
        averagePatients: 0,
        averageExperience: total > 0 ? Math.round((totalExperience / total) * 10) / 10 : 0,
        specializationBreakdown: specializationCounts,
      };
    }
    const { data, error } = await supabase
      .from('users')
      .select('isVerified,isProfileComplete,experience,specialization')
      .eq('role', 'professional');
    if (error) throw error;
    const rows = data || [];
    const total = rows.length;
    const verified = rows.filter((row) => row.isVerified).length;
    const profileComplete = rows.filter((row) => row.isProfileComplete).length;
    const totalExperience = rows.reduce((sum, row) => sum + (row.experience || 0), 0);
    const specializationCounts = {};
    rows.forEach((row) => {
      const spec = row.specialization || 'Other';
      specializationCounts[spec] = (specializationCounts[spec] || 0) + 1;
    });
    return {
      total,
      verified,
      unverified: total - verified,
      profileComplete,
      profileIncomplete: total - profileComplete,
      totalPatients: 0,
      averagePatients: 0,
      averageExperience: total > 0 ? Math.round((totalExperience / total) * 10) / 10 : 0,
      specializationBreakdown: specializationCounts,
    };
  },

  async getConversationMemberPreview(memberId) {
    if (!useSupabasePatientsRead()) {
      const doc = await db.collection('users').doc(memberId).get();
      if (!doc.exists) return null;
      const userData = doc.data();
      return {
        uid: userData.uid || memberId,
        name: userData.name || 'Unknown',
        email: userData.email || '',
        role: userData.role || 'unknown',
      };
    }
    const row = await resolveUserRow(memberId);
    if (!row) return null;
    return {
      uid: row.uid || row.firebase_id || memberId,
      name: row.name || 'Unknown',
      email: row.email || '',
      role: row.role || 'unknown',
    };
  },

  async getTherapistSpecializations() {
    if (!useSupabaseTherapistsRead()) {
      const snapshot = await db
        .collection('users')
        .where('role', '==', 'professional')
        .select('specialization')
        .get();
      const specs = new Set();
      snapshot.docs.forEach((doc) => {
        const value = doc.data().specialization;
        if (value) specs.add(String(value).trim());
      });
      return Array.from(specs).sort();
    }
    const { data, error } = await supabase
      .from('users')
      .select('specialization')
      .eq('role', 'professional');
    if (error) throw error;
    const specs = new Set();
    (data || []).forEach((row) => {
      if (row.specialization) specs.add(String(row.specialization).trim());
    });
    return Array.from(specs).sort();
  },
};
