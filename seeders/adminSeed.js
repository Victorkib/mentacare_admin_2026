/**
 * Seed the default super admin.
 *
 * - When Supabase is configured (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`), inserts into `public.admins`.
 * - Otherwise falls back to Firebase Firestore (requires full `FIREBASE_*` env).
 *
 * Requires `DEFAULT_ADMIN_PASSWORD` in .env — never hardcoded in source.
 *
 * Run: npm run seed
 */

import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { getDefaultAdminConfig } from '../config/defaultAdmin.js';
import { getFirebaseServiceAccount } from '../config/firebaseCredentials.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';

dotenv.config();

async function seedSupabaseAdmin(adminConfig) {
  const { data: existing, error: findError } = await supabase
    .from('admins')
    .select('id,email')
    .eq('email', adminConfig.email)
    .maybeSingle();

  if (findError) throw findError;
  if (existing) {
    console.log('✅ Admin already exists in Supabase. Skipping seed.');
    console.log(`   Email: ${adminConfig.email}`);
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(adminConfig.password, salt);
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('admins')
    .insert({
      name: adminConfig.name,
      email: adminConfig.email,
      password: hashedPassword,
      role: adminConfig.role,
      permissions: adminConfig.permissions,
      is_active: true,
      created_at: now,
      updated_at: now,
    })
    .select('id')
    .single();

  if (error) throw error;

  console.log('✅ Super Admin created in Supabase.');
  console.log(`   ID: ${data.id}`);
  console.log(`   Name: ${adminConfig.name}`);
  console.log(`   Email: ${adminConfig.email}`);
  console.log(`   Role: ${adminConfig.role}`);
  console.log('\n⚠️  Change the admin password after first login.');
}

async function seedFirebaseAdmin(adminConfig) {
  const { initializeApp, cert, getApps } = await import('firebase-admin/app');
  const { getFirestore } = await import('firebase-admin/firestore');

  if (getApps().length === 0) {
    initializeApp({
      credential: cert(getFirebaseServiceAccount()),
    });
  }

  const db = getFirestore();

  const existingQuery = await db
    .collection('admins')
    .where('email', '==', adminConfig.email)
    .limit(1)
    .get();

  if (!existingQuery.empty) {
    console.log('✅ Admin already exists in Firebase. Skipping seed.');
    console.log(`   Email: ${adminConfig.email}`);
    return;
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(adminConfig.password, salt);
  const now = new Date().toISOString();
  const adminData = {
    name: adminConfig.name,
    email: adminConfig.email,
    password: hashedPassword,
    role: adminConfig.role,
    permissions: adminConfig.permissions,
    createdAt: now,
    updatedAt: now,
  };

  const docRef = await db.collection('admins').add(adminData);

  console.log('✅ Super Admin created in Firebase.');
  console.log(`   ID: ${docRef.id}`);
  console.log(`   Name: ${adminConfig.name}`);
  console.log(`   Email: ${adminConfig.email}`);
  console.log(`   Role: ${adminConfig.role}`);
  console.log('\n⚠️  Change the admin password after first login.');
}

async function seedAdmin() {
  try {
    const adminConfig = getDefaultAdminConfig();

    if (isSupabaseConfigured && supabase) {
      await seedSupabaseAdmin(adminConfig);
      process.exit(0);
    }

    await seedFirebaseAdmin(adminConfig);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error.message);
    process.exit(1);
  }
}

seedAdmin();
