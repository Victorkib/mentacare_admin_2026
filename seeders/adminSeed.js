/**
 * Seed the default super admin.
 *
 * - When Supabase is configured (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`), inserts into `public.admins`
 *   (same profile as `config/defaultAdmin.js`). No Firebase required for this path.
 * - Otherwise falls back to Firebase Firestore (requires full `FIREBASE_*` env).
 *
 * Run: npm run seed
 */

import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { DEFAULT_ADMIN } from '../config/defaultAdmin.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';

dotenv.config();

async function seedSupabaseAdmin() {
  const { data: existing, error: findError } = await supabase
    .from('admins')
    .select('id,email')
    .eq('email', DEFAULT_ADMIN.email)
    .maybeSingle();

  if (findError) throw findError;
  if (existing) {
    console.log('✅ Admin already exists in Supabase. Skipping seed.');
    console.log(`   Email: ${DEFAULT_ADMIN.email}`);
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, salt);
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('admins')
    .insert({
      name: DEFAULT_ADMIN.name,
      email: DEFAULT_ADMIN.email,
      password: hashedPassword,
      role: DEFAULT_ADMIN.role,
      permissions: DEFAULT_ADMIN.permissions,
      is_active: true,
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single();

  if (error) throw error;

  console.log('✅ Super Admin created in Supabase.');
  console.log(`   ID: ${data.id}`);
  console.log(`   Name: ${DEFAULT_ADMIN.name}`);
  console.log(`   Email: ${DEFAULT_ADMIN.email}`);
  console.log(`   Password: ${DEFAULT_ADMIN.password}`);
  console.log(`   Role: ${DEFAULT_ADMIN.role}`);
  console.log('\n⚠️  IMPORTANT: Change the default password immediately after first login!');
  console.log('   Login at: http://localhost:5173/auth/signin');
}

async function seedFirebaseAdmin() {
  const { initializeApp, cert, getApps } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');

  if (getApps().length === 0) {
    initializeApp({
      credential: cert({
        type: process.env.FIREBASE_TYPE,
        project_id: process.env.FIREBASE_PROJECT_ID,
        private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
        private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        client_email: process.env.FIREBASE_CLIENT_EMAIL,
        client_id: process.env.FIREBASE_CLIENT_ID,
        auth_uri: process.env.FIREBASE_AUTH_URI,
        token_uri: process.env.FIREBASE_TOKEN_URI,
        auth_provider_x509_cert_url: process.env.FIREBASE_AUTH_PROVIDER,
        client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL,
        universe_domain: process.env.FIREBASE_UNIVERSE_DOMAIN,
      }),
    });
  }

  const db = getFirestore();

  const existingQuery = await db
    .collection('admins')
    .where('email', '==', DEFAULT_ADMIN.email)
    .limit(1)
    .get();

  if (!existingQuery.empty) {
    console.log('✅ Admin already exists in Firebase. Skipping seed.');
    console.log(`   Email: ${DEFAULT_ADMIN.email}`);
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(DEFAULT_ADMIN.password, salt);
  const now = new Date().toISOString();
  const adminData = {
    name: DEFAULT_ADMIN.name,
    email: DEFAULT_ADMIN.email,
    password: hashedPassword,
    role: DEFAULT_ADMIN.role,
    permissions: DEFAULT_ADMIN.permissions,
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await db.collection('admins').add(adminData);

  console.log('✅ Super Admin created in Firebase.');
  console.log(`   ID: ${docRef.id}`);
  console.log(`   Name: ${DEFAULT_ADMIN.name}`);
  console.log(`   Email: ${DEFAULT_ADMIN.email}`);
  console.log(`   Password: ${DEFAULT_ADMIN.password}`);
  console.log(`   Role: ${DEFAULT_ADMIN.role}`);
  console.log('\n⚠️  IMPORTANT: Change the default password immediately after first login!');
  console.log('   Login at: http://localhost:5173/auth/signin');
}

async function seedAdmin() {
  try {
    if (isSupabaseConfigured && supabase) {
      await seedSupabaseAdmin();
      process.exit(0);
    }

    await seedFirebaseAdmin();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    process.exit(1);
  }
}

seedAdmin();
