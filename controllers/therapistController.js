import asyncHandler from '../middleware/asyncHandler.js';
import { db } from '../config/firebase.js';
import { FieldValue } from 'firebase-admin/firestore';
import { userRepository } from '../repositories/userRepository.js';

// Cache for frequently accessed data
const cache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Helper function to get cached data
const getCachedData = (key) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }
  return null;
};

// Helper function to set cached data
const setCachedData = (key, data) => {
  cache.set(key, { data, timestamp: Date.now() });
};

const normalizeOptionalString = (value) =>
  typeof value === 'string' ? value.trim() : value;

const isValidEmail = (value) =>
  typeof value === 'string' &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

const validateTherapistPayload = (payload, { partial = false } = {}) => {
  const errors = [];
  const allowedFields = [
    'uid',
    'name',
    'email',
    'title',
    'specialization',
    'bio',
    'experience',
    'education',
    'certifications',
    'availability',
    'notificationSettings',
    'identificationCard',
    'isVerified',
    'isProfileComplete',
    'maxPatients',
    'rating',
  ];

  Object.keys(payload).forEach((field) => {
    if (!allowedFields.includes(field)) {
      errors.push(`Field '${field}' is not allowed in therapist payload`);
    }
  });

  const name = normalizeOptionalString(payload.name);
  const email = normalizeOptionalString(payload.email);
  const title = normalizeOptionalString(payload.title);
  const specialization = normalizeOptionalString(payload.specialization);
  const bio = normalizeOptionalString(payload.bio);

  if (!partial && !name) errors.push('Name is required');
  if (!partial && !email) errors.push('Email is required');
  if (!partial && !specialization) errors.push('Specialization is required');
  if (email && !isValidEmail(email)) errors.push('Valid email is required');

  if (
    payload.experience !== undefined &&
    (!Number.isInteger(payload.experience) || payload.experience < 0)
  ) {
    errors.push('Experience must be a non-negative integer');
  }
  if (
    payload.maxPatients !== undefined &&
    (!Number.isInteger(payload.maxPatients) || payload.maxPatients < 1)
  ) {
    errors.push('maxPatients must be an integer greater than 0');
  }
  if (
    payload.rating !== undefined &&
    (typeof payload.rating !== 'number' || payload.rating < 0 || payload.rating > 5)
  ) {
    errors.push('rating must be a number between 0 and 5');
  }

  if (payload.education !== undefined && !Array.isArray(payload.education)) {
    errors.push('education must be an array');
  }
  if (
    Array.isArray(payload.education) &&
    payload.education.some(
      (entry) =>
        !entry ||
        typeof entry !== 'object' ||
        !normalizeOptionalString(entry.degree) ||
        !normalizeOptionalString(entry.institution) ||
        !normalizeOptionalString(entry.year)
    )
  ) {
    errors.push('Each education entry must include degree, institution and year');
  }

  if (
    payload.certifications !== undefined &&
    !Array.isArray(payload.certifications)
  ) {
    errors.push('certifications must be an array');
  }
  if (
    Array.isArray(payload.certifications) &&
    payload.certifications.some(
      (entry) =>
        !entry ||
        typeof entry !== 'object' ||
        !normalizeOptionalString(entry.name) ||
        !normalizeOptionalString(entry.issuer) ||
        !normalizeOptionalString(entry.year)
    )
  ) {
    errors.push('Each certification must include name, issuer and year');
  }

  if (
    payload.identificationCard !== undefined &&
    (typeof payload.identificationCard !== 'object' || !payload.identificationCard)
  ) {
    errors.push('identificationCard must be an object');
  }

  return {
    errors,
    normalized: {
      ...payload,
      name,
      email: email ? email.toLowerCase() : email,
      title,
      specialization,
      bio,
    },
  };
};

// Helper function to transform therapist data
const transformTherapistData = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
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
  };
};

// Get all therapists with advanced filtering and pagination
const getTherapists = asyncHandler(async (req, res) => {
  const {
    pageSize = 15,
    lastDocId = null,
    keyword = '',
    specialization = '',
    isVerified = '',
    isProfileComplete = '',
    experience = '',
  } = req.query;

  const cacheKey = `therapists_${JSON.stringify(req.query)}`;
  const cachedResult = getCachedData(cacheKey);

  if (cachedResult && !lastDocId) {
    return res.json({
      success: true,
      data: cachedResult,
    });
  }

  try {
    const result = await userRepository.listTherapists({
      pageSize: Number.parseInt(pageSize),
      lastDocId,
      keyword,
      specialization,
      isVerified,
      isProfileComplete,
      experience,
    });

    // Cache the result if it's the first page
    if (!lastDocId) {
      setCachedData(cacheKey, result);
    }

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error fetching therapists:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch therapists',
      error: error.message,
    });
  }
});

// Get therapists summary with analytics
const getTherapistsSummary = asyncHandler(async (req, res) => {
  const cacheKey = 'therapists_summary';
  const cachedResult = getCachedData(cacheKey);

  if (cachedResult) {
    return res.json({
      success: true,
      data: cachedResult,
    });
  }

  try {
    const summary = await userRepository.getTherapistsSummary();

    setCachedData(cacheKey, summary);

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Error fetching therapists summary:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch therapists summary',
      error: error.message,
    });
  }
});

// Get single therapist with detailed information
const getTherapistById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  try {
    const therapistData = await userRepository.getTherapistById(id);
    if (!therapistData) {
      return res.status(404).json({
        success: false,
        message: 'Therapist not found',
      });
    }

    // Get assigned patients information efficiently
    const assignmentKeys = [therapistData.id];
    if (therapistData.uid && typeof therapistData.uid === 'string') {
      assignmentKeys.push(therapistData.uid);
    }
    const patientSnapshots = await Promise.all(
      assignmentKeys.map((assignmentKey) =>
        db
          .collection('users')
          .where('role', '==', 'patient')
          .where('assigned_therapist', '==', assignmentKey)
          .select('name', 'email', 'createdAt', 'phone')
          .limit(20)
          .get()
          .catch((e) => {
            console.error('Error fetching assigned patients for therapist:', e);
            return null;
          })
      )
    );
    const mergedPatients = new Map();
    patientSnapshots.forEach((snapshot) => {
      if (!snapshot || !snapshot.docs) return;
      snapshot.docs.forEach((doc) => {
        if (mergedPatients.has(doc.id)) return;
        mergedPatients.set(doc.id, { id: doc.id, ...doc.data() });
      });
    });
    const assignedPatientsInfo = Array.from(mergedPatients.values());

    therapistData.assignedPatientsCount = assignedPatientsInfo.length;
    therapistData.assignedPatientsInfo = assignedPatientsInfo;

    res.json({
      success: true,
      data: therapistData,
    });
  } catch (error) {
    console.error('Error fetching therapist:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch therapist',
      error: error.message,
    });
  }
});

// Create therapist
const createTherapist = asyncHandler(async (req, res) => {
  const { errors, normalized } = validateTherapistPayload(req.body);
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
    });
  }

  const {
    uid,
    name,
    email,
    title,
    specialization,
    bio,
    experience,
    education,
    certifications,
    availability,
    notificationSettings,
    identificationCard,
    maxPatients,
    rating,
  } = normalized;

  try {
    // Check if email already exists
    const existingUser = await db
      .collection('users')
      .where('email', '==', email)
      .get();
    if (!existingUser.empty) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
      });
    }

    // Check if uid already exists
    if (uid) {
      const existingUid = await db
        .collection('users')
        .where('uid', '==', uid)
        .get();
      if (!existingUid.empty) {
        return res.status(400).json({
          success: false,
          message: 'UID already exists',
        });
      }
    }

    const therapistData = {
      uid: uid || `therapist_${Date.now()}`,
      name,
      email,
      title: title || '',
      specialization,
      bio: bio || '',
      experience: experience || 0,
      education: education || [],
      certifications: certifications || [],
      identificationCard: identificationCard || null,
      maxPatients: maxPatients || 20,
      rating: rating || 0,
      availability: availability || {},
      notificationSettings: notificationSettings || {
        appointments: true,
        email: true,
        marketing: false,
        messages: true,
        push: true,
        reminders: true,
        updates: true,
      },
      role: 'professional',
      isVerified: false,
      isProfileComplete: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastAvailabilityUpdate: new Date().toISOString(),
    };

    const docRef = await db.collection('users').add(therapistData);
    const createdTherapist = await docRef.get();

    // Clear cache
    cache.clear();

    res.status(201).json({
      success: true,
      message: 'Therapist created successfully',
      data: transformTherapistData(createdTherapist),
    });
  } catch (error) {
    console.error('Error creating therapist:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create therapist',
      error: error.message,
    });
  }
});

// Update therapist
const updateTherapist = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { errors, normalized } = validateTherapistPayload(req.body, {
    partial: true,
  });
  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: errors.join('; '),
    });
  }
  const updateData = { ...normalized };

  try {
    const therapistRef = db.collection('users').doc(id);
    const therapistDoc = await therapistRef.get();

    if (!therapistDoc.exists || therapistDoc.data().role !== 'professional') {
      return res.status(404).json({
        success: false,
        message: 'Therapist not found',
      });
    }

    // Remove undefined values and add timestamp
    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    updateData.updatedAt = new Date().toISOString();

    // Update availability timestamp if availability is being updated
    if (updateData.availability) {
      updateData.lastAvailabilityUpdate = new Date().toISOString();
    }

    await therapistRef.update(updateData);

    const updatedDoc = await therapistRef.get();

    // Clear cache
    cache.clear();

    res.json({
      success: true,
      message: 'Therapist updated successfully',
      data: transformTherapistData(updatedDoc),
    });
  } catch (error) {
    console.error('Error updating therapist:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update therapist',
      error: error.message,
    });
  }
});

// Delete therapist
const deleteTherapist = asyncHandler(async (req, res) => {
  const { id } = req.params;

  try {
    const therapistRef = db.collection('users').doc(id);
    const therapistDoc = await therapistRef.get();

    if (!therapistDoc.exists || therapistDoc.data().role !== 'professional') {
      return res.status(404).json({
        success: false,
        message: 'Therapist not found',
      });
    }

    const therapistData = therapistDoc.data();

    // Check if therapist has assigned patients
    const assignmentKeys = [id];
    if (therapistData.uid && typeof therapistData.uid === 'string') {
      assignmentKeys.push(therapistData.uid);
    }
    const patientAssignmentChecks = await Promise.all(
      assignmentKeys.map((assignmentKey) =>
        db
          .collection('users')
          .where('role', '==', 'patient')
          .where('assigned_therapist', '==', assignmentKey)
          .limit(1)
          .get()
      )
    );

    if (patientAssignmentChecks.some((snapshot) => !snapshot.empty)) {
      return res.status(400).json({
        success: false,
        message:
          'Cannot delete therapist with assigned patients. Please reassign patients first.',
      });
    }

    const therapistIdentifiers = [id];
    if (therapistData.uid && typeof therapistData.uid === 'string') {
      therapistIdentifiers.push(therapistData.uid);
    }

    const appointmentChecks = await Promise.all(
      therapistIdentifiers.map((identifier) =>
        db
          .collection('appointments')
          .where('professionalId', '==', identifier)
          .limit(1)
          .get()
      )
    );
    if (appointmentChecks.some((snapshot) => !snapshot.empty)) {
      return res.status(409).json({
        success: false,
        message:
          'Cannot delete therapist with appointment history. Reassign or close dependent appointments first.',
      });
    }

    await therapistRef.update({
      deletedAt: new Date().toISOString(),
      deletedBy: req.user?._id || null,
      role: 'professional_deleted',
      status: 'deleted',
      updatedAt: new Date().toISOString(),
    });

    // Clear cache
    cache.clear();

    res.json({
      success: true,
      message: 'Therapist archived successfully',
    });
  } catch (error) {
    console.error('Error deleting therapist:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete therapist',
      error: error.message,
    });
  }
});

// Assign patients to therapist
const assignPatientsToTherapist = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { patientIds, replaceExisting = false } = req.body;

  try {
    const therapistRef = db.collection('users').doc(id);
    const therapistDoc = await therapistRef.get();

    if (!therapistDoc.exists || therapistDoc.data().role !== 'professional') {
      return res.status(404).json({
        success: false,
        message: 'Therapist not found',
      });
    }

    const therapistData = therapistDoc.data();
    if (!therapistData.isVerified) {
      return res.status(400).json({
        success: false,
        message:
          'Therapist must be verified before being assigned to patients.',
      });
    }
    const assignmentKeys = [id];
    if (therapistData.uid && typeof therapistData.uid === 'string') {
      assignmentKeys.push(therapistData.uid);
    }

    // Use batch for efficient updates
    const batch = db.batch();

    // Optional replacement mode: unassign current caseload first.
    if (replaceExisting) {
      const currentPatientSnapshots = await Promise.all(
        assignmentKeys.map((assignmentKey) =>
          db
            .collection('users')
            .where('role', '==', 'patient')
            .where('assigned_therapist', '==', assignmentKey)
            .get()
            .catch((e) => {
              console.error('Error fetching current patients for assignment:', e);
              return null;
            })
        )
      );
      const currentPatientDocs = new Map();
      currentPatientSnapshots.forEach((snapshot) => {
        if (!snapshot || !snapshot.docs) return;
        snapshot.docs.forEach((doc) => currentPatientDocs.set(doc.id, doc));
      });

      currentPatientDocs.forEach((doc) => {
        batch.update(doc.ref, {
          assigned_therapist: FieldValue.delete(),
          assignedTherapist: FieldValue.delete(),
          assignedTherapistInfo: FieldValue.delete(),
          updatedAt: new Date().toISOString(),
        });
      });
    }

    // Then assign new patients
    if (patientIds && patientIds.length > 0) {
      for (const patientId of patientIds) {
        const patientRef = db.collection('users').doc(patientId);
        batch.update(patientRef, {
          assigned_therapist: id,
          assignedTherapist: id,
          assignedTherapistInfo: {
            id,
            uid: therapistData.uid,
            name: therapistData.name,
            email: therapistData.email,
            title: therapistData.title,
            specialization: therapistData.specialization,
          },
          updatedAt: new Date().toISOString(),
        });
      }
    }

    // Update therapist's updated timestamp
    batch.update(therapistRef, {
      updatedAt: new Date().toISOString(),
    });

    await batch.commit();

    // Clear cache
    cache.clear();

    res.json({
      success: true,
      message:
        replaceExisting
          ? `Successfully replaced therapist assignments for ${patientIds?.length || 0} patients`
          : `Successfully assigned ${patientIds?.length || 0} patients`,
      assignedCount: patientIds?.length || 0,
      replaceExisting: !!replaceExisting,
    });
  } catch (error) {
    console.error('Error assigning patients:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assign patients',
      error: error.message,
    });
  }
});

// Update therapist availability
const updateTherapistAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { availability } = req.body;

  try {
    const therapistRef = db.collection('users').doc(id);
    const therapistDoc = await therapistRef.get();

    if (!therapistDoc.exists || therapistDoc.data().role !== 'professional') {
      return res.status(404).json({
        success: false,
        message: 'Therapist not found',
      });
    }

    await therapistRef.update({
      availability,
      lastAvailabilityUpdate: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Clear cache
    cache.clear();

    res.json({
      success: true,
      message: 'Availability updated successfully',
    });
  } catch (error) {
    console.error('Error updating availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update availability',
      error: error.message,
    });
  }
});

// Batch update therapists
const batchUpdateTherapists = asyncHandler(async (req, res) => {
  const { therapistIds, updateData } = req.body;

  if (
    !therapistIds ||
    !Array.isArray(therapistIds) ||
    therapistIds.length === 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid therapist IDs provided',
    });
  }

  try {
    const batch = db.batch();

    // Remove undefined values and add timestamp
    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    updateData.updatedAt = new Date().toISOString();

    therapistIds.forEach((therapistId) => {
      const therapistRef = db.collection('users').doc(therapistId);
      batch.update(therapistRef, updateData);
    });

    await batch.commit();

    // Clear cache
    cache.clear();

    res.json({
      success: true,
      message: `Successfully updated ${therapistIds.length} therapists`,
    });
  } catch (error) {
    console.error('Error batch updating therapists:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update therapists',
      error: error.message,
    });
  }
});

// Get therapist specializations (for filters)
const getTherapistSpecializations = asyncHandler(async (req, res) => {
  const cacheKey = 'therapist_specializations';
  const cachedResult = getCachedData(cacheKey);

  if (cachedResult) {
    return res.json({
      success: true,
      data: cachedResult,
    });
  }

  try {
    const result = await userRepository.getTherapistSpecializations();
    setCachedData(cacheKey, result);

    res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Error fetching specializations:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch specializations',
      error: error.message,
    });
  }
});

export {
  getTherapists,
  getTherapistsSummary,
  getTherapistById,
  createTherapist,
  updateTherapist,
  deleteTherapist,
  assignPatientsToTherapist,
  updateTherapistAvailability,
  batchUpdateTherapists,
  getTherapistSpecializations,
};
