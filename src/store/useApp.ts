import { create } from 'zustand';
import type { CollectionMap, CollectionName, Memory, Profile, Progress } from '@/types';
import { getBackend } from '@/services/backend';
import { emptyProgress, type Backend } from '@/services/repository';
import { newId, todayISO } from '@/lib/id';
import { BADGE_BY_ID, computeBadges } from '@/content/kindness';

export interface Toast {
  id: string;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface AppState {
  ready: boolean;
  backend: Backend | null;
  mode: 'local' | 'cloud';
  profile: Profile | null;
  profiles: Profile[];
  characters: CollectionMap['characters'][];
  families: CollectionMap['families'][];
  creations: CollectionMap['creations'][];
  memories: Memory[];
  progress: Progress;
  toasts: Toast[];
  init: () => Promise<void>;
  createProfile: (nickname: string, avatar: string) => Promise<Profile | null>;
  selectProfile: (id: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteProfile: () => Promise<void>;
  save: <K extends CollectionName>(name: K, item: CollectionMap[K]) => Promise<boolean>;
  remove: (name: CollectionName, id: string) => Promise<boolean>;
  updateProgress: (fn: (p: Progress) => Progress) => Promise<void>;
  waterMemory: (id: string) => Promise<boolean>;
  toast: (tone: Toast['tone'], text: string) => void;
  dismissToast: (id: string) => void;
  exportData: () => string;
}

const emptyData = {
  characters: [] as CollectionMap['characters'][],
  families: [] as CollectionMap['families'][],
  creations: [] as CollectionMap['creations'][],
  memories: [] as Memory[],
  progress: emptyProgress(),
};

export const useApp = create<AppState>()((set, get) => {
  const loadData = async (backend: Backend, profile: Profile) => {
    try {
      const [characters, families, creations, memories, progress] = await Promise.all([
        backend.repo.list(profile.id, 'characters'),
        backend.repo.list(profile.id, 'families'),
        backend.repo.list(profile.id, 'creations'),
        backend.repo.list(profile.id, 'memories'),
        backend.repo.getProgress(profile.id),
      ]);
      set({ characters, families, creations, memories, progress });
    } catch (e) {
      set({ ...emptyData });
      get().toast('error', 'We could not open your saved things just now. Please try again in a moment.');
      console.warn(e);
    }
  };

  return {
    ready: false,
    backend: null,
    mode: 'local',
    profile: null,
    profiles: [],
    ...emptyData,
    toasts: [],

    init: async () => {
      if (get().ready) return;
      const backend = await getBackend();
      let profile: Profile | null = null;
      let profiles: Profile[] = [];
      try {
        profiles = await backend.auth.listProfiles();
        profile = await backend.auth.getCurrent();
      } catch (e) {
        console.warn(e);
      }
      set({ backend, mode: backend.mode, profile, profiles });
      if (profile) await loadData(backend, profile);
      set({ ready: true });
    },

    createProfile: async (nickname, avatar) => {
      const { backend } = get();
      if (!backend) return null;
      try {
        const profile = await backend.auth.createProfile(nickname, avatar);
        set({ profile, profiles: await backend.auth.listProfiles(), ...emptyData });
        await loadData(backend, profile);
        return profile;
      } catch (e) {
        get().toast('error', e instanceof Error ? e.message : 'We could not create your explorer badge.');
        return null;
      }
    },

    selectProfile: async (id) => {
      const { backend } = get();
      if (!backend) return;
      const profile = await backend.auth.select(id);
      if (profile) {
        set({ profile, ...emptyData });
        await loadData(backend, profile);
      }
    },

    signOut: async () => {
      const { backend } = get();
      await backend?.auth.signOut();
      set({ profile: null, ...emptyData });
    },

    deleteProfile: async () => {
      const { backend, profile } = get();
      if (!backend || !profile) return;
      try {
        await backend.repo.wipe(profile.id);
        await backend.auth.deleteProfile(profile.id);
        set({ profile: null, profiles: await backend.auth.listProfiles().catch(() => []), ...emptyData });
      } catch (e) {
        get().toast('error', 'We could not remove everything. Please try again.');
        console.warn(e);
      }
    },

    save: async (name, item) => {
      const { backend, profile } = get();
      if (!backend || !profile) return false;
      const prev = get()[name] as unknown as { id: string }[];
      const exists = prev.some((i) => i.id === (item as { id: string }).id);
      const next = exists ? prev.map((i) => (i.id === (item as { id: string }).id ? (item as unknown as { id: string }) : i)) : [...prev, item as unknown as { id: string }];
      set({ [name]: next } as Partial<AppState>);
      try {
        await backend.repo.upsert(profile.id, name, item);
        void get().updateProgress((p) => p); // re-check gentle milestone badges
        return true;
      } catch (e) {
        get().toast('error', e instanceof Error ? e.message : 'Saving did not work this time.');
        return false;
      }
    },

    remove: async (name, id) => {
      const { backend, profile } = get();
      if (!backend || !profile) return false;
      const prev = get()[name] as unknown as { id: string }[];
      set({ [name]: prev.filter((i) => i.id !== id) } as Partial<AppState>);
      try {
        await backend.repo.remove(profile.id, name, id);
        return true;
      } catch (e) {
        set({ [name]: prev } as Partial<AppState>);
        get().toast('error', 'We could not remove that. Please try again.');
        console.warn(e);
        return false;
      }
    },

    updateProgress: async (fn) => {
      const { backend, profile } = get();
      if (!backend || !profile) return;
      let next = fn(get().progress);
      const badges = computeBadges(next, get());
      const newBadges = badges.filter((b) => !next.badges.includes(b));
      if (newBadges.length) {
        next = { ...next, badges: [...next.badges, ...newBadges] };
        newBadges.forEach((b) => get().toast('success', `New lantern badge: ${BADGE_BY_ID[b]?.emoji ?? '🏮'} ${BADGE_BY_ID[b]?.name ?? b}!`));
      }
      set({ progress: next });
      try {
        await backend.repo.saveProgress(profile.id, next);
      } catch (e) {
        get().toast('error', 'Your progress could not be saved this time.');
        console.warn(e);
      }
    },

    waterMemory: async (id) => {
      const mem = get().memories.find((m) => m.id === id);
      const today = todayISO();
      if (!mem || mem.wateredOn.includes(today)) return false;
      const wateredOn = [...mem.wateredOn, today];
      const growth = Math.min(3, mem.growth + 1);
      return get().save('memories', { ...mem, wateredOn, growth, updatedAt: Date.now() });
    },

    toast: (tone, text) => {
      const id = newId('t');
      set((s) => ({ toasts: [...s.toasts.slice(-2), { id, tone, text }] }));
      setTimeout(() => get().dismissToast(id), 5200);
    },
    dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

    exportData: () => {
      const s = get();
      return JSON.stringify(
        {
          app: 'HALLOWONDER',
          exportedAt: new Date().toISOString(),
          explorer: s.profile ? { nickname: s.profile.nickname, avatar: s.profile.avatar } : null,
          characters: s.characters,
          families: s.families,
          creations: s.creations,
          memories: s.memories,
          progress: s.progress,
        },
        null,
        2,
      );
    },
  };
});
