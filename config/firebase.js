import admin from 'firebase-admin';
import dotenv from 'dotenv';
import { mirrorDelete, mirrorUpsert } from '../services/supabaseMirror.js';
import {
  getFirebaseServiceAccount,
  getMissingFirebaseEnvVars,
} from './firebaseCredentials.js';
import { shouldDualWriteCollection } from './migrationFlags.js';

dotenv.config();

const missingFirebaseVars = getMissingFirebaseEnvVars();
if (missingFirebaseVars.length) {
  console.error(
    `❌ Firebase configuration incomplete. Missing: ${missingFirebaseVars.join(', ')}`
  );
  console.error('   Copy .env.example to .env and add your Firebase service account credentials.');
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(getFirebaseServiceAccount()),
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
