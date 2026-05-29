import dotenv from 'dotenv';
import { db } from '../config/firebase.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';

dotenv.config();
const backfillEnabled = String(process.env.ENABLE_BACKFILL_TO_SUPABASE || '').toLowerCase() === 'true';

const normalizeValue = (value) => {
  if (Array.isArray(value)) return value.map((item) => normalizeValue(item));
  if (value && typeof value === 'object') {
    if (
      Object.prototype.hasOwnProperty.call(value, '_seconds') &&
      Object.prototype.hasOwnProperty.call(value, '_nanoseconds')
    ) {
      const millis = value._seconds * 1000 + Math.floor(value._nanoseconds / 1e6);
      return new Date(millis).toISOString();
    }
    const normalized = {};
    Object.entries(value).forEach(([key, nested]) => {
      normalized[key] = normalizeValue(nested);
    });
    return normalized;
  }
  return value;
};

const pickKnown = (data, keys) => {
  const normalized = normalizeValue(data);
  const row = {};
  keys.forEach((key) => {
    if (normalized[key] !== undefined) row[key] = normalized[key];
  });
  return row;
};

const mapAdmin = (id, data) => ({
  firebase_id: id,
  name: data.name,
  email: data.email,
  password: data.password,
  role: data.role || 'admin',
  permissions: data.permissions || [],
  is_active: data.isActive ?? true,
  created_at: data.createdAt,
  updated_at: data.updatedAt,
});

const stripPrimaryId = (data) => {
  const clone = { ...normalizeValue(data) };
  delete clone.id;
  return clone;
};

const mapUser = (id, data) => ({
  firebase_id: id,
  ...pickKnown(stripPrimaryId(data), [
    'email',
    'name',
    'role',
    'isVerified',
    'isProfileComplete',
    'photoURL',
    'profileImage',
    'age',
    'gender',
    'emergencyContact',
    'title',
    'specialization',
    'experience',
    'bio',
    'rating',
    'reviewCount',
    'education',
    'certifications',
    'idCard',
    'privacySettings',
    'notificationSettings',
    'lastAvailabilityUpdate',
    'createdAt',
    'updatedAt',
    'concerns',
    'availability',
    'uid',
    'identificationCard',
    'documents',
    'assignedTherapist',
    'assigned_therapist',
    'incomingCall',
  ]),
});

const mapAppointment = (id, data) => ({
  firebase_id: id,
  ...pickKnown(stripPrimaryId(data), [
    'patientId',
    'professionalId',
    'patientName',
    'professionalName',
    'patientEmail',
    'professionalEmail',
    'scheduledFor',
    'status',
    'reason',
    'notes',
    'cancellationReason',
    'cancelledAt',
    'sessionType',
    'createdAt',
    'updatedAt',
  ]),
});

const mapNotification = (id, data) => ({
  firebase_id: id,
  ...pickKnown(stripPrimaryId(data), [
    'userId',
    'title',
    'body',
    'type',
    'data',
    'read',
    'createdAt',
    'sentAt',
    'updatedAt',
  ]),
});

const mapReview = (id, data) => ({ firebase_id: id, ...pickKnown(stripPrimaryId(data), [
  'professionalId',
  'patientId',
  'patientName',
  'rating',
  'comment',
  'isPublished',
  'createdAt',
]) });

const mapArticleReview = (id, data) => ({ firebase_id: id, ...pickKnown(stripPrimaryId(data), [
  'articleId',
  'userId',
  'userName',
  'userAvatar',
  'rating',
  'text',
  'createdAt',
]) });

const mapAvailability = (id, data) => ({
  firebase_id: id,
  ...pickKnown(
    { professionalId: data.professionalId || id, ...stripPrimaryId(data) },
    ['professionalId', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'lastUpdated']
  ),
});

const mapArticle = (id, data) => ({
  firebase_id: id,
  ...pickKnown(normalizeValue(data), [
    'title',
    'content',
    'excerpt',
    'category',
    'tags',
    'createdAt',
    'updatedAt',
    'isPublished',
    'publishedAt',
    'featured',
    'views',
    'imageUrl',
    'author',
  ]),
});

const mapChannel = (id, data) => ({
  firebase_id: id,
  name: data.name || '',
  type: data.isGroup ? 'group' : 'direct',
  members: data.members || [],
  createdBy: data.createdBy || null,
  lastMessage: data.lastMessage || null,
  lastMessageAt: data.lastMessageAt || data.updatedAt || null,
  lastMessageBy: data.lastMessageBy || null,
  readBy: normalizeValue(data.unreadCount || {}),
  createdAt: normalizeValue(data.createdAt || null),
});

const mapMessage = (id, data) => ({
  firebase_id: id,
  channelId: data.channelId || null,
  userId: data.userId || data.senderId || '',
  userName: data.userName || data.senderName || null,
  text: data.text || '',
  replyTo: normalizeValue(data.replyTo || null),
  readBy: normalizeValue(data.readBy || null),
  createdAt: normalizeValue(data.createdAt || data.timestamp || null),
});

const collections = [
  { firebase: 'admins', supabaseTable: 'admins', mapper: mapAdmin },
  { firebase: 'users', supabaseTable: 'users', mapper: mapUser },
  { firebase: 'appointments', supabaseTable: 'appointments', mapper: mapAppointment },
  { firebase: 'articles', supabaseTable: 'articles', mapper: mapArticle },
  { firebase: 'notifications', supabaseTable: 'notifications', mapper: mapNotification },
  { firebase: 'conversations', supabaseTable: 'channels', mapper: mapChannel },
  { firebase: 'messages', supabaseTable: 'messages', mapper: mapMessage },
  { firebase: 'reviews', supabaseTable: 'reviews', mapper: mapReview },
  { firebase: 'articleReviews', supabaseTable: 'articleReviews', mapper: mapArticleReview },
  { firebase: 'availability', supabaseTable: 'availability', mapper: mapAvailability },
];

const run = async () => {
  if (!backfillEnabled) {
    console.error(
      'Backfill is disabled by default. Set ENABLE_BACKFILL_TO_SUPABASE=true only for explicit one-off migration runs.'
    );
    process.exit(1);
  }

  if (!isSupabaseConfigured || !supabase) {
    console.error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
    process.exit(1);
  }

  console.log('\n=== Firebase -> Supabase backfill start ===');

  for (const entry of collections) {
    const snapshot = await db.collection(entry.firebase).get().catch(() => null);
    if (!snapshot) {
      console.log(`${entry.firebase}: skipped (collection inaccessible)`);
      continue;
    }
    if (snapshot.empty) {
      console.log(`${entry.firebase}: no records`);
      continue;
    }

    let successCount = 0;
    let skippedCount = 0;
    for (const doc of snapshot.docs) {
      const mapped = entry.mapper(doc.id, doc.data());
      if (!mapped || !mapped.firebase_id) {
        skippedCount += 1;
        continue;
      }
      const { error } = await supabase
        .from(entry.supabaseTable)
        .upsert(mapped, { onConflict: 'firebase_id' });
      if (error) {
        console.error(`${entry.firebase}/${doc.id} -> ${entry.supabaseTable} failed: ${error.message}`);
        skippedCount += 1;
        continue;
      }
      successCount += 1;
    }

    console.log(
      `${entry.firebase} -> ${entry.supabaseTable}: upserted=${successCount}, skipped=${skippedCount}`
    );
  }

  console.log('=== backfill complete ===\n');
};

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('Backfill failed:', error);
    process.exit(1);
  });
