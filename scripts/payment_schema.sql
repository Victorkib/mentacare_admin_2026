-- ============================================================
-- MentaCare Payment Schema Migration
-- Run this in your Supabase SQL Editor
-- ============================================================

-- 1. Add phone to users table
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone TEXT;

-- 2. Add serviceType and sessionFee to appointments table
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS "serviceType" TEXT;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS "sessionFee"  NUMERIC;

-- 3. Service rates table (platform rate card)
CREATE TABLE IF NOT EXISTS public.service_rates (
  id           UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  service_type TEXT    NOT NULL,
  session_mode TEXT    NOT NULL CHECK (session_mode IN ('Online', 'Physical')),
  amount       NUMERIC NOT NULL,
  label        TEXT    NOT NULL,
  "isActive"   BOOLEAN DEFAULT TRUE,
  "createdAt"  TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT service_rates_unique UNIQUE (service_type, session_mode)
);

-- Seed from MentaCare rate card (effective 29 December 2025)
INSERT INTO public.service_rates (service_type, session_mode, amount, label) VALUES
  ('initial_assessment',       'Online',   999,  'Initial Assessment (60 min)'),
  ('initial_assessment',       'Physical', 1450, 'Initial Assessment (60 min)'),
  ('individual_counseling',    'Online',   2000, 'Individual Counseling (45-60 min)'),
  ('individual_counseling',    'Physical', 2999, 'Individual Counseling (45-60 min)'),
  ('student_counseling',       'Online',   1500, 'Student Counseling (45-60 min)'),
  ('student_counseling',       'Physical', 1999, 'Student Counseling (45-60 min)'),
  ('couple_therapy',           'Online',   4500, 'Couple Therapy (60-90 min)'),
  ('couple_therapy',           'Physical', 5999, 'Couple Therapy (60-90 min)'),
  ('family_therapy',           'Online',   6000, 'Family Therapy (75-90 min)'),
  ('family_therapy',           'Physical', 7000, 'Family Therapy (75-90 min)'),
  ('group_therapy',            'Online',   1200, 'Group Therapy per person (90-120 min)'),
  ('group_therapy',            'Physical', 1950, 'Group Therapy per person (90-120 min)'),
  ('psychoeducation_workshop', 'Online',   750,  'Psychoeducation Workshop per person'),
  ('psychoeducation_workshop', 'Physical', 999,  'Psychoeducation Workshop per person')
ON CONFLICT (service_type, session_mode) DO NOTHING;

-- 4. Payments table
CREATE TABLE IF NOT EXISTS public.payments (
  id                      UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  "appointmentId"         UUID    REFERENCES public.appointments(id) ON DELETE SET NULL,
  "patientId"             UUID    REFERENCES public.users(id) ON DELETE SET NULL,
  amount                  NUMERIC NOT NULL,
  currency                TEXT    DEFAULT 'KES',
  status                  TEXT    DEFAULT 'pending'
                            CHECK (status IN ('pending', 'paid', 'failed', 'expired')),
  provider                TEXT    NOT NULL DEFAULT 'mpesa',
  "providerTransactionId" TEXT,
  "checkoutRequestId"     TEXT    UNIQUE,
  "merchantRequestId"     TEXT,
  phone                   TEXT,
  "mpesaReceiptNumber"    TEXT,
  "resultCode"            INTEGER,
  "resultDesc"            TEXT,
  "initiatedAt"           TIMESTAMPTZ DEFAULT NOW(),
  "completedAt"           TIMESTAMPTZ,
  "updatedAt"             TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS payments_appointment_idx ON public.payments ("appointmentId");
CREATE INDEX IF NOT EXISTS payments_checkout_idx    ON public.payments ("checkoutRequestId");
CREATE INDEX IF NOT EXISTS payments_patient_idx     ON public.payments ("patientId");

-- ============================================================
-- RLS Policies
-- ============================================================

-- service_rates: any authenticated user can read active rates
ALTER TABLE public.service_rates ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users can read active rates" ON public.service_rates;
CREATE POLICY "Authenticated users can read active rates"
  ON public.service_rates FOR SELECT
  TO authenticated
  USING ("isActive" = TRUE);

-- payments: patients can read their own payments
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Patients can read own payments" ON public.payments;
CREATE POLICY "Patients can read own payments"
  ON public.payments FOR SELECT
  TO authenticated
  USING ("patientId" = auth.uid());
