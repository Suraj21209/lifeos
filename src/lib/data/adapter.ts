import type { Profile } from "@/types/domain";
import type { CollectionName, Collections, Dataset, NewRecord, RecordPatch } from "./collections";

export const BACKUP_FORMAT = "lifeos-backup" as const;
export const BACKUP_VERSION = 1;

export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  profile: Profile | null;
  data: Dataset;
}

/**
 * Storage boundary. The UI only talks to this interface (through hooks in ./hooks.ts),
 * so the local adapter can be swapped for a Supabase adapter without touching features.
 */
export interface DataAdapter {
  readonly kind: "local" | "supabase";
  list<K extends CollectionName>(name: K): Promise<Collections[K][]>;
  create<K extends CollectionName>(name: K, input: NewRecord<K>): Promise<Collections[K]>;
  update<K extends CollectionName>(name: K, id: string, patch: RecordPatch<K>): Promise<Collections[K]>;
  remove(name: CollectionName, id: string): Promise<void>;
  getProfile(): Promise<Profile | null>;
  saveProfile(profile: Profile): Promise<Profile>;
  exportAll(): Promise<Backup>;
  importAll(backup: Backup): Promise<void>;
  clear(): Promise<void>;
}
