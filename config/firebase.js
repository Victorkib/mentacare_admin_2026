import admin from 'firebase-admin';
import dotenv from 'dotenv';
import { mirrorDelete, mirrorUpsert } from '../services/supabaseMirror.js';
import { shouldDualWriteCollection } from './migrationFlags.js';

dotenv.config();

// Initialize Firebase Admin SDK with env variables
admin.initializeApp({
  credential: admin.credential.cert({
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

const db = admin.firestore();

// Connect to emulator in development only
if (process.env.NODE_ENV === 'development') {
  db.settings({
    host: 'localhost:8080',
    ssl: false,
    projectId: process.env.FIREBASE_PROJECT_ID,
  });
  console.log('🔥 Firestore emulator connected');
}

const inferCollectionContext = (path) => {
  const parts = String(path || '').split('/').filter(Boolean);
  const collectionName = parts.length % 2 === 0 ? parts[parts.length - 2] : parts[parts.length - 1];
  const parentDocId = parts.length >= 2 ? parts[parts.length - 2] : null;
  return { collectionName, parentDocId, parts };
};

const createWrappedDocRef = (docRef) =>
  new Proxy(docRef, {
    get(target, prop, receiver) {
      if (prop === 'set') {
        return async (data, options) => {
          const result = await target.set(data, options);
          const { collectionName } = inferCollectionContext(target.path);
          if (shouldDualWriteCollection(collectionName)) {
            await mirrorUpsert({ collectionName, id: target.id, data });
          }
          return result;
        };
      }

      if (prop === 'update') {
        return async (data) => {
          const result = await target.update(data);
          const { collectionName } = inferCollectionContext(target.path);
          if (shouldDualWriteCollection(collectionName)) {
            await mirrorUpsert({ collectionName, id: target.id, data });
          }
          return result;
        };
      }

      if (prop === 'delete') {
        return async (...args) => {
          const result = await target.delete(...args);
          const { collectionName } = inferCollectionContext(target.path);
          if (shouldDualWriteCollection(collectionName)) {
            await mirrorDelete({ collectionName, id: target.id });
          }
          return result;
        };
      }

      if (prop === 'collection') {
        return (name) => createWrappedCollectionRef(target.collection(name));
      }

      return Reflect.get(target, prop, receiver);
    },
  });

const createWrappedCollectionRef = (collectionRef) =>
  new Proxy(collectionRef, {
    get(target, prop, receiver) {
      if (prop === 'doc') {
        return (id) => createWrappedDocRef(target.doc(id));
      }

      if (prop === 'add') {
        return async (data) => {
          const docRef = await target.add(data);
          const { collectionName, parts } = inferCollectionContext(target.path);
          if (shouldDualWriteCollection(collectionName)) {
            const hydrated = { ...data };
            // For conversations/{id}/messages subcollection, preserve parent channel ID.
            if (collectionName === 'messages' && parts.length >= 3) {
              hydrated.channelId = parts[parts.length - 2];
            }
            await mirrorUpsert({ collectionName, id: docRef.id, data: hydrated });
          }
          return createWrappedDocRef(docRef);
        };
      }

      return Reflect.get(target, prop, receiver);
    },
  });

const wrappedDb = new Proxy(db, {
  get(target, prop, receiver) {
    if (prop === 'collection') {
      return (name) => createWrappedCollectionRef(target.collection(name));
    }
    return Reflect.get(target, prop, receiver);
  },
});

export { wrappedDb as db };
