import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';

import config from '../../firebase-applet-config.json';

// We attempt to load the config.
let firebaseConfig: any = config;

// Minimal dummy config to prevent crash if real config is missing or invalid
const dummyConfig = {
  apiKey: "AIzaSyDummyKey-ForInitializationOnly",
  authDomain: "placeholder.firebaseapp.com",
  projectId: "placeholder-id",
  storageBucket: "placeholder.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};

const isConfigValid = !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey.length > 5);
const app = initializeApp(isConfigValid ? firebaseConfig : dummyConfig);

export const auth = getAuth(app);
export const db = getFirestore(app, isConfigValid ? firebaseConfig.firestoreDatabaseId : undefined);
export const googleProvider = new GoogleAuthProvider();

export const isFirestoreConfigured = isConfigValid;

export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  // Ignore permission errors if we're not signed in (likely during logout/transition)
  if (!auth.currentUser && error instanceof Error && error.message.includes('permission')) {
    return;
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
