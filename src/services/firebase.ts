import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, type Auth } from 'firebase/auth';
import {
  getDatabase,
  type Database,
} from 'firebase/database';

// User-provided Firebase Realtime Database configuration from the original SPEC-tacular Chess app.
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyArdnpJSQmddpm5GkA1CK9Vg4Eybg21wv8',
  authDomain: 'spec-1abbc.firebaseapp.com',
  databaseURL: 'https://spec-1abbc-default-rtdb.firebaseio.com',
  projectId: 'spec-1abbc',
  storageBucket: 'spec-1abbc.firebasestorage.app',
  messagingSenderId: '99746424479',
  appId: '1:99746424479:web:4e481b2a06017278eda4aa',
  measurementId: 'G-89WR79C695',
};

export interface FirebaseSession {
  app: FirebaseApp;
  auth: Auth;
  db: Database;
  uid: string;
}

let cachedPromise: Promise<FirebaseSession | null> | null = null;

export function getFirebaseSession(): Promise<FirebaseSession | null> {
  if (cachedPromise) return cachedPromise;
  cachedPromise = (async () => {
    try {
      const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
      const auth = getAuth(app);
      const db = getDatabase(app);
      const cred = await signInAnonymously(auth);
      return { app, auth, db, uid: cred.user.uid };
    } catch (err) {
      console.warn('Firebase RTDB unavailable:', err);
      return null;
    }
  })();
  return cachedPromise;
}
