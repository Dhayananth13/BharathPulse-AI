import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getFirestore, Firestore, doc, getDocFromServer } from 'firebase/firestore';
import { getAuth, Auth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export const app: FirebaseApp | null = getApps().length === 0 && firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId ? initializeApp(firebaseConfig) : getApps()[0] || null;
export const db: Firestore | null = app && firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId ? getFirestore(app, firebaseConfig.firestoreDatabaseId) : null;
export const auth: Auth | null = app && firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId ? getAuth(app) : null;
export const isConfigured = Boolean(app && firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);

try {
  if (db && isConfigured) {
    // Test connection as instructed by Firebase skill
    getDocFromServer(doc(db, 'test', 'connection')).catch((err) => {
      if (err instanceof Error && err.message.includes('the client is offline')) {
        console.warn('Firebase client is offline. Please check your Firebase configuration.');
      }
    });
  }
} catch (err) {
  console.warn('Firebase initialization notice: Running with in-memory civic backend store.');
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo: auth?.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function loginWithGoogle(): Promise<User | null> {
  if (!auth) return null;
  const provider = new GoogleAuthProvider();
  try {
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  } catch (err) {
    console.error('Sign-in failed:', err);
    throw err;
  }
}

export async function logoutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export { OperationType, onAuthStateChanged };

