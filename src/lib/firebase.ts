import { initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider, type AppCheck } from 'firebase/app-check';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const DEBUG_SECRET_STORAGE_KEY = 'nexcode.appcheck.debug_secret';

function createRandomUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getAppCheckDebugSecret(): string {
  if (typeof window === 'undefined') return '';
  try {
    const existing = window.localStorage.getItem(DEBUG_SECRET_STORAGE_KEY);
    if (existing && existing.trim().length > 0) {
      return existing;
    }
    const created = createRandomUuid();
    window.localStorage.setItem(DEBUG_SECRET_STORAGE_KEY, created);
    return created;
  } catch {
    return createRandomUuid();
  }
}

export function regenerateAppCheckDebugSecret(): string {
  const next = createRandomUuid();
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(DEBUG_SECRET_STORAGE_KEY, next);
    } catch {
      // ignore storage quota error
    }
  }
  return next;
}

const app = initializeApp({
  apiKey: firebaseConfig.apiKey,
  authDomain: firebaseConfig.authDomain,
  projectId: firebaseConfig.projectId,
  storageBucket: firebaseConfig.storageBucket,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
});

let appCheckInstance: AppCheck | null = null;
let appCheckInitError: string | null = null;
const debugSecret = getAppCheckDebugSecret();

if (typeof window !== 'undefined' && firebaseConfig.recaptchaSiteKey) {
  try {
    if (import.meta.env.DEV) {
      (window as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        debugSecret;
    }
    appCheckInstance = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(firebaseConfig.recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    appCheckInitError =
      err instanceof Error ? err.message : 'Gagal menginisialisasi Firebase App Check.';
  }
}

export function getAppCheckStatus() {
  return {
    debugSecret,
    recaptchaConfigured: Boolean(firebaseConfig.recaptchaSiteKey),
    initialized: Boolean(appCheckInstance),
    initError: appCheckInitError,
    isDebugBuild: Boolean(import.meta.env.DEV),
  };
}

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration. Firestore client is offline.');
    }
  }
}
