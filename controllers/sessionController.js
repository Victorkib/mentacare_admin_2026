// Sessions are backed by appointments; reads follow DATA_READ_SOURCE (repository).
import asyncHandler from '../middleware/asyncHandler.js';
import { appointmentRepository } from '../repositories/appointmentRepository.js';

const sessionPayload = (id, data) => ({
  _id: id,
  id,
  patientId: data.patientId,
  professionalId: data.professionalId,
  patient: {
    id: data.patientId || '',
    name: data.patientName || 'Unknown Patient',
    email: data.patientEmail || '',
  },
  therapist: {
    id: data.professionalId || '',
    full_name: data.professionalName || 'Unknown Therapist',
    name: data.professionalName || 'Unknown Therapist',
    email: data.professionalEmail || '',
  },
  patientName: data.patientName,
  professionalName: data.professionalName,
  datetime: data.scheduledFor,
  scheduledFor: data.scheduledFor,
  duration: data.duration || 60,
  notes: data.notes || '',
  attachments: Array.isArray(data.attachments) ? data.attachments : [],
  status: data.status || 'pending',
  cancellationReason: data.cancellationReason,
  cancelledAt: data.cancelledAt,
  createdAt: data.createdAt,
  attendance_marked: data.status === 'completed',
  created_at: data.createdAt,
  updated_at: data.updatedAt,
});

const transformAppointmentRecord = (record) => {
  if (!record) return null;
  const { id, ...rest } = record;
  return sessionPayload(id, rest);
};

// Cache
const cache = new Map();
const CACHE_TTL = 3 * 60 * 1000;

const getCachedData = (key) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) return cached.data;
  return null;
};
const setCachedData = (key, data) => {
  cache.set(key, { data, timestamp: Date.now() });
};

// @desc    Get all sessions (reads from appointments)
// @route   GET /api/sessions
// @access  Private/Admin
const getSessions = asyncHandler(async (req, res) => {
  const cacheKey = `sessions_${JSON.stringify(req.query)}`;
  const cachedResult = getCachedData(cacheKey);

  if (cachedResult) return res.json(cachedResult);

  const pageSize = Number(req.query.pageSize) || 10;
  const { status, patientId, professionalId } = req.query;

  const statusFilter = status && status !== 'all' ? status : null;

  const { appointments } = await appointmentRepository.list({
    pageSize,
    lastDocId: null,
    status: statusFilter,
    patientId: patientId || null,
    professionalId: professionalId || null,
    startDate: null,
    endDate: null,
  });

  const sessions = appointments.map((row) => transformAppointmentRecord(row)).filter(Boolean);

  const result = { sessions, page: 1, pages: 1 };
  setCachedData(cacheKey, result);
  res.json(result);
});

// @desc    Get session by ID
// @route   GET /api/sessions/:id
// @access  Private/Admin
const getSessionById = asyncHandler(async (req, res) => {
  const record = await appointmentRepository.getById(req.params.id);
  if (!record) {
    res.status(404);
    throw new Error('Session not found');
  }
  res.json(transformAppointmentRecord(record));
});

// @desc    Create a session — disabled (appointments created via mobile app only)
// @route   POST /api/sessions
// @access  Private/Admin
const createSession = asyncHandler(async (req, res) => {
  res.status(405).json({
    success: false,
    message:
      'Appointments can only be created through the mobile app. Use /api/appointments for admin management.',
  });
});

// @desc    Update session
// @route   PUT /api/sessions/:id
// @access  Private/Admin
const updateSession = asyncHandler(async (req, res) => {
  const { datetime, duration, notes, status } = req.body;
  const updateData = { updatedAt: new Date().toISOString() };

  if (datetime) updateData.scheduledFor = datetime;
  if (duration) updateData.duration = duration;
  if (notes !== undefined) updateData.notes = notes;
  if (status) updateData.status = status;

  await appointmentRepository.updateFields(req.params.id, updateData);
  const updated = await appointmentRepository.getById(req.params.id);
  if (!updated) {
    res.status(404);
    throw new Error('Session not found');
  }
  res.json(transformAppointmentRecord(updated));
});

// @desc    Delete session
// @route   DELETE /api/sessions/:id
// @access  Private/Admin
const deleteSession = asyncHandler(async (req, res) => {
  const existing = await appointmentRepository.getById(req.params.id);
  if (!existing) {
    res.status(404);
    throw new Error('Session not found');
  }
  await appointmentRepository.deleteById(req.params.id);
  res.json({ message: 'Session removed' });
});

// @desc    Attach session notes/documents
// @route   PUT /api/sessions/:id/notes-attachments
// @access  Private/Admin
const attachSessionNotesAndDocuments = asyncHandler(async (req, res) => {
  const { notes } = req.body;
  if (notes !== undefined) {
    await appointmentRepository.updateFields(req.params.id, {
      notes,
      updatedAt: new Date().toISOString(),
    });
  }
  const updated = await appointmentRepository.getById(req.params.id);
  if (!updated) {
    res.status(404);
    throw new Error('Session not found');
  }
  res.json(transformAppointmentRecord(updated));
});

// @desc    Mark session attendance
// @route   PUT /api/sessions/:id/mark-attendance
// @access  Private/Admin
const markSessionAttendance = asyncHandler(async (req, res) => {
  const { attended } = req.body;
  const status = attended ? 'completed' : 'missed';
  await appointmentRepository.updateFields(req.params.id, {
    status,
    updatedAt: new Date().toISOString(),
  });
  const updated = await appointmentRepository.getById(req.params.id);
  if (!updated) {
    res.status(404);
    throw new Error('Session not found');
  }
  res.json(transformAppointmentRecord(updated));
});

// @desc    Cancel or Reschedule Session
// @route   PUT /api/sessions/:id/status
// @access  Private/Admin
const updateSessionStatus = asyncHandler(async (req, res) => {
  const { status, newDatetime } = req.body;
  const updateData = { status, updatedAt: new Date().toISOString() };
  if (status === 'rescheduled' && newDatetime) updateData.scheduledFor = newDatetime;
  if (status === 'cancelled') updateData.cancelledAt = new Date().toISOString();

  await appointmentRepository.updateFields(req.params.id, updateData);
  const updated = await appointmentRepository.getById(req.params.id);
  if (!updated) {
    res.status(404);
    throw new Error('Session not found');
  }
  res.json(transformAppointmentRecord(updated));
});

export {
  createSession,
  getSessions,
  getSessionById,
  updateSession,
  deleteSession,
  attachSessionNotesAndDocuments,
  markSessionAttendance,
  updateSessionStatus,
};
