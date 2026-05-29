import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const isConfigured = Boolean(supabaseUrl && serviceRoleKey);

if (!isConfigured) {
  console.warn(
    '⚠️ Supabase server client is not configured. Dual-write mirror will run in no-op mode.'
  );
} else if (!process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SERVICE_ROLE_KEY) {
  console.warn(
    '⚠️ NEXT_PUBLIC_SERVICE_ROLE_KEY is set, but backend requires SUPABASE_SERVICE_ROLE_KEY.'
  );
}

export const supabase = isConfigured
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

export { isConfigured as isSupabaseConfigured };
