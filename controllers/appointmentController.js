import asyncHandler from '../middleware/asyncHandler.js';
import { appointmentRepository } from '../repositories/appointmentRepository.js';
import { PaymentService } from '../services/payment/PaymentService.js';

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

// Valid status transitions
const VALID_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

// @desc    Get all appointments with filters and pagination
// @route   GET /api/appointments
// @access  Private/Admin
const getAppointments = asyncHandler(async (req, res) => {
  const pageSize = Number(req.query.pageSize) || 10;
  const lastDocId = req.query.lastDocId;
  const { status, patientId, professionalId, startDate, endDate } = req.query;

  const cacheKey = `appointments_${pageSize}_${lastDocId || 'start'}_${status || ''}_${patientId || ''}_${professionalId || ''}_${startDate || ''}_${endDate || ''}`;

  const fetchAppointments = async () => {
    return appointmentRepository.list({
      pageSize,
      lastDocId,
      status,
      patientId,
      professionalId,
      startDate,
      endDate,
    });
  };

  const result = await getCachedData(cacheKey, fetchAppointments);
  res.json(result);
});

// @desc    Get appointment by ID
// @route   GET /api/appointments/:id
// @access  Private/Admin
const getAppointmentById = asyncHandler(async (req, res) => {
  const cacheKey = `appointment_${req.params.id}`;

  const fetchAppointment = async () => {
    const appointment = await appointmentRepository.getById(req.params.id);
    if (!appointment) {
      throw new Error('Appointment not found');
    }
    return appointment;
  };

  try {
    const appointment = await getCachedData(cacheKey, fetchAppointment);
    res.json(appointment);
  } catch (error) {
    res.status(404);
    throw new Error(error.message);
  }
});

// @desc    Update appointment
// @route   PUT /api/appointments/:id
// @access  Private/Admin
const updateAppointment = asyncHandler(async (req, res) => {
  const { status, notes, cancellationReason, scheduledFor, patientName, professionalName } = req.body;

  const current = await appointmentRepository.getById(req.params.id);
  if (!current) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  const updateData = { updatedAt: new Date().toISOString() };

  if (status !== undefined && status !== current.status) {
    const allowedTransitions = VALID_TRANSITIONS[current.status] || [];
    if (!allowedTransitions.includes(status)) {
      throw new Error(
        `Cannot transition from '${current.status}' to '${status}'. Allowed transitions: ${allowedTransitions.join(', ') || 'none'}`
      );
    }
    updateData.status = status;
  }

  if (notes !== undefined) updateData.notes = notes;
  if (cancellationReason !== undefined) updateData.cancellationReason = cancellationReason;
  if (scheduledFor !== undefined) updateData.scheduledFor = scheduledFor;
  if (patientName !== undefined) updateData.patientName = patientName;
  if (professionalName !== undefined) updateData.professionalName = professionalName;

  if (Object.keys(updateData).length > 1) {
    await appointmentRepository.updateFields(req.params.id, updateData);
  }

  clearCache(`appointment_${req.params.id}`);
  clearCache('appointments');
  clearCache('appointments_summary');

  res.json(await appointmentRepository.getById(req.params.id));
});

// @desc    Cancel appointment
// @route   PUT /api/appointments/:id/cancel
// @access  Private/Admin
const cancelAppointment = asyncHandler(async (req, res) => {
  const { cancellationReason } = req.body;

  const current = await appointmentRepository.getById(req.params.id);
  if (!current) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  if (current.status === 'completed') {
    throw new Error('Cannot cancel a completed appointment');
  }

  if (current.status === 'cancelled') {
    throw new Error('Appointment is already cancelled');
  }

  const now = new Date().toISOString();
  await appointmentRepository.updateFields(req.params.id, {
    status: 'cancelled',
    cancellationReason: cancellationReason || current.cancellationReason || '',
    cancelledAt: now,
    updatedAt: now,
  });

  clearCache(`appointment_${req.params.id}`);
  clearCache('appointments');
  clearCache('appointments_summary');

  res.json(await appointmentRepository.getById(req.params.id));
});

// @desc    Confirm appointment
// @route   PUT /api/appointments/:id/confirm
// @access  Private/Admin
const confirmAppointment = asyncHandler(async (req, res) => {
  const current = await appointmentRepository.getById(req.params.id);
  if (!current) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  if (current.status !== 'pending') {
    throw new Error(
      `Cannot confirm an appointment with status '${current.status}'. Only 'pending' appointments can be confirmed.`
    );
  }

  const now = new Date().toISOString();
  await appointmentRepository.updateFields(req.params.id, {
    status: 'confirmed',
    updatedAt: now,
  });

  clearCache(`appointment_${req.params.id}`);
  clearCache('appointments');
  clearCache('appointments_summary');

  res.json(await appointmentRepository.getById(req.params.id));
});

// @desc    Complete appointment
// @route   PUT /api/appointments/:id/complete
// @access  Private/Admin
const completeAppointment = asyncHandler(async (req, res) => {
  const { notes } = req.body;

  const current = await appointmentRepository.getById(req.params.id);
  if (!current) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  if (current.status !== 'confirmed') {
    throw new Error(
      `Cannot complete an appointment with status '${current.status}'. Only 'confirmed' appointments can be completed.`
    );
  }

  const now = new Date().toISOString();
  const updateData = {
    status: 'completed',
    updatedAt: now,
  };

  if (notes !== undefined) {
    updateData.notes = notes;
  }

  await appointmentRepository.updateFields(req.params.id, updateData);

  clearCache(`appointment_${req.params.id}`);
  clearCache('appointments');
  clearCache('appointments_summary');

  const completed = await appointmentRepository.getById(req.params.id);
  res.json(completed);
});

// @desc    Delete appointment (admin only, use carefully)
// @route   DELETE /api/appointments/:id
// @access  Private/Admin
const deleteAppointment = asyncHandler(async (req, res) => {
  const existing = await appointmentRepository.getById(req.params.id);
  if (!existing) {
    res.status(404);
    throw new Error('Appointment not found');
  }

  await appointmentRepository.deleteById(req.params.id);

  clearCache(`appointment_${req.params.id}`);
  clearCache('appointments');
  clearCache('appointments_summary');

  res.json({ message: 'Appointment removed' });
});

// @desc    Get appointments summary (counts by status, today, this week)
// @route   GET /api/appointments/summary
// @access  Private/Admin
const getAppointmentsSummary = asyncHandler(async (req, res) => {
  const cacheKey = 'appointments_summary';

  const fetchSummary = async () => {
    return appointmentRepository.summary();
  };

  const summary = await getCachedData(cacheKey, fetchSummary, CACHE_TTL);
  res.json(summary);
});

// @desc    Get appointments by professional ID
// @route   GET /api/appointments/professional/:professionalId
// @access  Private/Admin
const getAppointmentsByProfessional = asyncHandler(async (req, res) => {
  const { professionalId } = req.params;
  const { status } = req.query;
  const pageSize = Number(req.query.pageSize) || 10;
  const lastDocId = req.query.lastDocId;

  const cacheKey = `appointments_professional_${professionalId}_${status || 'all'}_${pageSize}_${lastDocId || 'start'}`;

  const fetchAppointments = async () => {
    const result = await appointmentRepository.list({
      pageSize,
      lastDocId,
      status,
      professionalId,
      patientId: null,
      startDate: null,
      endDate: null,
    });

    return {
      appointments: result.appointments,
      hasMore: result.hasMore,
      lastDocId: result.lastDocId,
      total: result.total,
      professionalId,
    };
  };

  const result = await getCachedData(cacheKey, fetchAppointments);
  res.json(result);
});

// @desc    Get appointments by patient ID (appointment history)
// @route   GET /api/appointments/patient/:patientId
// @access  Private/Admin
const getAppointmentsByPatient = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const pageSize = Number(req.query.pageSize) || 10;
  const lastDocId = req.query.lastDocId;

  const cacheKey = `appointments_patient_${patientId}_${pageSize}_${lastDocId || 'start'}`;

  const fetchAppointments = async () => {
    const result = await appointmentRepository.list({
      pageSize,
      lastDocId,
      status: null,
      patientId,
      professionalId: null,
      startDate: null,
      endDate: null,
    });

    return {
      appointments: result.appointments,
      hasMore: result.hasMore,
      lastDocId: result.lastDocId,
      total: result.total,
      patientId,
    };
  };

  const result = await getCachedData(cacheKey, fetchAppointments);
  res.json(result);
});

// @desc    Book an appointment and immediately fire an M-Pesa STK push to the patient
// @route   POST /api/appointments
// @access  Private — mobile patient JWT
const bookAppointment = asyncHandler(async (req, res) => {
  const {
    professionalId, scheduledFor, serviceType, sessionType, reason,
    notes, professionalName, patientName, patientEmail, professionalEmail,
  } = req.body;

  if (!professionalId || !scheduledFor || !serviceType || !sessionType || !reason) {
    res.status(400);
    throw new Error('professionalId, scheduledFor, serviceType, sessionType, and reason are required');
  }

  const patientId = req.mobileUser.id;

  const { appointment, payment } = await PaymentService.bookAndPay({
    professionalId, patientId, scheduledFor, serviceType, sessionType,
    reason, notes, professionalName, patientName, patientEmail, professionalEmail,
  });

  res.status(202).json({ appointment, payment });
});

export {
  getAppointments,
  getAppointmentById,
  updateAppointment,
  cancelAppointment,
  confirmAppointment,
  completeAppointment,
  deleteAppointment,
  getAppointmentsSummary,
  getAppointmentsByProfessional,
  getAppointmentsByPatient,
  bookAppointment,
};
