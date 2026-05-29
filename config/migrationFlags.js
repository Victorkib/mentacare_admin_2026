import dotenv from 'dotenv';

dotenv.config();

const normalize = (value, fallback) => {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).toLowerCase();
};

const readSource = normalize(process.env.DATA_READ_SOURCE, 'supabase');
const writeMode = normalize(process.env.DATA_WRITE_MODE, 'single');

export const migrationFlags = {
  readSource: readSource === 'supabase' ? 'supabase' : 'firebase',
  writeMode: writeMode === 'single' ? 'single' : 'dual',
  parityLogEnabled: normalize(process.env.PARITY_LOG_ENABLED, 'true') !== 'false',
  dualWriteCollections: normalize(
    process.env.DUAL_WRITE_COLLECTIONS,
    'admins,users,appointments,articles,notifications,conversations,messages'
  )
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
  supabaseReadDomains: normalize(process.env.SUPABASE_READ_DOMAINS, '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
};

export const shouldDualWriteCollection = (collectionName) => {
  if (migrationFlags.writeMode !== 'dual') return false;
  return migrationFlags.dualWriteCollections.includes(collectionName);
};

export const shouldReadFromSupabase = (domain) => {
  if (migrationFlags.readSource === 'supabase') return true;
  return migrationFlags.supabaseReadDomains.includes(domain);
};
