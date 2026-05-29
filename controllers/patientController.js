import asyncHandler from '../middleware/asyncHandler.js';
import { db } from '../config/firebase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { userRepository } from '../repositories/userRepository.js';

const useSupabasePatientsRead = () => shouldReadFromSupabase('users') && isSupabaseConfigured;

// Cache for frequently accessed data (in production, use Redis)
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Helper function to get cached data or fetch from Firestore
const getCachedData = async (key, fetchFunction, ttl = CACHE_TTL) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached.data;
  }

  const data = await fetchFunction();
  cache.set(key, { data, timestamp: Date.now() });
  return data;
};

// Helper function to clear cache
const clearCache = (pattern) => {
  for (const key of cache.keys()) {
    if (key.includes(pattern)) {
      cache.delete(key);
    }
  }
};

const normalizeOptionalString = (value) =>
  typeof value === 'string' ? value.trim() : value;

const isValidEmail = (value) =>
  typeof value === 'string' &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const validatePatientPayload = (payload, { partial = false } = {}) => {
  const errors = [];
  const allowedGenders = ['male', 'female', 'other', 'prefer_not_to_say'];
  const allowedFields = [
    'name',
    'email',
    'age',
    'gender',
    'concerns',
    'emergencyContact',
    'assigned_therapist',
    'flags',
    'documents',
    'isProfileComplete',
  ];

  Object.keys(payload).forEach((field) => {
    if (!allowedFields.includes(field)) {
      errors.push(`Field '${field}' is not allowed in this request`);
    }
  });

  const normalizedName = normalizeOptionalString(payload.name);
  const normalizedEmail = normalizeOptionalString(payload.email);
  const normalizedGender = normalizeOptionalString(payload.gender);
  const normalizedConcerns = normalizeOptionalString(payload.concerns);
  const normalizedEmergencyContact = normalizeOptionalString(
    payload.emergencyContact
  );

  if (!partial && !normalizedName) {
    errors.push('Name is required');
  }
  if (normalizedName && normalizedName.length < 2) {
    errors.push('Name must be at least 2 characters long');
  }

  if (!partial && !normalizedEmail) {
    errors.push('Email is required');
  }
  if (normalizedEmail && !isValidEmail(normalizedEmail)) {
    errors.push('A valid email is required');
  }

  if (payload.age !== undefined && payload.age !== null) {
    if (!Number.isInteger(payload.age) || payload.age < 0 || payload.age > 120) {
      errors.push('Age must be an integer between 0 and 120');
    }
  }

  if (
    normalizedGender &&
    !allowedGenders.includes(normalizedGender.toLowerCase())
  ) {
    errors.push(
      `Gender must be one of: ${allowedGenders.join(', ')}`
    );
  }

  if (normalizedConcerns && normalizedConcerns.length > 2000) {
    errors.push('Concerns must be 2000 characters or less');
  }
  if (normalizedEmergencyContact && normalizedEmergencyContact.length > 255) {
    errors.push('Emergency contact must be 255 characters or less');
  }

  if (payload.flags !== undefined && !Array.isArray(payload.flags)) {
    errors.push('Flags must be an array');
  }
  if (
    Array.isArray(payload.flags) &&
    payload.flags.some((flag) => typeof flag !== 'string' || !flag.trim())
  ) {
    errors.push('Flags must contain non-empty strings only');
  }

  if (payload.documents !== undefined && !Array.isArray(payload.documents)) {
    errors.push('Documents must be an array');
  }
  if (
    Array.isArray(payload.documents) &&
    payload.documents.some((url) => typeof url !== 'string' || !url.trim())
  ) {
    errors.push('Documents must contain non-empty URL strings only');
  }

  return {
    errors,
    normalized: {
      name: normalizedName,
      email: normalizedEmail ? normalizedEmail.toLowerCase() : normalizedEmail,
      age: payload.age,
      gender: normalizedGender ? normalizedGender.toLowerCase() : normalizedGender,
      concerns: normalizedConcerns,
      emergencyContact: normalizedEmergencyContact,
      assigned_therapist: payload.assigned_therapist,
      flags: payload.flags,
      documents: payload.documents,
      isProfileComplete: payload.isProfileComplete,
    },
  };
};

// @desc    Create a new patient
// @route   POST /api/patients
// @access  Private/Admin
const createPatient = asyncHandler(async (req, res) => {
  const { errors, normalized } = validatePatientPayload(req.body);
  if (errors.length > 0) {
    res.status(400);
    throw new Error(errors.join('; '));
  }
  const {
    name,
    email,
    age,
    gender,
    concerns,
    emergencyContact,
    isProfileComplete,
  } = normalized;

  // Check if patient with email already exists (single query)
  const existingPatientQuery = await db
    .collection('users')
    .where('role', '==', 'patient')
    .where('email', '==', email)
    .limit(1)
    .get();

  if (!existingPatientQuery.empty) {
    res.status(400);
    throw new Error('Patient with this email already exists');
  }

  const patientData = {
    name,
    email,
    age: age || null,
    gender: gender || null,
    concerns: concerns || null,
    emergencyContact: emergencyContact || null,
    role: 'patient',
    isProfileComplete:
      typeof isProfileComplete === 'boolean' ? isProfileComplete : true,
    uid: null, // Will be set when user authenticates
    assigned_therapist: null, // Custom field for admin assignment
    assignedTherapist: null, // Backward compatibility field for legacy readers
    flags: [], // Custom field for flagging
    documents: [], // Custom field for document management
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const docRef = await db.collection('users').add(patientData);
  const createdPatient = await docRef.get();

  // Clear relevant cache
  clearCache('patients');

  res.status(201).json({
    id: createdPatient.id,
    ...createdPatient.data(),
  });
});

// @desc    Get all patients with optimized pagination
// @route   GET /api/patients
// @access  Private/Admin
const getPatients = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.pageSize) || 10;
  const lastDocId = req.query.lastDocId; // For cursor-based pagination
  const keyword = req.query.keyword;
  const profileComplete = req.query.profileComplete; // Filter by profile completion
  const therapistId = req.query.therapistId; // Filter by assigned therapist

  // Build cache key
  const cacheKey = `patients_${pageSize}_${lastDocId || 'start'}_${
    keyword || ''
  }_${profileComplete || ''}_${therapistId || ''}`;

  const fetchPatients = async () => {
    return userRepository.listPatients({
      pageSize,
      lastDocId,
      keyword,
      profileComplete,
      therapistId,
    });
  };

  const result = await getCachedData(cacheKey, fetchPatients);
  res.json(result);
});

// @desc    Get patient by ID with minimal data fetching
// @route   GET /api/patients/:id
// @access  Private/Admin
const getPatientById = asyncHandler(async (req, res) => {
  const cacheKey = `patient_${req.params.id}`;

  const fetchPatient = async () => {
    const patientData = await userRepository.getPatientById(req.params.id);
    if (!patientData) {
      throw new Error('Patient not found');
    }
    return patientData;
  };

  try {
    const patient = await getCachedData(cacheKey, fetchPatient);
    res.json(patient);
  } catch (error) {
    res.status(404);
    throw new Error(error.message);
  }
});

// @desc    Update patient with optimized writes
// @route   PUT /api/patients/:id
// @access  Private/Admin
const updatePatient = asyncHandler(async (req, res) => {
  const { errors, normalized } = validatePatientPayload(req.body, {
    partial: true,
  });
  if (errors.length > 0) {
    res.status(400);
    throw new Error(errors.join('; '));
  }
  const {
    name,
    email,
    age,
    gender,
    concerns,
    emergencyContact,
    assigned_therapist,
    flags,
    documents,
    isProfileComplete,
  } = normalized;

  const patientRef = db.collection('users').doc(req.params.id);

  // Use a transaction to ensure data consistency
  const result = await db.runTransaction(async (transaction) => {
    const patientDoc = await transaction.get(patientRef);

    if (!patientDoc.exists || patientDoc.data().role !== 'patient') {
      throw new Error('Patient not found');
    }

    // Only update fields that have changed
    const currentData = patientDoc.data();
    const updateData = { updatedAt: new Date().toISOString() };

    if (name !== undefined && name !== currentData.name) updateData.name = name;
    if (email !== undefined && email !== currentData.email) {
      const duplicateEmailSnapshot = await db
        .collection('users')
        .where('role', '==', 'patient')
        .where('email', '==', email)
        .limit(1)
        .get();
      if (
        !duplicateEmailSnapshot.empty &&
        duplicateEmailSnapshot.docs[0].id !== req.params.id
      ) {
        throw new Error('Patient with this email already exists');
      }
      updateData.email = email;
    }
    if (age !== undefined && age !== currentData.age) updateData.age = age;
    if (gender !== undefined && gender !== currentData.gender)
      updateData.gender = gender;
    if (concerns !== undefined && concerns !== currentData.concerns)
      updateData.concerns = concerns;
    if (
      emergencyContact !== undefined &&
      emergencyContact !== currentData.emergencyContact
    )
      updateData.emergencyContact = emergencyContact;

    // Admin-only fields
    if (assigned_therapist !== undefined) {
      updateData.assigned_therapist = assigned_therapist;
      updateData.assignedTherapist = assigned_therapist;
    }
    if (flags !== undefined) updateData.flags = flags;
    if (documents !== undefined) updateData.documents = documents;
    if (
      isProfileComplete !== undefined &&
      typeof isProfileComplete === 'boolean' &&
      isProfileComplete !== currentData.isProfileComplete
    ) {
      updateData.isProfileComplete = isProfileComplete;
    }

    // Only perform update if there are changes
    if (Object.keys(updateData).length > 1) {
      // More than just updatedAt
      transaction.update(patientRef, updateData);
    }

    // Return API-compatible format
    const resultData = { ...currentData, ...updateData };
    resultData.full_name = resultData.name;
    resultData.created_at = resultData.createdAt;
    resultData.updated_at = resultData.updatedAt;

    return { id: patientDoc.id, ...resultData };
  });

  // Clear cache
  clearCache(`patient_${req.params.id}`);
  clearCache('patients');

  res.json(result);
});

// @desc    Delete patient with cleanup
// @route   DELETE /api/patients/:id
// @access  Private/Admin
const deletePatient = asyncHandler(async (req, res) => {
  const patientRef = db.collection('users').doc(req.params.id);
  const patientDoc = await patientRef.get();

  if (!patientDoc.exists || patientDoc.data().role !== 'patient') {
    res.status(404);
    throw new Error('Patient not found');
  }

  const patientData = patientDoc.data();
  const patientIdentifiers = [req.params.id];
  if (patientData.uid && typeof patientData.uid === 'string') {
    patientIdentifiers.push(patientData.uid);
  }

  const appointmentChecks = await Promise.all(
    patientIdentifiers.map((identifier) =>
      db
        .collection('appointments')
        .where('patientId', '==', identifier)
        .limit(1)
        .get()
    )
  );

  const conversationChecks = await Promise.all(
    patientIdentifiers.map((identifier) =>
      db
        .collection('conversations')
        .where('members', 'array-contains', identifier)
        .limit(1)
        .get()
    )
  );

  if (appointmentChecks.some((snapshot) => !snapshot.empty)) {
    res.status(409);
    throw new Error(
      'Cannot archive patient with existing appointments. Reassign or close dependent records first.'
    );
  }

  if (conversationChecks.some((snapshot) => !snapshot.empty)) {
    res.status(409);
    throw new Error(
      'Cannot archive patient with active conversations. Resolve chat dependencies first.'
    );
  }

  await patientRef.update({
    deletedAt: new Date().toISOString(),
    deletedBy: req.user?._id || null,
    status: 'deleted',
    role: 'patient_deleted',
    assigned_therapist: null,
    assignedTherapist: null,
    updatedAt: new Date().toISOString(),
  });

  // Clear cache
  clearCache(`patient_${req.params.id}`);
  clearCache('patients');

  res.json({ message: 'Patient archived successfully' });
});

// @desc    Get patient archive impact summary
// @route   GET /api/patients/:id/deletion-impact
// @access  Private/Admin
const getPatientDeletionImpact = asyncHandler(async (req, res) => {
  if (useSupabasePatientsRead()) {
    const patient = await userRepository.getPatientById(req.params.id);
    if (!patient) {
      res.status(404);
      throw new Error('Patient not found');
    }

    const patientIdentifiers = [req.params.id];
    if (patient.uid && typeof patient.uid === 'string') {
      patientIdentifiers.push(patient.uid);
    }
    const uniqueIds = [...new Set(patientIdentifiers)];

    const { count: appointmentCount = 0 } = await supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .in('patientId', uniqueIds);

    const { data: channels, error: channelsError } = await supabase.from('channels').select('members');
    if (channelsError) throw channelsError;

    let conversationCount = 0;
    (channels || []).forEach((ch) => {
      const members = ch.members || [];
      if (uniqueIds.some((id) => members.includes(id))) conversationCount += 1;
    });

    res.json({
      patientId: req.params.id,
      canArchive: appointmentCount === 0 && conversationCount === 0,
      dependencies: {
        appointments: appointmentCount,
        conversations: conversationCount,
      },
    });
    return;
  }

  const patientDoc = await db.collection('users').doc(req.params.id).get();
  if (!patientDoc.exists || patientDoc.data().role !== 'patient') {
    res.status(404);
    throw new Error('Patient not found');
  }

  const patientData = patientDoc.data();
  const patientIdentifiers = [req.params.id];
  if (patientData.uid && typeof patientData.uid === 'string') {
    patientIdentifiers.push(patientData.uid);
  }

  const appointmentChecks = await Promise.all(
    patientIdentifiers.map((identifier) =>
      db.collection('appointments').where('patientId', '==', identifier).get()
    )
  );
  const conversationChecks = await Promise.all(
    patientIdentifiers.map((identifier) =>
      db
        .collection('conversations')
        .where('members', 'array-contains', identifier)
        .get()
    )
  );

  const appointmentCount = appointmentChecks.reduce(
    (sum, snapshot) => sum + snapshot.size,
    0
  );
  const conversationCount = conversationChecks.reduce(
    (sum, snapshot) => sum + snapshot.size,
    0
  );

  res.json({
    patientId: req.params.id,
    canArchive: appointmentCount === 0 && conversationCount === 0,
    dependencies: {
      appointments: appointmentCount,
      conversations: conversationCount,
    },
  });
});

// @desc    Assign therapist to patient (optimized)
// @route   PUT /api/patients/:id/assign-therapist
// @access  Private/Admin
const assignTherapistToPatient = asyncHandler(async (req, res) => {
  const { therapistId } = req.body;

  const result = await db.runTransaction(async (transaction) => {
    const patientRef = db.collection('users').doc(req.params.id);
    const patientDoc = await transaction.get(patientRef);

    if (!patientDoc.exists || patientDoc.data().role !== 'patient') {
      throw new Error('Patient not found');
    }

    // Verify therapist exists (single read)
    const therapistRef = db.collection('users').doc(therapistId);
    const therapistDoc = await transaction.get(therapistRef);

    if (!therapistDoc.exists || therapistDoc.data().role !== 'professional') {
      throw new Error('Invalid therapist ID');
    }
    if (!therapistDoc.data().isVerified) {
      throw new Error(
        'Therapist must be verified before being assigned to patients.'
      );
    }

    // Update patient
    transaction.update(patientRef, {
      assigned_therapist: therapistId,
      assignedTherapist: therapistId,
      updatedAt: new Date().toISOString(),
    });

    const resultData = {
      ...patientDoc.data(),
      assigned_therapist: therapistId,
    };
    resultData.full_name = resultData.name;
    resultData.created_at = resultData.createdAt;
    resultData.updated_at = new Date().toISOString();

    return { id: patientDoc.id, ...resultData };
  });

  // Clear cache
  clearCache(`patient_${req.params.id}`);
  clearCache('patients');

  res.json(result);
});

// @desc    Flag patient (optimized)
// @route   PUT /api/patients/:id/flag
// @access  Private/Admin
const flagPatient = asyncHandler(async (req, res) => {
  const { flag } = req.body;

  const result = await db.runTransaction(async (transaction) => {
    const patientRef = db.collection('users').doc(req.params.id);
    const patientDoc = await transaction.get(patientRef);

    if (!patientDoc.exists || patientDoc.data().role !== 'patient') {
      throw new Error('Patient not found');
    }

    const currentFlags = patientDoc.data().flags || [];
    if (!currentFlags.includes(flag)) {
      transaction.update(patientRef, {
        flags: [...currentFlags, flag],
        updatedAt: new Date().toISOString(),
      });
    }

    const resultData = { ...patientDoc.data(), flags: [...currentFlags, flag] };
    resultData.full_name = resultData.name;
    resultData.created_at = resultData.createdAt;
    resultData.updated_at = new Date().toISOString();

    return { id: patientDoc.id, ...resultData };
  });

  // Clear cache
  clearCache(`patient_${req.params.id}`);
  clearCache('patients');

  res.json(result);
});

// @desc    Upload document for patient (optimized)
// @route   PUT /api/patients/:id/documents
// @access  Private/Admin
const uploadPatientDocument = asyncHandler(async (req, res) => {
  const { documentUrl } = req.body;

  const result = await db.runTransaction(async (transaction) => {
    const patientRef = db.collection('users').doc(req.params.id);
    const patientDoc = await transaction.get(patientRef);

    if (!patientDoc.exists || patientDoc.data().role !== 'patient') {
      throw new Error('Patient not found');
    }

    const currentDocuments = patientDoc.data().documents || [];
    transaction.update(patientRef, {
      documents: [...currentDocuments, documentUrl],
      updatedAt: new Date().toISOString(),
    });

    const resultData = {
      ...patientDoc.data(),
      documents: [...currentDocuments, documentUrl],
    };
    resultData.full_name = resultData.name;
    resultData.created_at = resultData.createdAt;
    resultData.updated_at = new Date().toISOString();

    return { id: patientDoc.id, ...resultData };
  });

  // Clear cache
  clearCache(`patient_${req.params.id}`);
  clearCache('patients');

  res.json(result);
});

// @desc    Get patients summary (minimal data for dashboards)
// @route   GET /api/patients/summary
// @access  Private/Admin
const getPatientsSummary = asyncHandler(async (req, res) => {
  const cacheKey = 'patients_summary';

  const fetchSummary = async () => {
    return userRepository.getPatientsSummary();
  };

  const summary = await getCachedData(cacheKey, fetchSummary, 10 * 60 * 1000); // Cache for 10 minutes
  res.json(summary);
});

// @desc    Batch update patients
// @route   PUT /api/patients/batch-update
// @access  Private/Admin
const batchUpdatePatients = asyncHandler(async (req, res) => {
  const { patientIds, updateData } = req.body;

  if (!patientIds || !Array.isArray(patientIds) || patientIds.length === 0) {
    res.status(400);
    throw new Error('Patient IDs array is required');
  }

  const batch = db.batch();
  const timestamp = new Date().toISOString();

  for (const patientId of patientIds) {
    const patientRef = db.collection('users').doc(patientId);
    batch.update(patientRef, {
      ...updateData,
      updatedAt: timestamp,
    });
  }

  await batch.commit();

  // Clear cache
  clearCache('patients');

  res.json({
    message: `Successfully updated ${patientIds.length} patients`,
    updatedCount: patientIds.length,
  });
});

// @desc    Search patients
// @route   GET /api/patients/search
// @access  Private/Admin
const searchPatients = asyncHandler(async (req, res) => {
  const {
    searchTerm,
    filters = {},
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 20,
  } = req.query;

  if (useSupabasePatientsRead()) {
    const offset = (Number.parseInt(String(page), 10) - 1) * Number.parseInt(String(limit), 10);
    const safeLimit = Number.parseInt(String(limit), 10);
    const sortColumn = ['createdAt', 'updatedAt', 'name'].includes(String(sortBy)) ? sortBy : 'createdAt';
    const ascending = sortOrder === 'asc';

    let query = supabase.from('users').select('*').eq('role', 'patient');

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        if (key === 'isProfileComplete') {
          query = query.eq(key, value === 'true');
        } else if (key === 'hasFlags' && value === 'true') {
          query = query.not('flags', 'is', null);
        } else {
          query = query.eq(key, value);
        }
      }
    });

    query = query.order(sortColumn, { ascending }).range(offset, offset + safeLimit - 1);

    const { data: rows, error } = await query;
    if (error) {
      console.error('Error fetching patients for search:', error);
      return res.json({
        patients: [],
        pagination: {
          page: Number.parseInt(String(page), 10),
          limit: safeLimit,
          total: 0,
        },
      });
    }

    let patients = (rows || []).map((row) => {
      const data = { id: row.firebase_id || row.id, ...row };
      data.full_name = data.name;
      data.created_at = data.createdAt;
      data.updated_at = data.updatedAt;
      return data;
    });

    if (searchTerm) {
      const term = String(searchTerm).toLowerCase();
      patients = patients.filter(
        (patient) =>
          patient.name?.toLowerCase().includes(term) ||
          patient.email?.toLowerCase().includes(term) ||
          String(patient.concerns || '')
            .toLowerCase()
            .includes(term)
      );
    }

    return res.json({
      patients,
      pagination: {
        page: Number.parseInt(String(page), 10),
        limit: safeLimit,
        total: patients.length,
      },
    });
  }

  let query = db.collection('users').where('role', '==', 'patient');

  // Apply filters
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (key === 'isProfileComplete') {
        query = query.where(key, '==', value === 'true');
      } else if (key === 'hasFlags') {
        if (value === 'true') {
          query = query.where('flags', '!=', null);
        }
      } else {
        query = query.where(key, '==', value);
      }
    }
  });

  // Add sorting
  query = query.orderBy(sortBy, sortOrder);

  // Add pagination
  const offset = (Number.parseInt(page) - 1) * Number.parseInt(limit);
  if (offset > 0) {
    query = query.offset(offset);
  }
  query = query.limit(Number.parseInt(limit));

  const snapshot = await query.get().catch((e) => {
    console.error('Error fetching patients for search:', e);
    return null;
  });
  let patients = [];

  if (snapshot && snapshot.docs) {
    snapshot.docs.forEach((doc) => {
      const data = { id: doc.id, ...doc.data() };
      // Map fields for compatibility
      data.full_name = data.name;
      data.created_at = data.createdAt;
      data.updated_at = data.updatedAt;
      patients.push(data);
    });
  }

  // Client-side search if search term provided
  if (searchTerm) {
    const term = searchTerm.toLowerCase();
    patients = patients.filter(
      (patient) =>
        patient.name?.toLowerCase().includes(term) ||
        patient.email?.toLowerCase().includes(term) ||
        patient.concerns?.toLowerCase().includes(term)
    );
  }

  res.json({
    patients,
    pagination: {
      page: Number.parseInt(page),
      limit: Number.parseInt(limit),
      total: patients.length,
    },
  });
});

// @desc    Get patient analytics
// @route   GET /api/patients/analytics
// @access  Private/Admin
const getPatientAnalytics = asyncHandler(async (req, res) => {
  const cacheKey = 'patients_analytics';

  const fetchAnalytics = async () => {
    if (useSupabasePatientsRead()) {
      const { data: rows, error } = await supabase.from('users').select('*').eq('role', 'patient');
      if (error) throw error;

      const analytics = {
        totalPatients: 0,
        profileCompletion: { complete: 0, incomplete: 0 },
        genderDistribution: {},
        ageGroups: {},
        flaggedPatients: 0,
        assignedTherapists: 0,
        recentRegistrations: 0,
      };

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      (rows || []).forEach((data) => {
        analytics.totalPatients += 1;

        if (data.isProfileComplete) analytics.profileCompletion.complete += 1;
        else analytics.profileCompletion.incomplete += 1;

        const gender = data.gender || 'Not specified';
        analytics.genderDistribution[gender] = (analytics.genderDistribution[gender] || 0) + 1;

        if (data.age) {
          const ageGroup =
            data.age < 18
              ? 'Under 18'
              : data.age < 30
                ? '18-29'
                : data.age < 50
                  ? '30-49'
                  : data.age < 65
                    ? '50-64'
                    : '65+';
          analytics.ageGroups[ageGroup] = (analytics.ageGroups[ageGroup] || 0) + 1;
        }

        if (data.flags && data.flags.length > 0) analytics.flaggedPatients += 1;
        if (data.assigned_therapist) analytics.assignedTherapists += 1;

        const created = data.createdAt ? new Date(data.createdAt) : null;
        if (created && !Number.isNaN(created.getTime()) && created > thirtyDaysAgo) {
          analytics.recentRegistrations += 1;
        }
      });

      return analytics;
    }

    const patientsQuery = db.collection('users').where('role', '==', 'patient');
    const snapshot = await patientsQuery.get();

    const analytics = {
      totalPatients: 0,
      profileCompletion: { complete: 0, incomplete: 0 },
      genderDistribution: {},
      ageGroups: {},
      flaggedPatients: 0,
      assignedTherapists: 0,
      recentRegistrations: 0,
    };

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    snapshot.forEach((doc) => {
      const data = doc.data();
      analytics.totalPatients++;

      // Profile completion
      if (data.isProfileComplete) {
        analytics.profileCompletion.complete++;
      } else {
        analytics.profileCompletion.incomplete++;
      }

      // Gender distribution
      const gender = data.gender || 'Not specified';
      analytics.genderDistribution[gender] =
        (analytics.genderDistribution[gender] || 0) + 1;

      // Age groups
      if (data.age) {
        const ageGroup =
          data.age < 18
            ? 'Under 18'
            : data.age < 30
            ? '18-29'
            : data.age < 50
            ? '30-49'
            : data.age < 65
            ? '50-64'
            : '65+';
        analytics.ageGroups[ageGroup] =
          (analytics.ageGroups[ageGroup] || 0) + 1;
      }

      // Flagged patients
      if (data.flags && data.flags.length > 0) {
        analytics.flaggedPatients++;
      }

      // Assigned therapists
      if (data.assigned_therapist) {
        analytics.assignedTherapists++;
      }

      // Recent registrations
      if (data.createdAt && new Date(data.createdAt) > thirtyDaysAgo) {
        analytics.recentRegistrations++;
      }
    });

    return analytics;
  };

  const analytics = await getCachedData(
    cacheKey,
    fetchAnalytics,
    15 * 60 * 1000
  ); // Cache for 15 minutes
  res.json(analytics);
});

export {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
  assignTherapistToPatient,
  flagPatient,
  uploadPatientDocument,
  getPatientsSummary,
  batchUpdatePatients,
  searchPatients,
  getPatientAnalytics,
  getPatientDeletionImpact,
};
