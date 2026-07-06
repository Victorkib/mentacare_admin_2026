import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_FIREBASE_VARS = [
  'FIREBASE_TYPE',
  'FIREBASE_PROJECT_ID',
  'FIREBASE_PRIVATE_KEY_ID',
  'FIREBASE_PRIVATE_KEY',
  'FIREBASE_CLIENT_EMAIL',
  'FIREBASE_CLIENT_ID',
  'FIREBASE_AUTH_URI',
  'FIREBASE_TOKEN_URI',
  'FIREBASE_AUTH_PROVIDER',
  'FIREBASE_CLIENT_CERT_URL',
  'FIREBASE_UNIVERSE_DOMAIN',
];

export const getMissingFirebaseEnvVars = () =>
  REQUIRED_FIREBASE_VARS.filter((key) => !process.env[key]);

export const isFirebaseConfigured = () => getMissingFirebaseEnvVars().length === 0;

export const getFirebaseServiceAccount = () => {
  const missing = getMissingFirebaseEnvVars();
  if (missing.length) {
    throw new Error(
      `Missing required Firebase environment variables: ${missing.join(', ')}\n` +
        'Copy .env.example to .env and add your Firebase service account credentials.'
    );
  }

  return {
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
  };
};
