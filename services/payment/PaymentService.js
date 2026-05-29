import { supabase } from '../../config/supabase.js';
import { db } from '../../config/firebase.js';
import { paymentRepository } from '../../repositories/paymentRepository.js';
import { appointmentRepository } from '../../repositories/appointmentRepository.js';
import { getGateway } from './gateways/index.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

async function fetchPatientPhone(patientId) {
  const { data, error } = await supabase
    .from('users')
    .select('phone, name')
    .eq('id', patientId)
    .single();
  if (error || !data) throw new Error('Patient not found');
  if (!data.phone) {
    throw new Error(
      'Patient has no M-Pesa phone number on file. Please update your profile before paying.'
    );
  }
  return { phone: data.phone, name: data.name };
}

async function createPaymentNotification(patientId, appointmentId, amount) {
  try {
    await db.collection('notifications').add({
      userId:    patientId,
      title:     'Payment Due',
      body:      `Your therapy session is complete. Please pay KES ${Number(amount).toLocaleString()} to finalise your appointment.`,
      type:      'payment',
      read:      false,
      data:      { appointmentId, action: 'pay' },
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    // Notification failure must never block payment initiation
    console.error('[PaymentService] Could not create payment notification:', err.message);
  }
}

// ── PaymentService ────────────────────────────────────────────────────────────

export const PaymentService = {

  /**
   * Atomically books an appointment and fires the STK push to the patient.
   * Called from POST /api/appointments (mobileAuth — patient JWT).
   * Checks slot availability, fetches fee from service_rates, creates the appointment
   * as pending, creates the payment record, and fires the STK push.
   * On payment success the appointment is auto-confirmed; on failure it is cancelled.
   */
  async bookAndPay(appointmentData, provider = 'mpesa') {
    const {
      professionalId, patientId, scheduledFor,
      serviceType, sessionType, reason, notes,
      professionalName, patientName, patientEmail, professionalEmail,
    } = appointmentData;

    // 1. Slot availability check
    const { data: existing, error: slotErr } = await supabase
      .from('appointments')
      .select('id')
      .eq('professionalId', professionalId)
      .eq('scheduledFor', scheduledFor)
      .in('status', ['pending', 'confirmed'])
      .maybeSingle();

    if (slotErr) throw slotErr;
    if (existing) {
      const err = new Error('This time slot is no longer available');
      err.statusCode = 409;
      throw err;
    }

    // 2. Fetch session fee from service_rates — never trust the client amount
    const { data: rateRow, error: rateErr } = await supabase
      .from('service_rates')
      .select('amount')
      .eq('service_type', serviceType)
      .eq('session_mode', sessionType)
      .eq('isActive', true)
      .single();

    if (rateErr || !rateRow) {
      throw new Error(`No active rate for service_type=${serviceType} session_mode=${sessionType}`);
    }

    const sessionFee = rateRow.amount;

    // 3. Fetch patient phone for STK push
    const { phone } = await fetchPatientPhone(patientId);

    // 4. Create appointment as pending
    const appointment = await appointmentRepository.create({
      professionalId,
      patientId,
      scheduledFor,
      serviceType,
      sessionType,
      sessionFee,
      reason,
      notes: notes || null,
      professionalName:  professionalName  || null,
      patientName:       patientName       || null,
      patientEmail:      patientEmail      || null,
      professionalEmail: professionalEmail || null,
      status:    'pending',
      createdAt: new Date().toISOString(),
    });

    // 5. Create pending payment record
    const paymentRecord = await paymentRepository.create({
      appointmentId: appointment.id,
      patientId,
      amount:      sessionFee,
      currency:    'KES',
      status:      'pending',
      provider,
      phone,
      initiatedAt: new Date().toISOString(),
    });

    // 6. Fire STK push
    try {
      const gateway = getGateway(provider);
      const result  = await gateway.initiatePayment({
        amount:           sessionFee,
        phone,
        accountReference: `MENTA-${appointment.id.slice(0, 8).toUpperCase()}`,
        transactionDesc:  'Therapy Session',
      });

      const updatedPayment = await paymentRepository.updateById(paymentRecord.id, {
        checkoutRequestId: result.checkoutRequestId,
        merchantRequestId: result.merchantRequestId,
      });

      this._schedulePolling(paymentRecord.id, result.checkoutRequestId, provider, appointment.id).catch((err) =>
        console.error(`[PaymentService] Polling error for payment ${paymentRecord.id}:`, err.message)
      );

      return { appointment, payment: updatedPayment };
    } catch (err) {
      await paymentRepository.updateById(paymentRecord.id, { status: 'failed', resultDesc: err.message });
      await supabase.from('appointments').update({
        status: 'cancelled',
        cancellationReason: 'Payment initiation failed',
      }).eq('id', appointment.id);
      throw err;
    }
  },

  /**
   * Called automatically when a professional marks an appointment "completed".
   * Creates a pending payment record, fires the STK push, and notifies the patient.
   */
  async initiatePaymentForAppointment(appointmentId, provider = 'mpesa') {
    const { data: appointment, error: apptErr } = await supabase
      .from('appointments')
      .select('"patientId", "sessionFee", "serviceType", "sessionType"')
      .eq('id', appointmentId)
      .single();

    if (apptErr || !appointment) throw new Error('Appointment not found');
    if (!appointment.sessionFee) {
      throw new Error(
        'Appointment has no session fee — was a service type selected at booking time?'
      );
    }

    const { phone } = await fetchPatientPhone(appointment.patientId);

    // Create a pending record before calling the gateway so we have an audit trail
    // even if the gateway call fails.
    const paymentRecord = await paymentRepository.create({
      appointmentId,
      patientId: appointment.patientId,
      amount:    appointment.sessionFee,
      currency:  'KES',
      status:    'pending',
      provider,
      phone,
      initiatedAt: new Date().toISOString(),
    });

    try {
      const gateway = getGateway(provider);
      const result  = await gateway.initiatePayment({
        amount:           appointment.sessionFee,
        phone,
        accountReference: `MENTA-${appointmentId.slice(0, 8).toUpperCase()}`,
        transactionDesc:  'Therapy Session',
      });

      const updated = await paymentRepository.updateById(paymentRecord.id, {
        checkoutRequestId: result.checkoutRequestId,
        merchantRequestId: result.merchantRequestId,
      });

      await createPaymentNotification(appointment.patientId, appointmentId, appointment.sessionFee);

      // Schedule STK Push Query polling — async, never blocks the response
      this._schedulePolling(paymentRecord.id, result.checkoutRequestId, provider).catch((err) =>
        console.error(`[PaymentService] Polling error for payment ${paymentRecord.id}:`, err.message)
      );

      return updated;
    } catch (err) {
      await paymentRepository.updateById(paymentRecord.id, {
        status:     'failed',
        resultDesc: err.message,
      });
      throw err;
    }
  },

  /**
   * Handles the async callback from Safaricom after the patient confirms/dismisses payment.
   */
  async handleMpesaCallback(payload) {
    const gateway = getGateway('mpesa');
    const parsed  = gateway.parseCallback(payload);

    const payment = await paymentRepository.findByCheckoutRequestId(parsed.checkoutRequestId);
    if (!payment) {
      console.warn('[PaymentService] Callback for unknown checkoutRequestId:', parsed.checkoutRequestId);
      return null;
    }

    const patch = {
      resultCode: parsed.resultCode,
      resultDesc: parsed.resultDesc,
    };

    if (parsed.success) {
      patch.status               = 'paid';
      patch.mpesaReceiptNumber   = parsed.mpesaReceiptNumber;
      patch.providerTransactionId = parsed.mpesaReceiptNumber;
      patch.completedAt          = new Date().toISOString();
    } else {
      // ResultCode 1032 = cancelled by user; anything else = failed
      patch.status = parsed.resultCode === 1032 ? 'expired' : 'failed';
    }

    const updated = await paymentRepository.updateById(payment.id, patch);

    // Sync appointment status for pre-payment bookings (appointment is pending while payment is in flight)
    await this._setAppointmentTerminalStatus(
      payment.appointmentId,
      parsed.success ? 'confirmed' : 'cancelled',
      parsed.success ? null : 'Payment failed or cancelled'
    );

    return updated;
  },

  /**
   * Re-initiates an STK push for a failed/expired/outstanding payment.
   * Guards against duplicate pending pushes (Safaricom blocks concurrent requests to same number).
   */
  async retryPayment(appointmentId, provider = 'mpesa') {
    const latest = await paymentRepository.findLatestByAppointmentId(appointmentId);

    if (latest?.status === 'paid') {
      throw new Error('This appointment has already been paid.');
    }

    if (latest?.status === 'pending') {
      const ageMs = Date.now() - new Date(latest.initiatedAt).getTime();
      if (ageMs < 5 * 60 * 1000) {
        throw new Error(
          'A payment request is already in progress. Please wait a few minutes before retrying.'
        );
      }
      // Stale pending — expire it so we can issue a fresh one
      await paymentRepository.updateById(latest.id, { status: 'expired' });
    }

    return this.initiatePaymentForAppointment(appointmentId, provider);
  },

  async getPaymentStatus(appointmentId) {
    return paymentRepository.findLatestByAppointmentId(appointmentId);
  },

  /**
   * Updates appointment status only when it is still `pending` (pre-payment bookings).
   * Safe to call for legacy post-session payments — `completed` appointments are untouched.
   */
  async _setAppointmentTerminalStatus(appointmentId, status, cancellationReason = null) {
    if (!appointmentId) return;
    try {
      const { data: appt } = await supabase
        .from('appointments')
        .select('status')
        .eq('id', appointmentId)
        .single();
      if (appt?.status !== 'pending') return;
      const patch = { status };
      if (cancellationReason) patch.cancellationReason = cancellationReason;
      await supabase.from('appointments').update(patch).eq('id', appointmentId);
    } catch (err) {
      console.error(`[PaymentService] Could not set appointment ${appointmentId} to ${status}:`, err.message);
    }
  },

  /**
   * Polls the STK Push Query API at 15 s, 30 s, and 60 s after initiation.
   * Bails early if the callback already resolved the payment.
   * Marks the payment expired if all polls exhaust without a terminal result.
   * appointmentId is set for pre-payment bookings — auto-confirms or cancels the appointment.
   */
  async _schedulePolling(paymentId, checkoutRequestId, provider = 'mpesa', appointmentId = null) {
    // Delays between polls: 15 s → 15 s → 30 s = polls at 15 s / 30 s / 60 s from initiation
    const POLL_DELAYS      = [15_000, 15_000, 30_000];
    const TERMINAL_EXPIRED = new Set([1032, 1037]); // cancelled by user, prompt timed out
    const TERMINAL_FAILED  = new Set([2001]);        // wrong PIN

    for (const delay of POLL_DELAYS) {
      await new Promise((resolve) => setTimeout(resolve, delay));

      const current = await paymentRepository.findById(paymentId);
      if (!current || current.status === 'paid' || current.status === 'failed' || current.status === 'expired') {
        console.log(`[PaymentService] Poll bail-early — payment ${paymentId} already ${current?.status}`);
        return;
      }

      try {
        const gateway = getGateway(provider);
        const result  = await gateway.querySTKPush(checkoutRequestId);
        console.log(`[PaymentService] STK query ${checkoutRequestId}: code=${result.resultCode} desc="${result.resultDesc}"`);

        if (result.success) {
          await paymentRepository.updateById(paymentId, {
            status:      'paid',
            resultCode:  result.resultCode,
            resultDesc:  result.resultDesc,
            completedAt: new Date().toISOString(),
          });
          await this._setAppointmentTerminalStatus(appointmentId, 'confirmed');
          console.log(`[PaymentService] Payment ${paymentId} confirmed paid via STK query`);
          return;
        }

        if (TERMINAL_EXPIRED.has(result.resultCode)) {
          await paymentRepository.updateById(paymentId, {
            status:     'expired',
            resultCode: result.resultCode,
            resultDesc: result.resultDesc,
          });
          await this._setAppointmentTerminalStatus(appointmentId, 'cancelled', 'Payment expired');
          console.log(`[PaymentService] Payment ${paymentId} expired (code ${result.resultCode})`);
          return;
        }

        if (TERMINAL_FAILED.has(result.resultCode)) {
          await paymentRepository.updateById(paymentId, {
            status:     'failed',
            resultCode: result.resultCode,
            resultDesc: result.resultDesc,
          });
          await this._setAppointmentTerminalStatus(appointmentId, 'cancelled', 'Payment failed');
          console.log(`[PaymentService] Payment ${paymentId} failed (code ${result.resultCode})`);
          return;
        }
        // Non-terminal — continue to next poll
      } catch (err) {
        console.error(`[PaymentService] STK query error for payment ${paymentId}:`, err.message);
      }
    }

    // All polls exhausted without a terminal result
    const final = await paymentRepository.findById(paymentId);
    if (final?.status === 'pending') {
      await paymentRepository.updateById(paymentId, {
        status:     'expired',
        resultDesc: 'Payment timed out — no response within 60 seconds',
      });
      await this._setAppointmentTerminalStatus(appointmentId, 'cancelled', 'Payment timed out');
      console.log(`[PaymentService] Payment ${paymentId} expired after exhausting all polls`);
    }
  },
};
