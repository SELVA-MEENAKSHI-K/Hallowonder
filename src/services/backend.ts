import { createLocalBackend, type Backend } from './repository';

/** Returns the Firebase env if every required variable is present, otherwise null (→ local demo mode). */
export function readFirebaseEnv() {
  const e = import.meta.env;
  const apiKey = e.VITE_FIREBASE_API_KEY as string | undefined;
  const authDomain = e.VITE_FIREBASE_AUTH_DOMAIN as string | undefined;
  const projectId = e.VITE_FIREBASE_PROJECT_ID as string | undefined;
  const appId = e.VITE_FIREBASE_APP_ID as string | undefined;
  if (!apiKey || !authDomain || !projectId || !appId) return null;
  return {
    apiKey,
    authDomain,
    projectId,
    appId,
    storageBucket: e.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
    messagingSenderId: e.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  };
}

let backendPromise: Promise<Backend> | null = null;

export function getBackend(): Promise<Backend> {
  if (!backendPromise) {
    backendPromise = (async () => {
      const env = readFirebaseEnv();
      if (!env) return createLocalBackend();
      try {
        const mod = await import('./firebaseBackend');
        return mod.createFirebaseBackend(env);
      } catch (err) {
        console.warn('Firebase could not start, using local demo mode instead.', err);
        return createLocalBackend();
      }
    })();
  }
  return backendPromise;
}
