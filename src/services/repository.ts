import type { CollectionMap, CollectionName, Profile, Progress } from '@/types';
import { newId } from '@/lib/id';

export const emptyProgress = (): Progress => ({
  kindness: [],
  badges: [],
  fantasyDiscoveries: [],
  destinations: {},
  festivalSeen: [],
  visitedPlaces: [],
});

/** All user data goes through this interface. Components never talk to storage or Firebase directly. */
export interface Repository {
  readonly mode: 'local' | 'cloud';
  list<K extends CollectionName>(profileId: string, name: K): Promise<CollectionMap[K][]>;
  upsert<K extends CollectionName>(profileId: string, name: K, item: CollectionMap[K]): Promise<void>;
  remove(profileId: string, name: CollectionName, id: string): Promise<void>;
  getProgress(profileId: string): Promise<Progress>;
  saveProgress(profileId: string, progress: Progress): Promise<void>;
  wipe(profileId: string): Promise<void>;
}

export interface AuthService {
  readonly mode: 'local' | 'cloud';
  listProfiles(): Promise<Profile[]>;
  getCurrent(): Promise<Profile | null>;
  createProfile(nickname: string, avatar: string): Promise<Profile>;
  select(id: string): Promise<Profile | null>;
  signOut(): Promise<void>;
  deleteProfile(id: string): Promise<void>;
  /** Cloud only: lets a grown-up add an email + password so the explorer can return on another device. */
  linkParent?(email: string, password: string): Promise<void>;
  signInParent?(email: string, password: string): Promise<Profile | null>;
  parentEmail?(): string | null;
}

export interface Backend {
  mode: 'local' | 'cloud';
  repo: Repository;
  auth: AuthService;
}

/* ------------------------------------------------------------------ */
/* Local demonstration mode (localStorage)                             */
/* ------------------------------------------------------------------ */
const P = 'hw.v1.';
const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    throw new Error('Your browser could not save this. Storage may be full or blocked.');
  }
};

export class LocalRepository implements Repository {
  readonly mode = 'local' as const;
  private key(pid: string, name: string) {
    return `${P}${pid}.${name}`;
  }
  async list<K extends CollectionName>(pid: string, name: K): Promise<CollectionMap[K][]> {
    return read<CollectionMap[K][]>(this.key(pid, name), []);
  }
  async upsert<K extends CollectionName>(pid: string, name: K, item: CollectionMap[K]): Promise<void> {
    const items = await this.list(pid, name);
    const idx = items.findIndex((i) => (i as { id: string }).id === (item as { id: string }).id);
    if (idx >= 0) items[idx] = item;
    else items.push(item);
    write(this.key(pid, name), items);
  }
  async remove(pid: string, name: CollectionName, id: string): Promise<void> {
    const items = await this.list(pid, name);
    write(this.key(pid, name), items.filter((i) => (i as { id: string }).id !== id));
  }
  async getProgress(pid: string): Promise<Progress> {
    return { ...emptyProgress(), ...read<Partial<Progress>>(this.key(pid, 'progress'), {}) };
  }
  async saveProgress(pid: string, progress: Progress): Promise<void> {
    write(this.key(pid, 'progress'), progress);
  }
  async wipe(pid: string): Promise<void> {
    const names: string[] = ['characters', 'families', 'creations', 'memories', 'progress'];
    names.forEach((n) => localStorage.removeItem(this.key(pid, n)));
  }
}

export class LocalAuth implements AuthService {
  readonly mode = 'local' as const;
  constructor(private repo: Repository) {}
  async listProfiles(): Promise<Profile[]> {
    return read<Profile[]>(`${P}profiles`, []);
  }
  async getCurrent(): Promise<Profile | null> {
    const id = localStorage.getItem(`${P}current`);
    if (!id) return null;
    return (await this.listProfiles()).find((p) => p.id === id) ?? null;
  }
  async createProfile(nickname: string, avatar: string): Promise<Profile> {
    const profiles = await this.listProfiles();
    if (profiles.length >= 6) throw new Error('This device already has 6 explorers. Please remove one first.');
    const now = Date.now();
    const profile: Profile = { id: newId('ex'), nickname, avatar, createdAt: now, consentAt: now };
    write(`${P}profiles`, [...profiles, profile]);
    localStorage.setItem(`${P}current`, profile.id);
    return profile;
  }
  async select(id: string): Promise<Profile | null> {
    const p = (await this.listProfiles()).find((x) => x.id === id) ?? null;
    if (p) localStorage.setItem(`${P}current`, id);
    return p;
  }
  async signOut(): Promise<void> {
    localStorage.removeItem(`${P}current`);
  }
  async deleteProfile(id: string): Promise<void> {
    await this.repo.wipe(id);
    write(`${P}profiles`, (await this.listProfiles()).filter((p) => p.id !== id));
    if (localStorage.getItem(`${P}current`) === id) localStorage.removeItem(`${P}current`);
  }
}

export function createLocalBackend(): Backend {
  const repo = new LocalRepository();
  return { mode: 'local', repo, auth: new LocalAuth(repo) };
}
