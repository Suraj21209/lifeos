import type { Profile } from "@/types/domain";
import { newId } from "@/lib/id";
import { BACKUP_FORMAT, BACKUP_VERSION, type Backup, type DataAdapter } from "./adapter";
import {
  COLLECTION_NAMES,
  emptyDataset,
  type CollectionName,
  type Collections,
  type Dataset,
  type NewRecord,
  type RecordPatch,
} from "./collections";

interface Stored {
  profile: Profile | null;
  data: Dataset;
}

/**
 * Browser-local storage. One JSON document per workspace namespace
 * ("demo" or "personal") so demo data can never mix with real data.
 */
export class LocalAdapter implements DataAdapter {
  readonly kind = "local" as const;
  private cache: Stored | null = null;
  private readonly key: string;

  constructor(namespace: string, private readonly seed?: () => Stored) {
    this.key = `lifeos:data:${namespace}:v1`;
  }

  private read(): Stored {
    if (this.cache) return this.cache;
    const raw = localStorage.getItem(this.key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<Stored>;
        this.cache = { profile: parsed.profile ?? null, data: { ...emptyDataset(), ...parsed.data } };
        return this.cache;
      } catch {
        console.warn(`[lifeos] could not parse ${this.key}; starting fresh`);
      }
    }
    this.cache = this.seed ? this.seed() : { profile: null, data: emptyDataset() };
    this.write();
    return this.cache;
  }

  private write() {
    if (!this.cache) return;
    try {
      localStorage.setItem(this.key, JSON.stringify(this.cache));
    } catch (err) {
      throw new Error("Browser storage is full or unavailable. Export a backup and clear old data.", {
        cause: err,
      });
    }
  }

  async list<K extends CollectionName>(name: K): Promise<Collections[K][]> {
    return [...(this.read().data[name] as Collections[K][])];
  }

  async create<K extends CollectionName>(name: K, input: NewRecord<K>): Promise<Collections[K]> {
    const now = new Date().toISOString();
    const record = { ...input, id: newId(), createdAt: now, updatedAt: now } as Collections[K];
    const store = this.read();
    (store.data[name] as Collections[K][]).push(record);
    this.write();
    return record;
  }

  async update<K extends CollectionName>(name: K, id: string, patch: RecordPatch<K>): Promise<Collections[K]> {
    const store = this.read();
    const list = store.data[name] as Collections[K][];
    const idx = list.findIndex((r) => r.id === id);
    if (idx < 0) throw new Error(`Record not found in ${name}`);
    const next = { ...list[idx], ...patch, updatedAt: new Date().toISOString() } as Collections[K];
    list[idx] = next;
    this.write();
    return next;
  }

  async remove(name: CollectionName, id: string): Promise<void> {
    const store = this.read();
    const list = store.data[name] as { id: string }[];
    store.data[name] = list.filter((r) => r.id !== id) as never;
    this.write();
  }

  async getProfile(): Promise<Profile | null> {
    return this.read().profile;
  }

  async saveProfile(profile: Profile): Promise<Profile> {
    this.read().profile = profile;
    this.write();
    return profile;
  }

  async exportAll(): Promise<Backup> {
    const store = this.read();
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      profile: store.profile,
      data: structuredClone(store.data),
    };
  }

  async importAll(backup: Backup): Promise<void> {
    const data = emptyDataset();
    for (const name of COLLECTION_NAMES) {
      const incoming = backup.data[name];
      if (Array.isArray(incoming)) data[name] = incoming as never;
    }
    this.cache = { profile: backup.profile ?? null, data };
    this.write();
  }

  async clear(): Promise<void> {
    this.cache = null;
    localStorage.removeItem(this.key);
  }
}
