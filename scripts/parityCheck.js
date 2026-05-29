import dotenv from 'dotenv';
import { db } from '../config/firebase.js';
import { supabase, isSupabaseConfigured } from '../config/supabase.js';

dotenv.config();

const collections = [
  { firebase: 'admins', supabase: 'admins' },
  { firebase: 'users', supabase: 'users' },
  { firebase: 'appointments', supabase: 'appointments' },
  { firebase: 'articles', supabase: 'articles' },
  { firebase: 'notifications', supabase: 'notifications' },
  { firebase: 'conversations', supabase: 'channels' },
  { firebase: 'messages', supabase: 'messages' },
];

const run = async () => {
  if (!isSupabaseConfigured || !supabase) {
    console.error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  console.log('\n=== Firebase -> Supabase parity snapshot ===');

  for (const entry of collections) {
    const firebaseSnapshot = await db.collection(entry.firebase).get().catch(() => null);
    const firebaseRows = firebaseSnapshot ? firebaseSnapshot.size : 0;

    const { count: supabaseRows, error } = await supabase
      .from(entry.supabase)
      .select('*', { count: 'exact', head: true });

    if (error) {
      console.log(`${entry.firebase} -> ${entry.supabase}: ERROR (${error.message})`);
      continue;
    }

    const delta = (supabaseRows || 0) - firebaseRows;
    console.log(
      `${entry.firebase} -> ${entry.supabase}: firebase=${firebaseRows}, supabase=${supabaseRows || 0}, delta=${delta}`
    );
  }

  console.log('=== parity check complete ===\n');
};

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Parity script failed:', error);
    process.exit(1);
  });
