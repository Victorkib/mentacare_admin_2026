import { supabase, isSupabaseConfigured } from '../config/supabase.js';
import { migrationFlags } from '../config/migrationFlags.js';
import { markDualWriteMetric } from './dualWriteMetrics.js';

const tableByCollection = {
  admins: 'admins',
  users: 'users',
  appointments: 'appointments',
  articles: 'articles',
  notifications: 'notifications',
  conversations: 'channels',
  channels: 'channels',
  messages: 'messages',
  reviews: 'reviews',
  articleReviews: 'articleReviews',
  availability: 'availability',
};

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (value) => typeof value === 'string' && uuidRegex.test(value);

const isPlainObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const hasFirestoreSentinel = (value) => {
  if (!isPlainObject(value) && !Array.isArray(value)) return false;
  if (isPlainObject(value)) {
    if ('_methodName' in value || '_delegate' in value || '_fieldPath' in value) return true;
    return Object.values(value).some((item) => hasFirestoreSentinel(item));
  }
  return value.some((item) => hasFirestoreSentinel(item));
};

const runMirror = async (operation, payload) => {
  if (!migrationFlags.parityLogEnabled) return;
  if (!isSupabaseConfigured || !supabase) {
    markDualWriteMetric('skipped');
    return;
  }

  try {
    await operation();
    if (payload.kind === 'upsert') markDualWriteMetric('upsertSuccess');
    if (payload.kind === 'delete') markDualWriteMetric('deleteSuccess');
  } catch (error) {
    if (payload.kind === 'upsert') markDualWriteMetric('upsertFailure');
    if (payload.kind === 'delete') markDualWriteMetric('deleteFailure');
    console.error(
      `[dual-write:${payload.table}] ${payload.kind} failed for id=${payload.id}`,
      error?.message || error
    );
  }
};

const mapWritePayload = (id, data) => {
  const row = { ...data };
  if (isUuid(id)) {
    row.id = id;
  } else {
    row.firebase_id = id;
  }
  return row;
};

const mapConflictTarget = (id) => (isUuid(id) ? 'id' : 'firebase_id');

export const mirrorUpsert = async ({ collectionName, id, data }) => {
  const table = tableByCollection[collectionName];
  if (!table || !id || !isPlainObject(data)) return;

  if (hasFirestoreSentinel(data)) {
    markDualWriteMetric('skipped');
    console.warn(`[dual-write:${table}] sentinel values detected. Skipping mirror for id=${id}`);
    return;
  }

  await runMirror(
    async () => {
      const { error } = await supabase.from(table).upsert(mapWritePayload(id, data), {
        onConflict: mapConflictTarget(id),
      });
      if (error) throw error;
    },
    { kind: 'upsert', table, id }
  );
};

export const mirrorDelete = async ({ collectionName, id }) => {
  const table = tableByCollection[collectionName];
  if (!table || !id) return;

  await runMirror(
    async () => {
      const lookupColumn = isUuid(id) ? 'id' : 'firebase_id';
      const { error } = await supabase.from(table).delete().eq(lookupColumn, id);
      if (error) throw error;
    },
    { kind: 'delete', table, id }
  );
};

export const tableNameForCollection = (collectionName) => tableByCollection[collectionName] || null;
