/**
 * Firebase implementation (Auth + Firestore). Loaded lazily ONLY when VITE_FIREBASE_* variables exist.
 * Nothing outside src/services may import firebase/*.
 */
import { initializeApp } from 'firebase/app';
import {
  EmailAuthProvider,
  getAuth,
  linkWithCredential,
  onAuthStateChanged,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  deleteUser,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';
import type { CollectionMap, CollectionName, Profile, Progress } from '@/types';
import { emptyProgress, type AuthService, type Backend, type Repository } from './repository';

export interface FirebaseEnv {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
}

const COLLECTIONS: CollectionName[] = ['characters', 'families', 'creations', 'memories'];

class FirestoreRepository implements Repository {
  readonly mode = 'cloud' as const;
  constructor(private db: Firestore) {}
  async list<K extends CollectionName>(uid: string, name: K): Promise<CollectionMap[K][]> {
    const snap = await getDocs(collection(this.db, 'explorers', uid, name));
    return snap.docs.map((d) => d.data() as CollectionMap[K]);
  }
  async upsert<K extends CollectionName>(uid: string, name: K, item: CollectionMap[K]): Promise<void> {
    await setDoc(doc(this.db, 'explorers', uid, name, (item as { id: string }).id), item as unknown as Record<string, unknown>);
  }
  async remove(uid: string, name: CollectionName, id: string): Promise<void> {
    await deleteDoc(doc(this.db, 'explorers', uid, name, id));
  }
  async getProgress(uid: string): Promise<Progress> {
    const snap = await getDoc(doc(this.db, 'explorers', uid, 'progress', 'main'));
    return { ...emptyProgress(), ...(snap.exists() ? (snap.data() as Partial<Progress>) : {}) };
  }
  async saveProgress(uid: string, progress: Progress): Promise<void> {
    await setDoc(doc(this.db, 'explorers', uid, 'progress', 'main'), progress as unknown as Record<string, unknown>);
  }
  async wipe(uid: string): Promise<void> {
    for (const name of COLLECTIONS) {
      const snap = await getDocs(collection(this.db, 'explorers', uid, name));
      const batch = writeBatch(this.db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    }
    await deleteDoc(doc(this.db, 'explorers', uid, 'progress', 'main'));
    await deleteDoc(doc(this.db, 'explorers', uid));
  }
}

class FirebaseAuthService implements AuthService {
  readonly mode = 'cloud' as const;
  constructor(private auth: Auth, private db: Firestore) {}

  private waitForUser(): Promise<User | null> {
    return new Promise((resolve) => {
      const off = onAuthStateChanged(this.auth, (u) => {
        off();
        resolve(u);
      });
    });
  }
  private async loadProfile(uid: string): Promise<Profile | null> {
    const snap = await getDoc(doc(this.db, 'explorers', uid));
    return snap.exists() ? (snap.data() as Profile) : null;
  }
  async listProfiles(): Promise<Profile[]> {
    const p = await this.getCurrent();
    return p ? [p] : [];
  }
  async getCurrent(): Promise<Profile | null> {
    const user = await this.waitForUser();
    return user ? this.loadProfile(user.uid) : null;
  }
  async createProfile(nickname: string, avatar: string): Promise<Profile> {
    const cred = this.auth.currentUser ?? (await signInAnonymously(this.auth)).user;
    const now = Date.now();
    const profile: Profile = { id: cred.uid, nickname, avatar, createdAt: now, consentAt: now };
    await setDoc(doc(this.db, 'explorers', cred.uid), profile as unknown as Record<string, unknown>);
    return profile;
  }
  async select(): Promise<Profile | null> {
    return this.getCurrent();
  }
  async signOut(): Promise<void> {
    await fbSignOut(this.auth);
  }
  async deleteProfile(): Promise<void> {
    const u = this.auth.currentUser;
    if (u) {
      try {
        await deleteUser(u);
      } catch {
        await fbSignOut(this.auth);
      }
    }
  }
  async linkParent(email: string, password: string): Promise<void> {
    const u = this.auth.currentUser;
    if (!u) throw new Error('Please enter WonderWorld as an explorer first.');
    await linkWithCredential(u, EmailAuthProvider.credential(email, password));
  }
  async signInParent(email: string, password: string): Promise<Profile | null> {
    const cred = await signInWithEmailAndPassword(this.auth, email, password);
    return this.loadProfile(cred.user.uid);
  }
  parentEmail(): string | null {
    return this.auth.currentUser?.email ?? null;
  }
}

export function createFirebaseBackend(env: FirebaseEnv): Backend {
  const app = initializeApp(env);
  const auth = getAuth(app);
  const db = getFirestore(app);
  return { mode: 'cloud', repo: new FirestoreRepository(db), auth: new FirebaseAuthService(auth, db) };
}
